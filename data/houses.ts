import hero from "@/assets/hero.jpg";
import house1 from "@/assets/house-1.jpg";
import house2 from "@/assets/house-2.jpg";
import house3 from "@/assets/house-3.jpg";
import house4 from "@/assets/house-4.jpg";
import house5 from "@/assets/house-5.jpg";
import banya from "@/assets/interior-banya.jpg";
import billiards from "@/assets/interior-billiards.jpg";
import pool from "@/assets/interior-pool.jpg";
import banquet from "@/assets/interior-banquet.jpg";

export const AMENITIES = [
  { key: "banya", label: "Баня" },
  { key: "pool", label: "Бассейн" },
  { key: "billiards", label: "Бильярд" },
  { key: "tennis", label: "Теннис" },
  { key: "hammam", label: "Хамам" },
  { key: "sauna", label: "Сауна" },
  { key: "banquet", label: "Банкетный зал" },
  { key: "catering", label: "Кейтеринг" },
] as const;

export type AmenityKey = (typeof AMENITIES)[number]["key"];

export const AMENITY_KEYS: readonly AmenityKey[] = AMENITIES.map((a) => a.key);

export function amenityLabel(key: AmenityKey): string {
  return AMENITIES.find((a) => a.key === key)?.label ?? key;
}

export const DIRECTIONS = [
  "Москва",
  "Новорижское шоссе",
  "Рублёво-Успенское шоссе",
  "Ярославское шоссе",
  "Дмитровское шоссе",
  "Ленинградское шоссе",
  "Калужское шоссе",
  "Симферопольское шоссе",
  "Новорязанское шоссе",
  "Минское шоссе",
] as const;

export type Direction = (typeof DIRECTIONS)[number];

/** Sides of the world that group highways; "Москва" belongs to none. */
export const SIDES = ["Север", "Северо-запад", "Запад", "Юго-запад", "Юг", "Восток"] as const;
export type Side = (typeof SIDES)[number];

export const DIRECTION_SIDE: Record<Exclude<Direction, "Москва">, Side> = {
  "Дмитровское шоссе": "Север",
  "Ярославское шоссе": "Север",
  "Ленинградское шоссе": "Северо-запад",
  "Новорижское шоссе": "Запад",
  "Рублёво-Успенское шоссе": "Запад",
  "Минское шоссе": "Запад",
  "Калужское шоссе": "Юго-запад",
  "Симферопольское шоссе": "Юг",
  "Новорязанское шоссе": "Восток",
};

export function directionSide(d: Direction): Side | null {
  return d === "Москва" ? null : DIRECTION_SIDE[d];
}

export function directionsOfSide(side: Side): Direction[] {
  return DIRECTIONS.filter((d) => directionSide(d) === side);
}

export interface House {
  id: string;
  title: string;
  town: string;
  direction: Direction;
  /** Kilometres from MKAD; 0 means inside Moscow. */
  distanceKm: number;
  pricePerNight: number;
  weekendPricePerNight?: number | null;
  guests: number;
  bedrooms: number;
  areaM2: number;
  minNights: number;
  /** null for owner-added houses that have no reviews yet. */
  rating: number | null;
  reviews: number;
  amenities: AmenityKey[];
  images: string[];
  description: string;
  lat: number | null;
  lng: number | null;
  /** YYYY-MM-DD days the owner rents the house out; undefined means any day (example houses). */
  availableDates?: string[] | undefined;
}

/** Example houses plus owner houses approved by a manager. */
/** What a night on Friday or Saturday costs: the owner's weekend rate, or the usual price. */
export function weekendPriceOf(h: Pick<House, "pricePerNight" | "weekendPricePerNight">): number {
  return h.weekendPricePerNight ?? h.pricePerNight;
}

export function mergeCatalog(ownerHouses: House[]): House[] {
  return [...ownerHouses, ...HOUSES];
}

