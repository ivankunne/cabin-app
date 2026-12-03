/**
 * Seeds (or refreshes) the public example guide at /stay/eksempel.
 *
 *   node --env-file=.env.local scripts/seed-demo.mjs
 *
 * Idempotent: re-running replaces the demo's content. The demo lives in its
 * own organisation with no members, so nobody can edit it in the app.
 * English and German are hand-written (origin "host") — no DeepL usage.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SLUG = "eksempel";
const ORG_NAME = "Hostwell eksempelguide";
const CONTACT = "ivan@frameflow.no";
const BUCKET = "property-photos";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY");
const db = createClient(url, key, { auth: { persistSession: false } });
const md5 = (s) => createHash("md5").update(s, "utf8").digest("hex");
const must = ({ data, error }, what) => {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
};

// ─── Content ─────────────────────────────────────────────────────────────

const property = {
  name: "Fjellro",
  area: "Hallingdal",
  tagline: "Laftet hytte med utsikt over dalen",
  welcome_message:
    "Så hyggelig at dere kommer! Fyr gjerne i ovnen, ta en tur i badstuen og nyt stillheten. Her finner dere alt dere trenger under oppholdet.",
  max_guests: 6,
  bedrooms: 3,
  amenities: ["wifi", "parking", "ev_charger", "sauna", "wood_stove", "dishwasher", "coffee_machine", "tv", "outdoor_seating"],
  check_in_time: "15:00",
  check_out_time: "11:00",
  wifi_network: "Fjellro-gjest",
  wifi_password: "tyttebaer42",
  host_name: "Hostwell",
  host_email: CONTACT,
  content_language: "nb",
  status: "published",
};

const propertyTranslations = {
  en: {
    tagline: "Log cabin with a view over the valley",
    welcome_message:
      "We're so glad you're coming! Light the stove, enjoy the sauna and the quiet. Everything you need for your stay is right here.",
  },
  de: {
    tagline: "Blockhütte mit Blick über das Tal",
    welcome_message:
      "Schön, dass Sie da sind! Heizen Sie gern den Ofen an, gönnen Sie sich eine Runde in der Sauna und genießen Sie die Ruhe. Hier finden Sie alles, was Sie für Ihren Aufenthalt brauchen.",
  },
};

/** [category, title, body, extras, { en: [title, body], de: [title, body] }] */
const items = [
  [
    "arrival",
    "Veibeskrivelse",
    "Kjør mot sentrum og ta av ved skiltet til Fjellvegen. Hytta er den tredje på venstre side – rød dør og torvtak. De siste 200 meterne er grusvei.",
    {},
    {
      en: ["Directions", "Drive towards the village centre and turn off at the sign for Fjellvegen. The cabin is the third on the left – red door and turf roof. The last 200 metres are gravel."],
      de: ["Anfahrt", "Fahren Sie Richtung Ortszentrum und biegen Sie am Schild „Fjellvegen“ ab. Die Hütte ist die dritte auf der linken Seite – rote Tür und Grasdach. Die letzten 200 Meter sind Schotterweg."],
    },
  ],
  [
    "arrival",
    "Nøkkelboks",
    "Nøkkelboksen henger til venstre for inngangsdøra.\n- Koden får dere på SMS dagen før ankomst\n- Legg nøkkelen tilbake i boksen når dere drar",
    { is_featured: true },
    {
      en: ["Key box", "The key box hangs to the left of the front door.\n- You'll get the code by text message the day before you arrive\n- Put the key back in the box when you leave"],
      de: ["Schlüsselbox", "Die Schlüsselbox hängt links neben der Haustür.\n- Den Code erhalten Sie am Tag vor der Anreise per SMS\n- Legen Sie den Schlüssel bei der Abreise zurück in die Box"],
    },
  ],
  [
    "arrival",
    "Parkering",
    "Det er plass til to biler på gruslommen ved bommen. Om vinteren brøytes det før kl. 08. Elbillader står på veggen ved boden – bruk kabelen som henger der.",
    { is_featured: true },
    {
      en: ["Parking", "There's room for two cars in the gravel lay-by by the barrier. In winter the road is cleared before 8 am. The EV charger is on the wall by the shed – use the cable hanging there."],
      de: ["Parken", "Auf dem Schotterplatz an der Schranke ist Platz für zwei Autos. Im Winter wird vor 8 Uhr geräumt. Die E-Auto-Ladestation hängt an der Wand beim Schuppen – nutzen Sie das Kabel, das dort hängt."],
    },
  ],
  [
    "home",
    "Badstue",
    "1. Slå på bryteren bak døra til badstuen\n2. Vent ca. 45 minutter til den er varm\n3. Hell vann på steinene med øsa – maks en halv øse om gangen\n4. Slå av etter bruk og la døra stå på gløtt",
    {},
    {
      en: ["Sauna", "1. Turn on the switch behind the sauna door\n2. Wait about 45 minutes for it to heat up\n3. Pour water on the stones with the ladle – half a ladle at a time\n4. Switch it off after use and leave the door ajar"],
      de: ["Sauna", "1. Schalter hinter der Saunatür einschalten\n2. Etwa 45 Minuten warten, bis sie warm ist\n3. Mit der Kelle Wasser auf die Steine gießen – höchstens eine halbe Kelle auf einmal\n4. Nach der Nutzung ausschalten und die Tür einen Spalt offen lassen"],
    },
  ],
  [
    "home",
    "Vedovn",
    "Åpne spjeldet helt før dere tenner. Bjørkeved og opptenningsbriketter ligger i boden. Tøm asken i metallbøtta på trappa – bare når den er helt kald.",
    { image: "cabin-interior-stove.jpg", image_alt: "Vedovnen i stua" },
    {
      en: ["Wood stove", "Open the damper fully before you light it. Birch logs and fire starters are in the shed. Empty the ash into the metal bucket on the steps – only when it's completely cold."],
      de: ["Holzofen", "Öffnen Sie die Luftklappe ganz, bevor Sie anzünden. Birkenholz und Anzünder liegen im Schuppen. Leeren Sie die Asche in den Metalleimer auf der Treppe – nur wenn sie ganz kalt ist."],
    },
  ],
  [
    "home",
    "Oppvarming",
    "Varmepumpa styres med den hvite fjernkontrollen på veggen i stua. 21 grader er passe. Gulvvarmen på badet står alltid på.",
    {},
    {
      en: ["Heating", "The heat pump is controlled with the white remote on the living room wall. 21 degrees is about right. The underfloor heating in the bathroom is always on."],
      de: ["Heizung", "Die Wärmepumpe wird mit der weißen Fernbedienung an der Wohnzimmerwand gesteuert. 21 Grad sind angenehm. Die Fußbodenheizung im Bad ist immer an."],
    },
  ],
  [
    "home",
    "Kjøkken",
    "Kaffetrakteren står i hjørnet, filter ligger i skuffen under. Oppvaskmaskinen tar tabletter fra skapet under vasken.",
    {},
    {
      en: ["Kitchen", "The coffee maker is in the corner, with filters in the drawer below. Dishwasher tablets are in the cupboard under the sink."],
      de: ["Küche", "Die Kaffeemaschine steht in der Ecke, Filter liegen in der Schublade darunter. Spülmaschinentabs finden Sie im Schrank unter der Spüle."],
    },
  ],
  [
    "home",
    "TV og internett",
    "TV-en har Netflix og Chromecast. Bruk den svarte fjernkontrollen. Wi-Fi-passordet står øverst i guiden.",
    {},
    {
      en: ["TV and internet", "The TV has Netflix and Chromecast. Use the black remote. The Wi-Fi password is at the top of this guide."],
      de: ["Fernseher und Internet", "Der Fernseher hat Netflix und Chromecast. Nutzen Sie die schwarze Fernbedienung. Das WLAN-Passwort steht oben in diesem Guide."],
    },
  ],
  [
    "rules",
    "Husregler",
    "- Ingen røyking innendørs\n- Hund er velkommen etter avtale\n- Ro etter kl. 23 – lyden bærer langt i dalen\n- Maks 6 overnattende gjester",
    {},
    {
      en: ["House rules", "- No smoking indoors\n- Dogs are welcome by arrangement\n- Quiet after 11 pm – sound carries far in the valley\n- Maximum 6 overnight guests"],
      de: ["Hausregeln", "- Rauchen im Haus ist nicht erlaubt\n- Hunde sind nach Absprache willkommen\n- Ruhe ab 23 Uhr – Geräusche tragen weit im Tal\n- Höchstens 6 Übernachtungsgäste"],
    },
  ],
  [
    "departure",
    "Før dere drar",
    "- Ta ut søppel til containeren ved bommen (restavfall, plast og papp hver for seg)\n- Kjør oppvaskmaskinen\n- Skru varmepumpa ned til 16 grader\n- Legg nøkkelen tilbake i nøkkelboksen",
    {},
    {
      en: ["Before you leave", "- Take the rubbish to the container by the barrier (general waste, plastic and cardboard separately)\n- Run the dishwasher\n- Turn the heat pump down to 16 degrees\n- Put the key back in the key box"],
      de: ["Vor der Abreise", "- Müll zum Container an der Schranke bringen (Restmüll, Plastik und Pappe getrennt)\n- Spülmaschine laufen lassen\n- Wärmepumpe auf 16 Grad herunterdrehen\n- Schlüssel zurück in die Schlüsselbox legen"],
    },
  ],
  [
    "local",
    "Bakeriet i sentrum",
    "Ferske kanelboller og god kaffe, ti minutter med bil. Kom tidlig i helgene – bollene går fort.",
    { details: { kind: "cafe", url: null, address: null } },
    {
      en: ["The bakery in the village", "Fresh cinnamon buns and good coffee, ten minutes by car. Come early at weekends – the buns go fast."],
      de: ["Die Bäckerei im Ort", "Frische Zimtschnecken und guter Kaffee, zehn Minuten mit dem Auto. Am Wochenende früh kommen – die Schnecken sind schnell weg."],
    },
  ],
  [
    "local",
    "Toppturen bak hytta",
    "Merket sti starter 100 meter opp veien. Ca. to timer tur-retur, med flott utsikt over dalen. Ta med vann – det finnes ingen bekker på toppen.",
    { details: { kind: "hike", url: null, address: null } },
    {
      en: ["The summit hike behind the cabin", "A marked trail starts 100 metres up the road. About two hours there and back, with a great view over the valley. Bring water – there are no streams at the top."],
      de: ["Gipfeltour hinter der Hütte", "Ein markierter Weg beginnt 100 Meter die Straße hinauf. Etwa zwei Stunden hin und zurück, mit tollem Blick über das Tal. Nehmen Sie Wasser mit – oben gibt es keine Bäche."],
    },
  ],
  [
    "local",
    "Matbutikk",
    "Nærmeste matbutikk ligger i sentrum, ti minutter med bil. På søndager er butikken på bensinstasjonen åpen.",
    { details: { kind: "shop", url: null, address: null } },
    {
      en: ["Grocery shop", "The nearest grocery shop is in the village centre, ten minutes by car. On Sundays the shop at the petrol station is open."],
      de: ["Lebensmittelgeschäft", "Das nächste Lebensmittelgeschäft ist im Ortszentrum, zehn Minuten mit dem Auto. Sonntags hat der Laden an der Tankstelle geöffnet."],
    },
  ],
  [
    "safety",
    "Sikkerhet",
    "Brannslukker står i gangen, og røykvarsleren sitter i taket i stua. Førstehjelpsskrinet ligger i skuffen på badet. Legevakt: 116 117.",
    {},
    {
      en: ["Safety", "The fire extinguisher is in the hallway and the smoke alarm is on the living room ceiling. The first-aid kit is in the bathroom drawer. Out-of-hours doctor: 116 117."],
      de: ["Sicherheit", "Der Feuerlöscher steht im Flur, der Rauchmelder hängt an der Wohnzimmerdecke. Der Erste-Hilfe-Kasten liegt in der Schublade im Bad. Ärztlicher Notdienst: 116 117."],
    },
  ],
  [
    "about",
    "Om hytta",
    "Fjellro ble bygget i 1978 og pusset opp i 2022. Tre soverom, badstue og stor terrasse med utsikt over dalen. Alt dere trenger skal være her – mangler noe, si gjerne ifra.",
    {},
    {
      en: ["About the cabin", "Fjellro was built in 1978 and renovated in 2022. Three bedrooms, a sauna and a large terrace overlooking the valley. Everything you need should be here – if something's missing, just let us know."],
      de: ["Über die Hütte", "Fjellro wurde 1978 gebaut und 2022 renoviert. Drei Schlafzimmer, eine Sauna und eine große Terrasse mit Blick über das Tal. Alles, was Sie brauchen, sollte hier sein – fehlt etwas, sagen Sie gern Bescheid."],
    },
  ],
  // Private: shows hosts that operations notes never reach guests.
  ["operations", "Vask og påfyll", "Vask hver tirsdag. Ekstra sengetøy ligger på loftet.", { visibility: "private" }, null],
];

