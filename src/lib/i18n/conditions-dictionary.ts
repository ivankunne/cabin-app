import type { GuestLocale } from "./guest-locale";
import type { WarningLevel, WeatherKind } from "@/lib/conditions/met";

/** Words for the weather, warnings and daylight panel, in every guest language. */
type ConditionsDictionary = {
  title: string;
  now: string;
  wind: (ms: number) => string;
  sunrise: string;
  sunset: string;
  daylight: (h: number, m: number) => string;
  polarDay: string;
  polarNight: string;
  source: string;
  seeOnYr: string;
  warning: (level: WarningLevel, event: string) => string;
  until: (when: string) => string;
  kinds: Record<WeatherKind, string>;
  events: Record<string, string>;
  fallbackEvent: string;
};

const nb: ConditionsDictionary = {
  title: "Vær og dagslys",
  now: "Nå",
  wind: (ms) => `${ms} m/s vind`,
  sunrise: "Soloppgang",
  sunset: "Solnedgang",
  daylight: (h, m) => `${h} t ${m} min dagslys`,
  polarDay: "Midnattssol – sola går ikke ned",
  polarNight: "Mørketid – sola kommer ikke over horisonten",
  source: "Værdata fra MET Norge",
  seeOnYr: "Se hele varselet på Yr",
  warning: (level, event) => `${{ yellow: "Gult", orange: "Oransje", red: "Rødt" }[level]} farevarsel: ${event}`,
  until: (when) => `til ${when}`,
  kinds: { clear: "Klarvær", partly: "Delvis skyet", cloudy: "Skyet", fog: "Tåke", rain: "Regn", sleet: "Sludd", snow: "Snø", thunder: "Torden" },
  events: { wind: "vind", gale: "kuling", ice: "is på veiene", icing: "ising", snow: "snø", rain: "regn", rainFlood: "flom fra regn", flood: "flom", landslide: "jordskred", avalanches: "snøskred", forestFire: "skogbrannfare", stormSurge: "stormflo", blowingSnow: "snøfokk", lightning: "lyn", polarLow: "polart lavtrykk" },
  fallbackEvent: "farlig vær",
};

const en: ConditionsDictionary = {
  title: "Weather and daylight",
  now: "Now",
  wind: (ms) => `${ms} m/s wind`,
  sunrise: "Sunrise",
  sunset: "Sunset",
  daylight: (h, m) => `${h} h ${m} min of daylight`,
  polarDay: "Midnight sun – the sun doesn't set",
  polarNight: "Polar night – the sun stays below the horizon",
  source: "Weather data from MET Norway",
  seeOnYr: "See the full forecast on Yr",
  warning: (level, event) => `${{ yellow: "Yellow", orange: "Orange", red: "Red" }[level]} warning: ${event}`,
  until: (when) => `until ${when}`,
  kinds: { clear: "Clear", partly: "Partly cloudy", cloudy: "Cloudy", fog: "Fog", rain: "Rain", sleet: "Sleet", snow: "Snow", thunder: "Thunder" },
  events: { wind: "wind", gale: "gale", ice: "icy roads", icing: "icing", snow: "snow", rain: "rain", rainFlood: "flooding from rain", flood: "flooding", landslide: "landslides", avalanches: "avalanches", forestFire: "forest fire danger", stormSurge: "storm surge", blowingSnow: "blowing snow", lightning: "lightning", polarLow: "polar low" },
  fallbackEvent: "severe weather",
};

const de: ConditionsDictionary = {
  title: "Wetter und Tageslicht",
  now: "Jetzt",
  wind: (ms) => `${ms} m/s Wind`,
  sunrise: "Sonnenaufgang",
  sunset: "Sonnenuntergang",
  daylight: (h, m) => `${h} Std. ${m} Min. Tageslicht`,
  polarDay: "Mitternachtssonne – die Sonne geht nicht unter",
  polarNight: "Polarnacht – die Sonne bleibt unter dem Horizont",
  source: "Wetterdaten von MET Norway",
  seeOnYr: "Vollständige Vorhersage auf Yr",
  warning: (level, event) => `${{ yellow: "Gelbe", orange: "Orange", red: "Rote" }[level]} Warnung: ${event}`,
  until: (when) => `bis ${when}`,
  kinds: { clear: "Klar", partly: "Teilweise bewölkt", cloudy: "Bewölkt", fog: "Nebel", rain: "Regen", sleet: "Schneeregen", snow: "Schnee", thunder: "Gewitter" },
  events: { wind: "Wind", gale: "Sturm", ice: "Glätte", icing: "Vereisung", snow: "Schnee", rain: "Regen", rainFlood: "Hochwasser durch Regen", flood: "Hochwasser", landslide: "Erdrutsche", avalanches: "Lawinen", forestFire: "Waldbrandgefahr", stormSurge: "Sturmflut", blowingSnow: "Schneeverwehungen", lightning: "Blitze", polarLow: "Polartief" },
  fallbackEvent: "Unwetter",
};

