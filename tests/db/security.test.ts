import { beforeAll, describe, expect, it } from "vitest";
import { asAnon, asService, asUser, createTestDb, createUser } from "./harness";

let db: Awaited<ReturnType<typeof createTestDb>>;
let alice: { userId: string; orgId: string };
let bob: { userId: string; orgId: string };
let alicePropertyId: string;

beforeAll(async () => {
  db = await createTestDb();
  alice = await createUser(db, "alice@example.com", "Alice Hansen");
  bob = await createUser(db, "bob@example.com");

  // Seed Alice's property + knowledge as superuser (bypasses RLS).
  const { rows } = await db.query<{ id: string }>(
    `insert into public.properties (organization_id, slug, name, status, wifi_network, wifi_password)
     values ($1, 'fjellro-abc12', 'Fjellro', 'published', 'Fjellro-gjest', 'tyttebær42') returning id`,
    [alice.orgId],
  );
  alicePropertyId = rows[0].id;

  const items: Array<[string, string, string, string]> = [
    ["home", "Badstue", "published", "guest"],
    ["home", "Utkast om peis", "draft", "guest"],
    ["arrival", "AI-forslag om parkering", "suggested", "guest"],
    ["home", "Nøkkel til bod", "published", "private"],
    ["operations", "Vaskebyrå", "published", "private"],
  ];
  for (const [category, title, status, visibility] of items) {
    await db.query(
      `insert into public.knowledge_items (property_id, organization_id, category, title, body, status, visibility)
       values ($1, $2, $3, $4, 'tekst', $5, $6)`,
      [alicePropertyId, alice.orgId, category, title, status, visibility],
    );
  }
});

describe("signup bootstrap", () => {
  it("creates a profile, an organisation and an owner membership", async () => {
    const { rows } = await db.query<{ name: string; role: string; full_name: string }>(
      `select o.name, m.role, p.full_name
       from public.organization_members m
       join public.organizations o on o.id = m.organization_id
       join public.profiles p on p.id = m.user_id
       where m.user_id = $1`,
      [alice.userId],
    );
    expect(rows).toEqual([{ name: "Alice Hansen", role: "owner", full_name: "Alice Hansen" }]);
  });

  it("falls back to the email local part for the organisation name", async () => {
    const { rows } = await db.query<{ name: string }>(
      `select name from public.organizations where id = $1`,
      [bob.orgId],
    );
    expect(rows[0].name).toBe("bob");
  });
});

