// Tourism catalogue: cities, sites, tours and Nile cruises.
// Destination copy is editorial discovery content. Bookable tours remain agency-owned records.
export const CITIES = ["Cairo & Giza", "Luxor", "Aswan", "Upper Egypt", "Nile cruises"] as const;
export const LANGUAGES = ["English", "French", "German", "Spanish", "Italian", "Russian", "Arabic"] as const;

export type Site = { city: string; name: string; description: string };
export type TourItem = {
  city: string;
  kind: "TOUR" | "CRUISE";
  name: string;
  description: string;
  priceUsd: number;
  duration: string;
};

export const DESTINATIONS: Site[] = [
  { city: "Cairo & Giza", name: "Pyramids of Giza & Sphinx", description: "The Great Pyramid, the Sphinx and the monumental Giza Plateau" },
  { city: "Cairo & Giza", name: "Grand Egyptian Museum", description: "A landmark museum dedicated to ancient Egyptian civilization" },
  { city: "Cairo & Giza", name: "Khan el-Khalili", description: "Historic lanes, workshops and traditional markets in Islamic Cairo" },
  { city: "Cairo & Giza", name: "Saqqara & Memphis", description: "The Step Pyramid and the archaeological remains of Egypt’s early capital" },
  { city: "Luxor", name: "Karnak Temple", description: "Vast temple precincts, monumental columns and sacred lake" },
  { city: "Luxor", name: "Valley of the Kings", description: "Rock-cut royal tombs in the Theban hills on Luxor’s West Bank" },
  { city: "Luxor", name: "Luxor Temple", description: "A monumental temple at the heart of ancient and modern Luxor" },
  { city: "Luxor", name: "Hatshepsut Temple", description: "The striking terraced mortuary temple at Deir el-Bahari" },
  { city: "Aswan", name: "Aswan & the Nile", description: "Island gardens, Nubian culture and peaceful journeys on the Nile" },
  { city: "Aswan", name: "Philae Temple", description: "The island sanctuary of Isis, reached by boat from Aswan" },
  { city: "Aswan", name: "Abu Simbel", description: "Ramesses II’s colossal rock-cut temples beside Lake Nasser" },
  { city: "Aswan", name: "Nubian Village", description: "A living cultural landscape of colourful homes and Nile-side hospitality" },
  { city: "Upper Egypt", name: "Edfu Temple", description: "A remarkably preserved temple dedicated to Horus" },
  { city: "Upper Egypt", name: "Kom Ombo Temple", description: "A riverside double temple dedicated to Sobek and Horus" },
  { city: "Upper Egypt", name: "Dendera Temple", description: "The Temple of Hathor, known for its richly decorated halls and ceiling" },
  { city: "Upper Egypt", name: "Abydos Temple", description: "The temple of Seti I and its celebrated reliefs and king list" },
];

// Demo-priced entries below remain clearly marked as seed/demo listings in the project docs.
// They are not live supplier quotes and must be replaced by agency-owned offers before launch.
export const TOURS: TourItem[] = [
  { city: "Cairo & Giza", kind: "TOUR", name: "Giza & Saqqara day tour", description: "Pyramids, Sphinx and Saqqara", priceUsd: 95, duration: "1 day" },
  { city: "Cairo & Giza", kind: "TOUR", name: "Old Cairo food walk", description: "Street food and bazaars", priceUsd: 45, duration: "½ day" },
  { city: "Luxor", kind: "TOUR", name: "West Bank full day", description: "Valley of the Kings, Hatshepsut, Colossi", priceUsd: 110, duration: "1 day" },
  { city: "Luxor", kind: "TOUR", name: "Sunrise balloon & Karnak", description: "Balloon flight, then the temples", priceUsd: 140, duration: "1 day" },
  { city: "Aswan", kind: "TOUR", name: "Abu Simbel day trip", description: "An early departure to the temples beside Lake Nasser", priceUsd: 130, duration: "1 day" },
  { city: "Aswan", kind: "TOUR", name: "Philae & Nubian village", description: "Island temple visit, boat ride and Nubian culture", priceUsd: 70, duration: "½ day" },
  { city: "Upper Egypt", kind: "TOUR", name: "Edfu & Kom Ombo", description: "Two temples between Luxor and Aswan", priceUsd: 85, duration: "1 day" },
  { city: "Upper Egypt", kind: "TOUR", name: "Dendera & Abydos day trip", description: "Two important temple sites reached by road from Luxor", priceUsd: 100, duration: "1 day" },
  { city: "Nile cruises", kind: "CRUISE", name: "Luxor to Aswan cruise", description: "Temples along the Nile, full board", priceUsd: 520, duration: "4 nights" },
  { city: "Nile cruises", kind: "CRUISE", name: "Aswan to Luxor cruise", description: "A northbound Nile journey with stops at Kom Ombo and Edfu", priceUsd: 430, duration: "3 nights" },
  { city: "Nile cruises", kind: "CRUISE", name: "Felucca sunset sail", description: "A traditional sailing boat around Aswan’s islands", priceUsd: 25, duration: "2 h" },
  { city: "Nile cruises", kind: "CRUISE", name: "Cairo dinner cruise", description: "An evening on the Nile with dinner and entertainment", priceUsd: 40, duration: "2 h" },
  { city: "Nile cruises", kind: "CRUISE", name: "Lake Nasser cruise", description: "A multi-day journey among the Nubian monuments and Abu Simbel", priceUsd: 680, duration: "4 nights" },
];