const photos = [
  { file: "fjord-grass-roofs.jpg", alt: "Hytter med torvtak over fjorden" },
  { file: "cabin-interior-stove.jpg", alt: "Stua med vedovn" },
  { file: "glass-cabin-stove.jpg", alt: "Glassveggene ut mot skogen" },
];

// ─── Seed ────────────────────────────────────────────────────────────────

async function upload(path, file) {
  const bytes = readFileSync(new URL(`../src/assets/photos/${file}`, import.meta.url));
  must(await db.storage.from(BUCKET).upload(path, bytes, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" }), `upload ${file}`);
}

async function main() {
  // Organisation without members — only the service role can change it.
  let org = must(await db.from("organizations").select("id").eq("name", ORG_NAME).maybeSingle(), "find org");
  if (!org) org = must(await db.from("organizations").insert({ name: ORG_NAME }).select("id").single(), "create org");
  const members = must(await db.from("organization_members").select("user_id").eq("organization_id", org.id), "members");
  if (members.length) throw new Error("Demo organisation unexpectedly has members – refusing to modify it.");

  let prop = must(await db.from("properties").select("id, organization_id").eq("slug", SLUG).maybeSingle(), "find property");
  if (prop && prop.organization_id !== org.id) throw new Error(`Slug "${SLUG}" belongs to another organisation – aborting.`);
  if (prop) {
    must(await db.from("properties").update(property).eq("id", prop.id).select("id").single(), "update property");
  } else {
    prop = must(
      await db.from("properties").insert({ ...property, organization_id: org.id, slug: SLUG, published_at: new Date().toISOString() }).select("id").single(),
      "create property",
    );
  }

  // Fresh content: remove previous demo items and photos (this property only).
  must(await db.from("knowledge_items").delete().eq("property_id", prop.id), "clear items");
  must(await db.from("property_photos").delete().eq("property_id", prop.id), "clear photos");

  const folder = `${org.id}/${prop.id}`;
  for (const [index, photo] of photos.entries()) {
    const path = `${folder}/demo-${index}.jpg`;
    await upload(path, photo.file);
    must(await db.from("property_photos").insert({ property_id: prop.id, storage_path: path, alt: photo.alt, position: index }), "photo row");
  }

  for (const [position, [category, title, body, extras, translations]] of items.entries()) {
    const { image, image_alt, details, visibility, is_featured } = extras;
    let imageFields = {};
    if (image) {
      const path = `${folder}/items/demo-${position}.jpg`;
      await upload(path, image);
      imageFields = { image_path: path, image_alt: image_alt ?? null };
    }
    const row = must(
      await db
        .from("knowledge_items")
        .insert({
          property_id: prop.id,
          category,
          title,
          body,
          status: "published",
          visibility: visibility ?? "guest",
          is_featured: is_featured ?? false,
          details: details ?? {},
          position,
          published_at: new Date().toISOString(),
          ...imageFields,
        })
        .select("id")
        .single(),
      `item ${title}`,
    );
    if (!translations) continue;
    const hash = md5(`${title}\n${body}`);
    const rows = Object.entries(translations).map(([locale, [t, b]]) => ({
      item_id: row.id,
      locale,
      title: t,
      body: b,
      source_hash: hash,
      origin: "host",
    }));
    must(await db.from("knowledge_translations").insert(rows), `translations ${title}`);
  }

  const propertyHash = md5(`${property.tagline}\n${property.welcome_message}`);
  must(await db.from("property_translations").delete().eq("property_id", prop.id), "clear property translations");
  must(
    await db.from("property_translations").insert(
      Object.entries(propertyTranslations).map(([locale, t]) => ({ property_id: prop.id, locale, ...t, source_hash: propertyHash, origin: "host" })),
    ),
    "property translations",
  );

  console.log(`Demo guide ready: /stay/${SLUG} (${items.length} entries, ${photos.length} photos)`);
}

await main();
