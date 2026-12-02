import { createHash } from "node:crypto";

/** Must match public.knowledge_source_hash() in the database. */
export function knowledgeSourceHash(title: string, body: string): string {
  return createHash("md5").update(`${title}\n${body}`, "utf8").digest("hex");
}

/** Must match public.property_source_hash() in the database. */
export function propertySourceHash(tagline: string | null, welcomeMessage: string | null): string {
  return createHash("md5").update(`${tagline ?? ""}\n${welcomeMessage ?? ""}`, "utf8").digest("hex");
}