export const HOUSES: House[] = [
  {
    id: "sosnovyi-dom-istra",
    title: "Сосновый дом у Истры",
    town: "Истра",
    direction: "Новорижское шоссе",
    distanceKm: 45,
    pricePerNight: 24000,
    guests: 10,
    bedrooms: 4,
    areaM2: 240,
    minNights: 2,
    rating: 4.9,
    reviews: 86,
    amenities: ["banya", "billiards", "catering"],
    images: [hero, banya, billiards],
    description:
      "Дом из клеёного бруса с панорамным остеклением посреди соснового леса. Просторная терраса, камин в гостиной, русская баня на дровах и бильярдная на втором этаже. По запросу организуем ужин от шефа.",
    lat: 55.9152,
    lng: 36.8607,
  },
  {
    id: "usadba-s-basseinom-zvenigorod",
    title: "Усадьба с бассейном",
    town: "Звенигород",
    direction: "Новорижское шоссе",
    distanceKm: 40,
    pricePerNight: 38000,
    guests: 16,
    bedrooms: 6,
    areaM2: 420,
    minNights: 2,
    rating: 4.8,
    reviews: 54,
    amenities: ["pool", "sauna", "billiards", "banquet", "catering"],
    images: [house1, pool, banquet],
    description:
      "Кирпичная усадьба в окружении берёз: открытый подогреваемый бассейн, финская сауна, зал для застолий на 30 человек. Подходит для юбилеев, корпоративов и больших семейных выходных.",
    lat: 55.7295,
    lng: 36.8553,
  },
  {
    id: "brevenchatyi-dom-na-ozere",
    title: "Бревенчатый дом на озере Сенеж",
    town: "Солнечногорск",
    direction: "Ленинградское шоссе",
    distanceKm: 50,
    pricePerNight: 21000,
    guests: 8,
    bedrooms: 3,
    areaM2: 180,
    minNights: 2,
    rating: 4.9,
    reviews: 112,
    amenities: ["banya"],
    images: [house2, banya, billiards],
    description:
      "Сруб ручной рубки на первой линии озера с собственным пирсом и лодкой. Баня на берегу — из парилки сразу в воду. Тишина, сосны и закаты над озером.",
    lat: 56.1934,
    lng: 36.9946,
  },
  {
    id: "barnhouse-yakhroma",
    title: "Барнхаус в Яхроме",
    town: "Яхрома",
    direction: "Дмитровское шоссе",
    distanceKm: 55,
    pricePerNight: 16000,
    guests: 6,
    bedrooms: 3,
    areaM2: 140,
    minNights: 1,
    rating: 4.7,
    reviews: 73,
    amenities: ["sauna"],
    images: [house3, pool, billiards],
    description:
      "Современный барнхаус рядом с горнолыжными курортами Яхромы и Сорочан. Сауна, кухня-гостиная с видом на лес и уютные спальни под скатом крыши.",
    lat: 56.2893,
    lng: 37.4836,
  },
  {
    id: "osobnyak-zhukovka",
    title: "Особняк на Рублёвке",
    town: "Жуковка",
    direction: "Рублёво-Успенское шоссе",
    distanceKm: 12,
    pricePerNight: 95000,
    guests: 30,
    bedrooms: 8,
    areaM2: 900,
    minNights: 1,
    rating: 5.0,
    reviews: 28,
    amenities: ["pool", "tennis", "hammam", "sauna", "billiards", "banquet", "catering"],
    images: [house4, banquet, pool],
    description:
      "Классический особняк с колоннами и регулярным садом. Крытый бассейн, хамам, теннисный корт, бильярд и банкетный зал. Идеально для свадеб, выездных мероприятий и праздников с размахом.",
    lat: 55.7349,
    lng: 37.2397,
  },
  {
    id: "a-frame-na-ruze",
    title: "A-frame с купелью над рекой",
    town: "Руза",
    direction: "Минское шоссе",
    distanceKm: 95,
    pricePerNight: 14000,
    guests: 4,
    bedrooms: 2,
    areaM2: 75,
    minNights: 2,
    rating: 4.9,
    reviews: 141,
    amenities: ["sauna"],
    images: [house5, banya, pool],
    description:
      "Треугольный домик на склоне над рекой Рузой. Горячая купель на террасе, мини-сауна и вид на долину. Для двоих или небольшой компании, которая хочет тишины.",
    lat: 55.7015,
    lng: 36.1959,
  },
  {
    id: "dacha-serebryanyi-bor",
    title: "Дача в Серебряном Бору",
    town: "Москва, Серебряный Бор",
    direction: "Москва",
    distanceKm: 0,
    pricePerNight: 32000,
    guests: 10,
    bedrooms: 4,
    areaM2: 260,
    minNights: 1,
    rating: 4.8,
    reviews: 47,
    amenities: ["banya", "billiards", "catering"],
    images: [house1, billiards, banya],
    description:
      "Загородный отдых, не выезжая из Москвы: сосновый бор, пляжи Москвы-реки в пешей доступности, баня и бильярд. Удобно для вечеринок и встреч с друзьями.",
    lat: 55.7818,
    lng: 37.4269,
  },
  {
    id: "kottedzh-pushkino",
    title: "Коттедж для большой компании",
    town: "Пушкино",
    direction: "Ярославское шоссе",
    distanceKm: 18,
    pricePerNight: 28000,
    guests: 20,
    bedrooms: 6,
    areaM2: 380,
    minNights: 1,
    rating: 4.6,
    reviews: 95,
    amenities: ["banya", "pool", "billiards", "banquet"],
    images: [hero, banquet, pool],
    description:
      "Двухэтажный коттедж с крытым бассейном, русской баней и банкетным залом. Большая беседка с мангалом, детская площадка и парковка на 10 машин.",
    lat: 56.0113,
    lng: 37.8473,
  },
  {
    id: "villa-nakhabino",
    title: "Вилла с хамамом",
    town: "Нахабино",
    direction: "Новорижское шоссе",
    distanceKm: 15,
    pricePerNight: 45000,
    guests: 14,
    bedrooms: 5,
    areaM2: 450,
    minNights: 1,
    rating: 4.9,
    reviews: 39,
    amenities: ["hammam", "pool", "sauna", "catering"],
    images: [house4, pool, banya],
    description:
      "Светлая вилла в закрытом посёлке: турецкий хамам, финская сауна и крытый бассейн с противотоком. Дизайнерский интерьер и обслуживание по запросу.",
    lat: 55.8406,
    lng: 37.1745,
  },
  {
    id: "lesnoi-dom-chekhov",
    title: "Лесной дом у Чехова",
    town: "Чехов",
    direction: "Симферопольское шоссе",
    distanceKm: 55,
    pricePerNight: 12000,
    guests: 6,
    bedrooms: 2,
    areaM2: 110,
    minNights: 2,
    rating: 4.7,
    reviews: 64,
    amenities: ["banya"],
    images: [house3, banya, billiards],
    description:
      "Небольшой тёплый дом на опушке леса рядом с усадьбой Мелихово. Баня по-белому, печь, веранда и грибные места в пяти минутах ходьбы.",
    lat: 55.1426,
    lng: 37.4555,
  },
  {
    id: "sportivnaya-usadba-ramenskoe",
    title: "Спортивная усадьба",
    town: "Раменское",
    direction: "Новорязанское шоссе",
    distanceKm: 30,
    pricePerNight: 36000,
    guests: 18,
    bedrooms: 6,
    areaM2: 400,
    minNights: 1,
    rating: 4.8,
    reviews: 51,
    amenities: ["tennis", "pool", "billiards", "sauna", "banquet", "catering"],
    images: [house1, billiards, banquet],
    description:
      "Усадьба для активного отдыха: теннисный корт, открытый бассейн, бильярд и сауна. Зал для банкетов и командных мероприятий, кейтеринг от партнёров.",
    lat: 55.5672,
    lng: 38.2302,
  },
  {
    id: "dom-u-reki-pakhra",
    title: "Дом у реки Пахры",
    town: "Красная Пахра",
    direction: "Калужское шоссе",
    distanceKm: 25,
    pricePerNight: 19000,
    guests: 12,
    bedrooms: 4,
    areaM2: 210,
    minNights: 2,
    rating: 4.6,
    reviews: 58,
    amenities: ["banya", "billiards"],
    images: [house2, banya, billiards],
    description:
      "Деревянный дом на берегу реки с баней, бильярдом и большой зелёной лужайкой. Есть сапы и велосипеды для гостей.",
    lat: 55.4196,
    lng: 37.2584,
  },
];