export type AswanNileExperience = {
  title: string;
  category: string;
  summary: string;
  route: string;
  duration: string;
  note: string;
  officialUrl?: string;
};

// Curated discovery ideas, not bookable products. Availability, route, timings and price must be confirmed with a licensed local operator.
export const ASWAN_NILE_EXPERIENCES: AswanNileExperience[] = [
  {
    title: "Felucca sailing around the islands",
    category: "Traditional sailing",
    summary: "A relaxed sail among Aswan’s granite outcrops and river islands, especially atmospheric in the softer light of late afternoon.",
    route: "Aswan Corniche · Elephantine Island · Kitchener’s Island",
    duration: "Commonly 1–2 hours; agree the route with the captain",
    note: "Ask whether the boat is private or shared, and agree the fare and return point before boarding.",
  },
  {
    title: "Philae Temple by motorboat",
    category: "Island temple visit",
    summary: "Cross the water to Agilkia Island and explore the sanctuary dedicated to Isis, surrounded by the Nile landscape.",
    route: "Aswan boat landing · Agilkia Island · Philae Temple",
    duration: "Boat crossing plus time at the temple",
    note: "The boat transfer and temple admission may be charged separately; confirm both before departure.",
  },
  {
    title: "Nubian Village by boat",
    category: "Culture & community",
    summary: "Travel along the river to experience Nubian architecture, local craft traditions, food and hospitality.",
    route: "Aswan · Nile riverbank · Gharb Soheil",
    duration: "Usually planned as a half-day outing",
    note: "Visit respectfully: ask before photographing residents and clarify what is included in any hosted visit.",
  },
  {
    title: "Elephantine Island & Botanical Garden",
    category: "Nature & island life",
    summary: "Combine an island-side look at ancient Aswan with a peaceful visit to the botanical garden on Kitchener’s Island.",
    route: "Elephantine Island · Kitchener’s Island",
    duration: "Flexible boat outing; confirm landing time",
    note: "Boat and landing arrangements vary; use an agreed operator and confirm the return crossing.",
  },
  {
    title: "Philae Sound & Light evening",
    category: "Evening experience",
    summary: "See the island temple after dark with an evening presentation, reached by boat across the reservoir.",
    route: "Aswan · Agilkia Island · Philae Temple",
    duration: "Evening; show schedule varies by date",
    note: "Check the official show schedule and transport arrangements before making plans.",
    officialUrl: "https://www.soundandlight.show/en/show/philae-show",
  },
  {
    title: "Aswan to Luxor Nile cruise",
    category: "Multi-day river cruise",
    summary: "Follow the river north from Aswan, with classic temple stops often including Kom Ombo and Edfu before reaching Luxor.",
    route: "Aswan · Kom Ombo · Edfu · Luxor",
    duration: "Multi-day; number of nights depends on the vessel and itinerary",
    note: "Compare the named stops, sailing direction, cabin type, meals and shore excursions in the agency’s confirmed itinerary.",
  },
  {
    title: "Dahabiya & Lake Nasser sailing",
    category: "Multi-day cruise",
    summary: "A slower, more intimate sailing option for exploring the waters and ancient sites south of Aswan.",
    route: "Aswan · Lake Nasser · Nubian monuments · Abu Simbel area",
    duration: "Multi-day; depends on the vessel and itinerary",
    note: "Compare the exact itinerary, vessel, meals, included transfers and cancellation terms before booking.",
  },
  {
    title: "Early-morning birdwatching",
    category: "Nature & wildlife",
    summary: "Enjoy the quieter river in the morning and look for birds around the islands and their reed beds.",
    route: "Elephantine Island and nearby Nile channels",
    duration: "Early morning; agree the time with the operator",
    note: "Wildlife sightings are seasonal and never guaranteed; keep a respectful distance from birds.",
  },
];
