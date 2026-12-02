export const AMENITIES = {
  wifi: { nb: "Wi-Fi", en: "Wi-Fi" },
  parking: { nb: "Parkering", en: "Parking" },
  ev_charger: { nb: "Elbillader", en: "EV charger" },
  sauna: { nb: "Badstue", en: "Sauna" },
  hot_tub: { nb: "Boblebad", en: "Hot tub" },
  fireplace: { nb: "Peis", en: "Fireplace" },
  wood_stove: { nb: "Vedovn", en: "Wood stove" },
  dishwasher: { nb: "Oppvaskmaskin", en: "Dishwasher" },
  washing_machine: { nb: "Vaskemaskin", en: "Washing machine" },
  dryer: { nb: "Tørketrommel", en: "Dryer" },
  coffee_machine: { nb: "Kaffemaskin", en: "Coffee machine" },
  tv: { nb: "TV", en: "TV" },
  bbq: { nb: "Grill", en: "Barbecue" },
  outdoor_seating: { nb: "Uteplass", en: "Outdoor seating" },
  boat: { nb: "Båt", en: "Boat" },
  kayak: { nb: "Kajakk", en: "Kayak" },
  bikes: { nb: "Sykler", en: "Bikes" },
  ski_storage: { nb: "Skibod", en: "Ski storage" },
  baby_cot: { nb: "Barneseng", en: "Baby cot" },
  high_chair: { nb: "Barnestol", en: "High chair" },
} as const;

export type Amenity = keyof typeof AMENITIES;
export const AMENITY_KEYS = Object.keys(AMENITIES) as [Amenity, ...Amenity[]];

export function isAmenity(value: string): value is Amenity {
  return value in AMENITIES;
}
