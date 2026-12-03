import "server-only";

/**
 * Minimal DeepL client. Only host-written guide content is sent — never guest
 * questions or private notes. Free keys end in ":fx" and use the free API host.
 */
/**
 * DeepL runs only on the production deployment, so local development, tests
 * and preview deployments never spend the monthly character quota. Set
 * DEEPL_ALLOW_NON_PRODUCTION=1 to override deliberately.
 */
export function translationEnabled(): boolean {
  if (!process.env.DEEPL_API_KEY) return false;
  return process.env.VERCEL_ENV === "production" || process.env.DEEPL_ALLOW_NON_PRODUCTION === "1";
}

const MAX_TEXTS_PER_REQUEST = 50;

export async function translateTexts(
  texts: string[],
  { source = "NB", target = "EN-GB" }: { source?: string; target?: string } = {},
): Promise<string[]> {
  const key = process.env.DEEPL_API_KEY;
  if (!key) throw new Error("DEEPL_API_KEY is not set");
  const host = key.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";

  const out: string[] = [];
  for (let i = 0; i < texts.length; i += MAX_TEXTS_PER_REQUEST) {
    const batch = texts.slice(i, i + MAX_TEXTS_PER_REQUEST);
    // Empty strings round-trip as empty without spending characters.
    const toSend = batch.map((t) => t.trim()).filter(Boolean);
    let translated: string[] = [];
    if (toSend.length) {
      const res = await fetch(`${host}/v2/translate`, {
        method: "POST",
        headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: toSend,
          source_lang: source,
          target_lang: target,
          split_sentences: "nonewlines",
          preserve_formatting: true,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`DeepL ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const json = (await res.json()) as { translations: { text: string }[] };
      translated = json.translations.map((t) => t.text);
    }
    let cursor = 0;
    for (const original of batch) out.push(original.trim() ? translated[cursor++] : "");
  }
  return out;
}
