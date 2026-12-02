const TRANSLITERATE: Record<string, string> = {
  æ: "ae",
  ø: "o",
  å: "a",
  ä: "a",
  ö: "o",
  ü: "u",
  ß: "ss",
};

/** "Hytta på Ålfjell" → "hytta-pa-alfjell" */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[æøåäöüß]/g, (ch) => TRANSLITERATE[ch] ?? ch)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

// No 0/o, 1/l/i — readable when typed from a printed QR card.
const SUFFIX_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/**
 * Public guide slug: readable name + random suffix. The suffix makes guide
 * URLs unguessable (~28 million combinations per name), which matters because
 * guides can contain door codes and Wi-Fi passwords.
 */
export function guideSlug(name: string, random: () => number = Math.random): string {
  const base = slugify(name) || "sted";
  let suffix = "";
  const bytes = new Uint8Array(5);
  if (random === Math.random && typeof crypto !== "undefined") {
    crypto.getRandomValues(bytes);
    for (const byte of bytes) suffix += SUFFIX_ALPHABET[byte % SUFFIX_ALPHABET.length];
  } else {
    for (let i = 0; i < 5; i++) suffix += SUFFIX_ALPHABET[Math.floor(random() * SUFFIX_ALPHABET.length)];
  }
  return `${base}-${suffix}`;
}
