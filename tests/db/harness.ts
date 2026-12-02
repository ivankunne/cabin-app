import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";

const root = path.resolve(__dirname, "../..");

/** Boots Postgres in-process with Supabase stubs and every migration applied. */
export async function createTestDb() {
  const db = new PGlite();
  await db.exec(readFileSync(path.join(__dirname, "supabase-stubs.sql"), "utf8"));
  const dir = path.join(root, "supabase/migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(path.join(dir, file), "utf8"));
  }
  return db;
}

type Db = Awaited<ReturnType<typeof createTestDb>>;

/** Creates an auth user (fires the signup trigger) and returns ids. */
export async function createUser(db: Db, email: string, fullName?: string) {
  const { rows } = await db.query<{ id: string }>(
    `insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
    [email, JSON.stringify(fullName ? { full_name: fullName } : {})],
  );
  const userId = rows[0].id;
  const org = await db.query<{ organization_id: string }>(
    `select organization_id from public.organization_members where user_id = $1`,
    [userId],
  );
  return { userId, orgId: org.rows[0].organization_id };
}

/** Runs `fn` as an authenticated user, under RLS, inside a rolled-back transaction. */
export async function asUser<T>(db: Db, userId: string, fn: (tx: Transaction) => Promise<T>) {
  return runAs(db, "authenticated", userId, fn);
}

export async function asAnon<T>(db: Db, fn: (tx: Transaction) => Promise<T>) {
  return runAs(db, "anon", "", fn);
}

/** Runs as the service role (server-side writes), rolled back afterwards. */
export async function asService<T>(db: Db, fn: (tx: Transaction) => Promise<T>) {
  return runAs(db, "service_role", "", fn);
}

async function runAs<T>(
  db: Db,
  role: "anon" | "authenticated" | "service_role",
  sub: string,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  let result: T;
  try {
    await db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [sub]);
      await tx.exec(`set local role ${role}`);
      result = await fn(tx);
      throw new Rollback();
    });
  } catch (error) {
    if (!(error instanceof Rollback)) throw error;
  }
  return result!;
}

class Rollback extends Error {}
