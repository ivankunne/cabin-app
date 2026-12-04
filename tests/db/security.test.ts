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

describe("stays, cleaner links and notifications", () => {
  async function seedStay(checkIn: string, checkOut: string) {
    const { rows } = await db.query<{ token: string; id: string }>(
      `insert into public.stays (property_id, guest_name, check_in, check_out) values ($1, 'Familien Hansen', $2, $3) returning token, id`,
      [alicePropertyId, checkIn, checkOut],
    );
    return rows[0];
  }
  const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" });
  const addDays = (iso: string, n: number) => {
    const d = new Date(`${iso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };

  it("keeps stay-only knowledge out of the public guide, and shows it on a stay link only during the stay", async () => {
    await db.query(
      `insert into public.knowledge_items (property_id, organization_id, category, title, body, status, stay_only)
       values ($1, $2, 'arrival', 'Dørkode', '4711', 'published', true)`,
      [alicePropertyId, alice.orgId],
    );
    const publicGuide = await asAnon(db, async (tx) => {
      const { rows } = await tx.query<{ g: { items: { title: string }[] } }>(`select public.get_guest_guide('fjellro-abc12') as g`);
      return rows[0].g;
    });
    expect(JSON.stringify(publicGuide)).not.toContain("4711");

    const current = await seedStay(addDays(today(), -1), addDays(today(), 2));
    const future = await seedStay(addDays(today(), 10), addDays(today(), 12));
    const stayGuide = async (token: string) =>
      asAnon(db, async (tx) => {
        const { rows } = await tx.query<{ g: { stay: { active: boolean; guestName: string }; items: { title: string }[] } }>(
          `select public.get_stay_guide($1) as g`,
          [token],
        );
        return rows[0].g;
      });

    const now = await stayGuide(current.token);
    expect(now.stay).toMatchObject({ active: true, guestName: "Familien Hansen" });
    expect(now.items.map((i) => i.title)).toContain("Dørkode");

    const later = await stayGuide(future.token);
    expect(later.stay.active).toBe(false);
    expect(JSON.stringify(later)).not.toContain("4711");

    expect(await stayGuide("0".repeat(32))).toBeNull();
  });

  it("only allows booked-guest-only flags on guest-visible content", async () => {
    await expect(
      db.query(
        `insert into public.knowledge_items (property_id, organization_id, category, title, visibility, stay_only)
         values ($1, $2, 'home', 'x', 'private', true)`,
        [alicePropertyId, alice.orgId],
      ),
    ).rejects.toThrow(/stay_only_is_guest_content/);
  });

  it("shows cleaners notes and changeover dates — never guest names — and only when enabled", async () => {
    const token = "a".repeat(32);
    await db.query(`update public.properties set cleaner_token = $2, cleaner_enabled = false where id = $1`, [alicePropertyId, token]);
    const view = async () =>
      asAnon(db, async (tx) => {
        const { rows } = await tx.query<{ v: unknown }>(`select public.get_cleaner_view($1) as v`, [token]);
        return rows[0].v as { notes: { title: string }[]; changeovers: unknown[] } | null;
      });
    expect(await view()).toBeNull();

    await db.query(`update public.properties set cleaner_enabled = true where id = $1`, [alicePropertyId]);
    const enabled = await view();
    expect(enabled!.notes.map((n) => n.title)).toContain("Vaskebyrå");
    expect(enabled!.changeovers.length).toBeGreaterThan(0);
    expect(JSON.stringify(enabled)).not.toContain("Hansen");
    expect(JSON.stringify(enabled)).not.toContain("Badstue");
  });

  it("gives dates marked 'not a booking' no guest link and keeps them from cleaners", async () => {
    const hiddenIn = addDays(today(), 30);
    const hidden = await seedStay(hiddenIn, addDays(hiddenIn, 2));
    await db.query(`update public.stays set ignored_at = now() where id = $1`, [hidden.id]);
    const guide = await asAnon(db, async (tx) => {
      const { rows } = await tx.query<{ g: unknown }>(`select public.get_stay_guide($1) as g`, [hidden.token]);
      return rows[0].g;
    });
    expect(guide).toBeNull();

    const token = "b".repeat(32);
    await db.query(`update public.properties set cleaner_token = $2, cleaner_enabled = true where id = $1`, [alicePropertyId, token]);
    const view = await asAnon(db, async (tx) => {
      const { rows } = await tx.query<{ v: { changeovers: { checkOut: string; nextCheckIn: string | null }[] } }>(
        `select public.get_cleaner_view($1) as v`,
        [token],
      );
      return rows[0].v;
    });
    expect(JSON.stringify(view.changeovers)).not.toContain(hiddenIn);
  });

  it("isolates stays, feeds, reports and notifications per organisation", async () => {
    await db.query(
      `insert into public.notifications (organization_id, property_id, type, title) values ($1, $2, 'guest_issue', 'Varmtvann')`,
      [alice.orgId, alicePropertyId],
    );
    await db.query(
      `insert into public.operation_reports (property_id, kind, message) values ($1, 'issue', 'Lekker kran')`,
      [alicePropertyId],
    );
    const bobSees = await asUser(db, bob.userId, async (tx) => {
      const counts = await Promise.all(
        ["stays", "calendar_feeds", "operation_reports", "notifications"].map(async (t) => {
          const { rows } = await tx.query<{ n: number }>(`select count(*)::int as n from public.${t}`);
          return rows[0].n;
        }),
      );
      return counts;
    });
    expect(bobSees).toEqual([0, 0, 0, 0]);

    const aliceCanMarkRead = await asUser(db, alice.userId, async (tx) => {
      const r = await tx.query(`update public.notifications set read_at = now() where organization_id = $1 returning id`, [alice.orgId]);
      return r.rows.length;
    });
    expect(aliceCanMarkRead).toBe(1);

    await expect(
      asUser(db, alice.userId, (tx) =>
        tx.query(`insert into public.notifications (organization_id, type, title) values ($1, 'guest_issue', 'Spoof')`, [alice.orgId]),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("extras, team invites and push devices", () => {
  it("shows only active extras in the guide, and keeps requests private to the host", async () => {
    await db.query(
      `insert into public.extras (property_id, title, description, price_text, active) values
        ($1, 'Sen utsjekk', 'Til kl. 14', '300 kr', true),
        ($1, 'Skjult tillegg', '', null, false)`,
      [alicePropertyId],
    );
    const guide = await asAnon(db, async (tx) => {
      const { rows } = await tx.query<{ g: { extras: { title: string }[] } }>(`select public.get_guest_guide('fjellro-abc12') as g`);
      return rows[0].g;
    });
    expect(guide.extras.map((e) => e.title)).toEqual(["Sen utsjekk"]);

    // Guests can't write requests directly — only through the server route.
    await expect(
      asAnon(db, (tx) =>
        tx.query(`insert into public.extra_requests (property_id, extra_title) values ($1, 'Sen utsjekk')`, [alicePropertyId]),
      ),
    ).rejects.toThrow(/permission denied/);

    await db.query(`insert into public.extra_requests (property_id, extra_title, contact) values ($1, 'Sen utsjekk', '+47 99999999')`, [
      alicePropertyId,
    ]);
    const bobSees = await asUser(db, bob.userId, async (tx) => {
      const { rows } = await tx.query<{ n: number }>(`select count(*)::int as n from public.extra_requests`);
      return rows[0].n;
    });
    expect(bobSees).toBe(0);
    const aliceSees = await asUser(db, alice.userId, async (tx) => {
      const { rows } = await tx.query<{ n: number }>(`select count(*)::int as n from public.extra_requests`);
      return rows[0].n;
    });
    expect(aliceSees).toBe(1);
  });

  it("lets only owners and admins invite, and nobody read another organisation's invites", async () => {
    await asUser(db, alice.userId, (tx) =>
      tx.query(`insert into public.organization_invites (organization_id, email) values ($1, 'kari@example.com')`, [alice.orgId]),
    );
    const bobSees = await asUser(db, bob.userId, async (tx) => {
      const { rows } = await tx.query<{ n: number }>(`select count(*)::int as n from public.organization_invites`);
      return rows[0].n;
    });
    expect(bobSees).toBe(0);
    await expect(
      asUser(db, bob.userId, (tx) =>
        tx.query(`insert into public.organization_invites (organization_id, email) values ($1, 'x@example.com')`, [alice.orgId]),
      ),
    ).rejects.toThrow(/row-level security/);
    // Nobody can be invited as owner.
    await expect(
      db.query(`insert into public.organization_invites (organization_id, email, role) values ($1, 'y@example.com', 'owner')`, [
        alice.orgId,
      ]),
    ).rejects.toThrow(/check/);
  });

  it("keeps push devices to their owner", async () => {
    await asUser(db, alice.userId, (tx) =>
      tx.query(`insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://push.example/a', 'k', 'a')`, [
        alice.userId,
      ]),
    );
    const bobSees = await asUser(db, bob.userId, async (tx) => {
      const { rows } = await tx.query<{ n: number }>(`select count(*)::int as n from public.push_subscriptions`);
      return rows[0].n;
    });
    expect(bobSees).toBe(0);
    await expect(
      asUser(db, bob.userId, (tx) =>
        tx.query(`insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://push.example/b', 'k', 'a')`, [
          alice.userId,
        ]),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});
