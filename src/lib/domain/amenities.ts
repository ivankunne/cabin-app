import type { GuestLocale } from "@/lib/i18n/guest-locale";

export const AMENITIES = {
  wifi: { nb: "Wi-Fi", en: "Wi-Fi", de: "WLAN", nl: "Wifi", fr: "Wi-Fi", es: "Wifi" },
  parking: { nb: "Parkering", en: "Parking", de: "Parkplatz", nl: "Parkeren", fr: "Parking", es: "Aparcamiento" },
  ev_charger: { nb: "Elbillader", en: "EV charger", de: "E-Auto-Ladestation", nl: "Laadpaal", fr: "Borne de recharge", es: "Cargador eléctrico" },
  sauna: { nb: "Badstue", en: "Sauna", de: "Sauna", nl: "Sauna", fr: "Sauna", es: "Sauna" },
  hot_tub: { nb: "Boblebad", en: "Hot tub", de: "Whirlpool", nl: "Bubbelbad", fr: "Jacuzzi", es: "Jacuzzi" },
  fireplace: { nb: "Peis", en: "Fireplace", de: "Kamin", nl: "Open haard", fr: "Cheminée", es: "Chimenea" },
  wood_stove: { nb: "Vedovn", en: "Wood stove", de: "Holzofen", nl: "Houtkachel", fr: "Poêle à bois", es: "Estufa de leña" },
  dishwasher: { nb: "Oppvaskmaskin", en: "Dishwasher", de: "Geschirrspüler", nl: "Vaatwasser", fr: "Lave-vaisselle", es: "Lavavajillas" },
  washing_machine: { nb: "Vaskemaskin", en: "Washing machine", de: "Waschmaschine", nl: "Wasmachine", fr: "Lave-linge", es: "Lavadora" },
  dryer: { nb: "Tørketrommel", en: "Dryer", de: "Trockner", nl: "Droger", fr: "Sèche-linge", es: "Secadora" },
  coffee_machine: { nb: "Kaffemaskin", en: "Coffee machine", de: "Kaffeemaschine", nl: "Koffiezetapparaat", fr: "Machine à café", es: "Cafetera" },
  tv: { nb: "TV", en: "TV", de: "TV", nl: "Tv", fr: "Télévision", es: "Televisión" },
  bbq: { nb: "Grill", en: "Barbecue", de: "Grill", nl: "Barbecue", fr: "Barbecue", es: "Barbacoa" },
  outdoor_seating: { nb: "Uteplass", en: "Outdoor seating", de: "Terrasse", nl: "Terras", fr: "Terrasse", es: "Terraza" },
  boat: { nb: "Båt", en: "Boat", de: "Boot", nl: "Boot", fr: "Bateau", es: "Barco" },
  kayak: { nb: "Kajakk", en: "Kayak", de: "Kajak", nl: "Kajak", fr: "Kayak", es: "Kayak" },
  bikes: { nb: "Sykler", en: "Bikes", de: "Fahrräder", nl: "Fietsen", fr: "Vélos", es: "Bicicletas" },
  ski_storage: { nb: "Skibod", en: "Ski storage", de: "Skiraum", nl: "Skiberging", fr: "Local à skis", es: "Guardaesquís" },
  baby_cot: { nb: "Barneseng", en: "Baby cot", de: "Babybett", nl: "Babybedje", fr: "Lit bébé", es: "Cuna" },
  high_chair: { nb: "Barnestol", en: "High chair", de: "Hochstuhl", nl: "Kinderstoel", fr: "Chaise haute", es: "Trona" },
} as const satisfies Record<string, Record<GuestLocale, string>>;

export type Amenity = keyof typeof AMENITIES;
export const AMENITY_KEYS = Object.keys(AMENITIES) as [Amenity, ...Amenity[]];

export function isAmenity(value: string): value is Amenity {
  return value in AMENITIES;
}
