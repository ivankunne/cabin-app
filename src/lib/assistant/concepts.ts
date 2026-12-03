import type { KnowledgeCategory } from "@/lib/domain/categories";
import { tokenize } from "./text";

/**
 * Concept groups connect everyday phrasing across the guest languages
 * (nb, en, de, nl, fr, es): "where can we park", "wo können wir parken" and
 * "parkering" all hit `parking`. Each concept may point to the guide
 * sections it usually lives in. Words are normalised on load, so accents and
 * Nordic letters can be written naturally.
 */
const RAW_CONCEPTS: Record<string, { words: string; categories?: KnowledgeCategory[] }> = {
  wifi: {
    words: `wifi internett nett nettverk passord ruter trådløst
      internet network password router wireless wlan
      netzwerk passwort kennwort
      netwerk wachtwoord
      réseau routeur motdepasse
      contraseña clave`,
  },
  checkin: {
    words: `innsjekk ankomst ankomme ankommer
      checkin arrive arrival arriving
      anreise ankunft einchecken ankommen
      inchecken aankomst aankomen
      arrivée arriver enregistrement
      llegada registro`,
    categories: ["arrival"],
  },
  checkout: {
    words: `utsjekk avreise dra drar forlate
      checkout leave leaving departure depart
      abreise auschecken abfahrt
      uitchecken vertrek vertrekken
      départ partir quitter
      salida salir irnos marcharnos`,
    categories: ["departure"],
  },
  access: {
    words: `nøkkel nøkler kode nøkkelboks dør lås inngang
      key keys code lockbox keybox door lock entrance
      schlüssel türcode schlüsselbox schlüsselkasten tür schloss eingang
      sleutel sleutels sleutelkastje deur slot ingang
      clé clés boîte porte serrure entrée
      llave llaves código puerta cerradura acceso`,
    categories: ["arrival"],
  },
  parking: {
    words: `parkering parkere bil biler garasje elbil lader
      park parking car cars garage charger
      parken parkplatz auto ladestation
      parkeren parkeerplaats laadpaal
      garer stationner voiture recharge
      aparcar aparcamiento estacionar coche garaje cargador`,
    categories: ["arrival"],
  },
  directions: {
    words: `veibeskrivelse vei kjøre
      directions road drive gps
      wegbeschreibung anfahrt weg fahren
      routebeschrijving route rijden
      itinéraire chemin conduire
      indicaciones camino carretera conducir`,
    categories: ["arrival"],
  },
  sauna: { words: "badstue sauna", categories: ["home"] },
  fireplace: {
    words: `peis fyre fyring vedovn tenne bål
      fireplace firewood logs woodburner
      kamin brennholz ofen anzünden
      haard openhaard brandhout aanmaken
      cheminée bois allumer poêle
      chimenea leña encender estufa`,
    categories: ["home"],
  },
  heating: {
    words: `varme varmepumpe ovn ovner kaldt temperatur termostat gulvvarme
      heating heat heater cold temperature thermostat
      heizung warm kalt wärmepumpe
      verwarming koud temperatuur thermostaat warmtepomp
      chauffage chaud froid température
      calefacción calor frío temperatura termostato`,
    categories: ["home"],
  },
  hottub: {
    words: "boblebad jacuzzi hottub stamp badestamp whirlpool badezuber bubbelbad spa",
    categories: ["home"],
  },
  kitchen: {
    words: `kjøkken oppvask oppvaskmaskin komfyr kaffe kaffemaskin kjøleskap
      kitchen dishwasher cooker oven stove coffee fridge
      küche geschirrspüler herd backofen kaffee kühlschrank
      keuken vaatwasser fornuis koffie koelkast
      cuisine lavevaisselle four frigo
      cocina lavavajillas horno nevera`,
    categories: ["home"],
  },
  laundry: {
    words: `vaskemaskin klesvask tørketrommel
      washing laundry dryer
      waschmaschine wäsche trockner
      wasmachine droger
      lessive linge
      lavadora secadora`,
    categories: ["home"],
  },
  tv: {
    words: "tv fjernsyn netflix chromecast streaming television fernseher televisie télé televisión",
    categories: ["home"],
  },
  water: {
    words: `vann dusj varmtvann toalett
      water shower toilet
      wasser dusche toilette
      douche wc
      eau
      agua ducha baño`,
    categories: ["home"],
  },
  bedding: {
    words: `seng senger sengetøy håndkle håndklær dyne pute
      bed beds linen sheets towel towels pillow duvet
      bett bettwäsche handtuch handtücher kissen
      beddengoed handdoek handdoeken kussen dekbed
      lit draps serviette serviettes oreiller couette
      cama sábanas toalla toallas almohada edredón`,
    categories: ["home"],
  },
  trash: {
    words: `søppel avfall kildesortering pant container
      garbage trash rubbish recycling bin
      müll abfall mülltonne
      afval vuilnis prullenbak
      poubelle déchets ordures recyclage
      basura reciclaje contenedor`,
    categories: ["departure"],
  },
  pets: {
    words: `hund hunder katt dyr kjæledyr
      dog dogs cat pet pets
      hunde katze haustier
      hond honden kat huisdier
      chien chiens chat animaux
      perro perros gato mascota`,
    categories: ["rules"],
  },
  smoking: { words: "røyk røyking smoke smoking rauchen raucher roken fumer fumeur fumar", categories: ["rules"] },
  noise: {
    words: `støy stille ro fest musikk
      noise quiet party music
      lärm laut ruhe musik
      lawaai stil feest muziek
      bruit calme fête musique
      ruido silencio fiesta música`,
    categories: ["rules"],
  },
  rules: {
    words: `regel regler lov tillatt forbudt
      rule rules allowed
      regeln erlaubt verboten
      regels toegestaan verboden
      règles autorisé interdit
      normas reglas permitido prohibido`,
    categories: ["rules"],
  },
  food: {
    words: `restaurant restauranter spise mat kafe kafé middag lunsj frokost
      eat food cafe dinner lunch breakfast
      essen frühstück mittagessen abendessen
      eten ontbijt
      manger déjeuner dîner
      comer restaurante desayuno cena comida`,
    categories: ["local"],
  },
  shop: {
    words: `butikk butikker matbutikk polet vinmonopol
      shop shops store supermarket grocery groceries
      geschäft laden supermarkt einkaufen
      winkel supermarkt boodschappen
      magasin supermarché courses épicerie
      tienda supermercado compras`,
    categories: ["local"],
  },
  outdoors: {
    words: `tur turer fjell sti ski langrenn alpint
      hike hiking walk mountain trail skiing
      wandern wanderung berg
      wandelen wandeling skiën
      randonnée montagne sentier
      senderismo ruta montaña esquí`,
    categories: ["local"],
  },
  activity: {
    words: `aktivitet aktiviteter attraksjon severdighet bade fiske
      activity activities attraction sightseeing swim swimming fishing
      aktivitäten sehenswürdigkeit schwimmen baden angeln
      activiteiten bezienswaardigheid zwemmen vissen
      activités visiter baignade pêche
      actividades visitar bañarse pescar`,
    categories: ["local"],
  },
  transport: {
    words: `buss tog taxi flyplass
      bus train airport
      zug flughafen bahnhof
      trein vliegveld
      aéroport gare
      autobús tren aeropuerto`,
    categories: ["local"],
  },
  emergency: {
    words: `nød nødsituasjon brann brenner brenn lege legevakt skadet hjelp førstehjelp brannslukker ambulanse politi
      emergency fire ambulance police doctor injured help firstaid extinguisher
      notfall feuer brand arzt notarzt verletzt hilfe feuerlöscher polizei
      noodgeval dokter gewond hulp brandblusser politie
      urgence incendie médecin blessé aide extincteur pompiers
      emergencia incendio médico herido ayuda extintor policía ambulancia`,
    categories: ["safety"],
  },
  contact: {
    words: `kontakt ring ringe telefon nummer vert eier epost
      contact call phone number host owner email mail
      anrufen gastgeber vermieter
      bellen telefoon verhuurder gastheer
      contacter appeler téléphone numéro hôte propriétaire
      contacto llamar teléfono número anfitrión propietario correo`,
  },
  address: {
    words: "adresse beliggenhet address location lage adres locatie emplacement dirección ubicación",
  },
  children: {
    words: `baby barneseng barnestol barn
      cot highchair kids children
      kinderbett hochstuhl kinder
      kinderbed kinderstoel kinderen
      bébé enfants
      bebé cuna trona niños`,
  },
};