describe("tenant isolation", () => {
  it("lets members read their own properties and knowledge", async () => {
    const count = await asUser(db, alice.userId, async (tx) => {
      const { rows } = await tx.query<{ n: number }>(
        `select count(*)::int as n from public.knowledge_items`,
      );
      return rows[0].n;
    });
    expect(count).toBe(5);
  });

  it("hides other organisations' data", async () => {
    const result = await asUser(db, bob.userId, async (tx) => {
      const properties = await tx.query(`select * from public.properties`);
      const items = await tx.query(`select * from public.knowledge_items`);
      return { properties: properties.rows.length, items: items.rows.length };
    });
    expect(result).toEqual({ properties: 0, items: 0 });
  });

  it("rejects creating a property in someone else's organisation", async () => {
    await expect(
      asUser(db, bob.userId, (tx) =>
        tx.query(
          `insert into public.properties (organization_id, slug, name) values ($1, 'intruder', 'X')`,
          [alice.orgId],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("rejects adding knowledge to someone else's property, even with a spoofed org id", async () => {
    await expect(
      asUser(db, bob.userId, (tx) =>
        tx.query(
          `insert into public.knowledge_items (property_id, organization_id, category, title)
           values ($1, $2, 'home', 'Injected')`,
          [alicePropertyId, bob.orgId],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("prevents moving a property to another organisation", async () => {
    await expect(
      db.query(`update public.properties set organization_id = $1 where id = $2`, [
        bob.orgId,
        alicePropertyId,
      ]),
    ).rejects.toThrow(/immutable/);
  });

  it("keeps operations knowledge private at the database level", async () => {
    await expect(
      db.query(
        `insert into public.knowledge_items (property_id, organization_id, category, title, visibility)
         values ($1, $2, 'operations', 'Leak', 'guest')`,
        [alicePropertyId, alice.orgId],
      ),
    ).rejects.toThrow(/operations_are_private/);
  });
});

describe("guest access", () => {
  it("denies anonymous table access entirely", async () => {
    await expect(asAnon(db, (tx) => tx.query(`select * from public.knowledge_items`))).rejects.toThrow(
      /permission denied/,
    );
    await expect(asAnon(db, (tx) => tx.query(`select * from public.properties`))).rejects.toThrow(
      /permission denied/,
    );
  });

  it("returns only published, guest-visible knowledge in the public guide", async () => {
    const guide = await asAnon(db, async (tx) => {
      const { rows } = await tx.query<{ guide: { items: { title: string }[]; property: { wifiPassword: string } } }>(
        `select public.get_guest_guide('fjellro-abc12') as guide`,
      );
      return rows[0].guide;
    });
    expect(guide.items.map((i) => i.title)).toEqual(["Badstue"]);
    expect(guide.property.wifiPassword).toBe("tyttebær42");
  });

  it("returns nothing for unpublished guides, unless an org member previews", async () => {
    await db.query(`update public.properties set status = 'draft' where id = $1`, [alicePropertyId]);
    try {
      const anon = await asAnon(db, async (tx) => {
        const { rows } = await tx.query<{ guide: unknown }>(
          `select public.get_guest_guide('fjellro-abc12', true) as guide`,
        );
        return rows[0].guide;
      });
      const stranger = await asUser(db, bob.userId, async (tx) => {
        const { rows } = await tx.query<{ guide: unknown }>(
          `select public.get_guest_guide('fjellro-abc12', true) as guide`,
        );
        return rows[0].guide;
      });
      const owner = await asUser(db, alice.userId, async (tx) => {
        const { rows } = await tx.query<{ guide: { items: unknown[] } | null }>(
          `select public.get_guest_guide('fjellro-abc12', true) as guide`,
        );
        return rows[0].guide;
      });
      expect(anon).toBeNull();
      expect(stranger).toBeNull();
      expect(owner?.items).toHaveLength(1);
    } finally {
      await db.query(`update public.properties set status = 'published' where id = $1`, [alicePropertyId]);
    }
  });
});

describe("photo storage", () => {
  it("only allows uploads under the member's own organisation folder", async () => {
    const own = await asUser(db, alice.userId, async (tx) => {
      const { rows } = await tx.query(
        `insert into storage.objects (bucket_id, name) values ('property-photos', $1) returning id`,
        [`${alice.orgId}/${alicePropertyId}/a.jpg`],
      );
      return rows.length;
    });
    expect(own).toBe(1);

    await expect(
      asUser(db, bob.userId, (tx) =>
        tx.query(`insert into storage.objects (bucket_id, name) values ('property-photos', $1)`, [
          `${alice.orgId}/${alicePropertyId}/b.jpg`,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);

    await expect(
      asUser(db, alice.userId, (tx) =>
        tx.query(`insert into storage.objects (bucket_id, name) values ('property-photos', 'not-a-uuid/x.jpg')`),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("API role privileges", () => {
  it("lets the service role read and write guest signals (server-side writes)", async () => {
    const count = await asService(db, async (tx) => {
      await tx.query(
        `insert into public.guest_events (property_id, session_id, type) values ($1, 'session-123', 'view')`,
        [alicePropertyId],
      );
      await tx.query(
        `insert into public.guest_feedback (property_id, kind, rating) values ($1, 'stay_rating', 5)`,
        [alicePropertyId],
      );
      const { rows } = await tx.query<{ n: number }>(`select count(*)::int as n from public.guest_events`);
      return rows[0].n;
    });
    expect(count).toBe(1);
  });

  it("does not let hosts write guest signals directly", async () => {
    await expect(
      asUser(db, alice.userId, (tx) =>
        tx.query(`insert into public.guest_events (property_id, session_id, type) values ($1, 's-1234567', 'view')`, [
          alicePropertyId,
        ]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("lets hosts create and edit knowledge through the API role", async () => {
    const title = await asUser(db, alice.userId, async (tx) => {
      const { rows } = await tx.query<{ title: string }>(
        `insert into public.knowledge_items (property_id, category, title) values ($1, 'home', 'Peis') returning title`,
        [alicePropertyId],
      );
      await tx.query(`update public.properties set tagline = 'Ny' where id = $1`, [alicePropertyId]);
      return rows[0].title;
    });
    expect(title).toBe("Peis");
  });
});

describe("translations", () => {
  it("serves only current translations of guest-visible items, and never private ones", async () => {
    const { rows: items } = await db.query<{ id: string; title: string; visibility: string; status: string }>(
      `select id, title, visibility, status from public.knowledge_items where property_id = $1`,
      [alicePropertyId],
    );
    const sauna = items.find((i) => i.title === "Badstue")!;
    const secret = items.find((i) => i.visibility === "private" && i.title === "Nøkkel til bod")!;

    await asUser(db, alice.userId, async (tx) => {
      for (const item of [sauna, secret]) {
        await tx.query(
          `insert into public.knowledge_translations (item_id, locale, title, body, source_hash)
           select id, 'en', 'EN ' || title, 'english body', public.knowledge_source_hash(title, body)
           from public.knowledge_items where id = $1`,
          [item.id],
        );
      }
      const guide = async () => {
        const { rows } = await tx.query<{ g: { items: { title: string; translation: { title: string } | null }[] } }>(
          `select public.get_guest_guide('fjellro-abc12', false, 'en') as g`,
        );
        return rows[0].g.items;
      };

      const before = await guide();
      expect(before).toHaveLength(1);
      expect(before[0].translation?.title).toBe("EN Badstue");
      expect(JSON.stringify(before)).not.toContain("Nøkkel til bod");

      // The host edits the Norwegian text: the translation is now stale and hidden.
      await tx.query(`update public.knowledge_items set body = 'ny tekst' where id = $1`, [sauna.id]);
      const after = await guide();
      expect(after[0].translation).toBeNull();
    });
  });

  it("does not let other organisations write translations for someone else's item", async () => {
    const { rows } = await db.query<{ id: string }>(
      `select id from public.knowledge_items where property_id = $1 limit 1`,
      [alicePropertyId],
    );
    await expect(
      asUser(db, bob.userId, (tx) =>
        tx.query(
          `insert into public.knowledge_translations (item_id, locale, title, source_hash) values ($1, 'en', 'x', 'x')`,
          [rows[0].id],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("assistant learning, feedback, media and locales", () => {
  it("exposes aliases and entry photos in the guide", async () => {
    await db.query(
      `update public.knowledge_items set question_aliases = '{"Hvor varm blir badstuen?"}', image_path = $2
       where property_id = $1 and title = 'Badstue'`,
      [alicePropertyId, `${alice.orgId}/${alicePropertyId}/items/x.jpg`],
    );
    const guide = await asAnon(db, async (tx) => {
      const { rows } = await tx.query<{ g: { items: { aliases: string[]; image: { path: string } | null }[] } }>(
        `select public.get_guest_guide('fjellro-abc12', false, 'de') as g`,
      );
      return rows[0].g;
    });
    expect(guide.items[0].aliases).toEqual(["Hvor varm blir badstuen?"]);
    expect(guide.items[0].image?.path).toContain("/items/x.jpg");
  });

  it("lets members resolve their own gap questions — only that column, only their org", async () => {
    const { rows } = await db.query<{ id: string }>(
      `insert into public.guest_questions (property_id, session_id, question, outcome)
       values ($1, 'session-xyz', 'Er det svømmehall?', 'unknown') returning id`,
      [alicePropertyId],
    );
    const questionId = rows[0].id;
    const { rows: items } = await db.query<{ id: string }>(
      `select id from public.knowledge_items where property_id = $1 limit 1`,
      [alicePropertyId],
    );

    const resolved = await asUser(db, alice.userId, async (tx) => {
      const r = await tx.query(`update public.guest_questions set resolved_item_id = $2 where id = $1 returning id`, [
        questionId,
        items[0].id,
      ]);
      return r.rows.length;
    });
    expect(resolved).toBe(1);

    await expect(
      asUser(db, alice.userId, (tx) => tx.query(`update public.guest_questions set helpful = true where id = $1`, [questionId])),
    ).rejects.toThrow(/permission denied/);

    const strangerUpdated = await asUser(db, bob.userId, async (tx) => {
      const r = await tx.query(`update public.guest_questions set resolved_item_id = null where id = $1 returning id`, [
        questionId,
      ]);
      return r.rows.length;
    });
    expect(strangerUpdated).toBe(0);
  });

  it("accepts the supported guest languages and rejects others", async () => {
    const { rows } = await db.query<{ id: string; title: string; body: string }>(
      `select id, title, body from public.knowledge_items where property_id = $1 and visibility = 'guest' limit 1`,
      [alicePropertyId],
    );
    await asUser(db, alice.userId, async (tx) => {
      for (const locale of ["en", "de", "nl", "fr", "es"]) {
        await tx.query(
          `insert into public.knowledge_translations (item_id, locale, title, source_hash) values ($1, $2, 't', 'h')`,
          [rows[0].id, locale],
        );
      }
      await expect(
        tx.query(`insert into public.knowledge_translations (item_id, locale, title, source_hash) values ($1, 'xx', 't', 'h')`, [
          rows[0].id,
        ]),
      ).rejects.toThrow(/locale_check/);
    });
  });
});

describe("host feedback", () => {
  it("lets hosts send feedback as themselves, but never read anyone's", async () => {
    await asUser(db, alice.userId, async (tx) => {
      await tx.query(`insert into public.host_feedback (user_id, organization_id, message) values ($1, $2, 'Flott!')`, [
        alice.userId,
        alice.orgId,
      ]);
      await expect(tx.query(`select * from public.host_feedback`)).rejects.toThrow(/permission denied/);
    });
    await expect(
      asUser(db, bob.userId, (tx) =>
        tx.query(`insert into public.host_feedback (user_id, organization_id, message) values ($1, $2, 'Spoof')`, [
          alice.userId,
          alice.orgId,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});