export function getHouse(id: string): House | undefined {
  return HOUSES.find((h) => h.id === id);
}

export type SortKey = "popular" | "price-asc" | "price-desc";

export interface HouseFilters {
  guests?: number | undefined;
  price?: number | undefined;
  /** Maximum price for a weekend night (Friday or Saturday). */
  weekendPrice?: number | undefined;
  amenities?: AmenityKey[] | undefined;
  direction?: Direction | undefined;
  side?: Side | undefined;
  sort?: SortKey | undefined;
}

/** A house matches when it fits at least `guests` people, costs at most `price`
 * per night and at most `weekendPrice` for a weekend night, has every selected
 * amenity and lies on the selected direction. */
export function filterHouses(houses: House[], f: HouseFilters): House[] {
  const result = houses.filter((h) => {
    if (f.guests && h.guests < f.guests) return false;
    if (f.price && h.pricePerNight > f.price) return false;
    if (f.weekendPrice && weekendPriceOf(h) > f.weekendPrice) return false;
    if (f.direction && h.direction !== f.direction) return false;
    if (f.side && directionSide(h.direction) !== f.side) return false;
    if (f.amenities?.length && !f.amenities.every((a) => h.amenities.includes(a))) return false;
    return true;
  });
  const sort = f.sort ?? "popular";
  return [...result].sort((a, b) => {
    if (sort === "price-asc") return a.pricePerNight - b.pricePerNight;
    if (sort === "price-desc") return b.pricePerNight - a.pricePerNight;
    return (b.rating ?? 0) * Math.log(b.reviews + 1) - (a.rating ?? 0) * Math.log(a.reviews + 1);
  });
}

export const PRICE_MIN = 10000;
export const PRICE_MAX = 100000;

export function formatPrice(n: number): string {
  return new Intl.NumberFormat("ru-RU").format(n) + " ₽";
}

export function guestsWord(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "гость";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "гостя";
  return "гостей";
}

export const AMENITY_IMAGES: Partial<Record<AmenityKey, string>> = {
  banya,
  pool,
  billiards,
  banquet,
};