export type Concept = keyof typeof RAW_CONCEPTS;

const STEM_TO_CONCEPTS = new Map<string, Set<Concept>>();
export const CONCEPT_CATEGORIES = new Map<Concept, KnowledgeCategory[]>();

for (const [concept, { words, categories }] of Object.entries(RAW_CONCEPTS) as [
  Concept,
  { words: string; categories?: KnowledgeCategory[] },
][]) {
  for (const token of tokenize(words)) {
    const set = STEM_TO_CONCEPTS.get(token) ?? new Set();
    set.add(concept);
    STEM_TO_CONCEPTS.set(token, set);
  }
  if (categories) CONCEPT_CATEGORIES.set(concept, categories);
}

const CONCEPT_STEMS = [...STEM_TO_CONCEPTS.keys()];

/** Concepts present in already-tokenised text. Handles compounds ("badstuebryter"). */
export function conceptsOf(tokens: string[]): Set<Concept> {
  const found = new Set<Concept>();
  for (const token of tokens) {
    // The stemmer may have removed a final -e/-a ("cafes" → "caf"), so also
    // try the stem with those letters restored.
    const direct = [token, `${token}e`, `${token}a`].flatMap((v) => [...(STEM_TO_CONCEPTS.get(v) ?? [])]);
    if (direct.length) {
      for (const c of direct) found.add(c);
      continue;
    }
    if (token.length < 6) continue;
    // Compound words: a known stem at the start (≥4 chars) or end (≥5 chars).
    for (const s of CONCEPT_STEMS) {
      if ((s.length >= 4 && token.startsWith(s)) || (s.length >= 5 && token.endsWith(s))) {
        for (const c of STEM_TO_CONCEPTS.get(s)!) found.add(c);
      }
    }
  }
  return found;
}