const nl: ConditionsDictionary = {
  title: "Weer en daglicht",
  now: "Nu",
  wind: (ms) => `${ms} m/s wind`,
  sunrise: "Zonsopgang",
  sunset: "Zonsondergang",
  daylight: (h, m) => `${h} u ${m} min daglicht`,
  polarDay: "Middernachtszon – de zon gaat niet onder",
  polarNight: "Poolnacht – de zon komt niet boven de horizon",
  source: "Weergegevens van MET Norway",
  seeOnYr: "Bekijk de volledige verwachting op Yr",
  warning: (level, event) => `${{ yellow: "Code geel", orange: "Code oranje", red: "Code rood" }[level]}: ${event}`,
  until: (when) => `tot ${when}`,
  kinds: { clear: "Helder", partly: "Half bewolkt", cloudy: "Bewolkt", fog: "Mist", rain: "Regen", sleet: "Natte sneeuw", snow: "Sneeuw", thunder: "Onweer" },
  events: { wind: "wind", gale: "storm", ice: "gladheid", icing: "ijsafzetting", snow: "sneeuw", rain: "regen", rainFlood: "overstroming door regen", flood: "overstroming", landslide: "aardverschuivingen", avalanches: "lawines", forestFire: "bosbrandgevaar", stormSurge: "stormvloed", blowingSnow: "sneeuwjacht", lightning: "bliksem", polarLow: "poollaag" },
  fallbackEvent: "zwaar weer",
};

const fr: ConditionsDictionary = {
  title: "Météo et lumière du jour",
  now: "Maintenant",
  wind: (ms) => `vent ${ms} m/s`,
  sunrise: "Lever du soleil",
  sunset: "Coucher du soleil",
  daylight: (h, m) => `${h} h ${m} min de jour`,
  polarDay: "Soleil de minuit – le soleil ne se couche pas",
  polarNight: "Nuit polaire – le soleil reste sous l’horizon",
  source: "Données météo de MET Norway",
  seeOnYr: "Voir les prévisions complètes sur Yr",
  warning: (level, event) => `Vigilance ${{ yellow: "jaune", orange: "orange", red: "rouge" }[level]} : ${event}`,
  until: (when) => `jusqu’à ${when}`,
  kinds: { clear: "Ciel dégagé", partly: "Partiellement nuageux", cloudy: "Nuageux", fog: "Brouillard", rain: "Pluie", sleet: "Neige fondue", snow: "Neige", thunder: "Orage" },
  events: { wind: "vent", gale: "coup de vent", ice: "verglas", icing: "givrage", snow: "neige", rain: "pluie", rainFlood: "crues dues à la pluie", flood: "inondations", landslide: "glissements de terrain", avalanches: "avalanches", forestFire: "risque d’incendie", stormSurge: "onde de tempête", blowingSnow: "poudrerie", lightning: "foudre", polarLow: "dépression polaire" },
  fallbackEvent: "intempéries",
};

const es: ConditionsDictionary = {
  title: "Tiempo y luz del día",
  now: "Ahora",
  wind: (ms) => `viento ${ms} m/s`,
  sunrise: "Amanecer",
  sunset: "Atardecer",
  daylight: (h, m) => `${h} h ${m} min de luz`,
  polarDay: "Sol de medianoche: el sol no se pone",
  polarNight: "Noche polar: el sol no sale",
  source: "Datos meteorológicos de MET Norway",
  seeOnYr: "Ver el pronóstico completo en Yr",
  warning: (level, event) => `Aviso ${{ yellow: "amarillo", orange: "naranja", red: "rojo" }[level]}: ${event}`,
  until: (when) => `hasta ${when}`,
  kinds: { clear: "Despejado", partly: "Parcialmente nublado", cloudy: "Nublado", fog: "Niebla", rain: "Lluvia", sleet: "Aguanieve", snow: "Nieve", thunder: "Tormenta" },
  events: { wind: "viento", gale: "temporal", ice: "hielo en la carretera", icing: "engelamiento", snow: "nieve", rain: "lluvia", rainFlood: "inundaciones por lluvia", flood: "inundaciones", landslide: "deslizamientos", avalanches: "aludes", forestFire: "riesgo de incendio forestal", stormSurge: "marejada ciclónica", blowingSnow: "ventisca", lightning: "rayos", polarLow: "baja polar" },
  fallbackEvent: "fenómenos adversos",
};

const DICTIONARIES: Record<GuestLocale, ConditionsDictionary> = { nb, en, de, nl, fr, es };

export function conditionsDictionary(locale: GuestLocale): ConditionsDictionary {
  return DICTIONARIES[locale];
}
