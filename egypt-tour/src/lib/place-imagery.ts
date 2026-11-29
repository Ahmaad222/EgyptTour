export type PlaceLike = { city?: string | null; name?: string | null; slug?: string | null };
export type PlaceImage = { src: string; alt: string; credit?: string };

const generatedCredit = "Egypt Tour AI-generated editorial illustration (not a documentary photograph)";

const placeImages: Record<string, PlaceImage> = {
  "pyramids-of-giza-sphinx": { src: "/images/egypt/giza-hero.webp", alt: "Illustrative panoramic view of the Giza pyramids", credit: "Egypt Tour generated illustration" },
  "aswan-the-nile": { src: "/images/egypt/aswan.webp", alt: "The Nile and riverfront at Aswan", credit: "سها القاضي · CC0 1.0" },
  "luxor-temple": { src: "/images/egypt/luxor.webp", alt: "Luxor Temple columns beside the Nile", credit: "Mohamedzaka22 · CC BY-SA 3.0" },
  "abu-simbel": { src: "/images/egypt/abu-simbel.webp", alt: "The Great Temple of Abu Simbel", credit: "Benjamin Inbar · CC BY-SA 4.0" },
  "grand-egyptian-museum": { src: "/images/egypt/sites/grand-egyptian-museum.webp", alt: "Illustrative exterior view of the Grand Egyptian Museum", credit: generatedCredit },
  "khan-el-khalili": { src: "/images/egypt/sites/khan-el-khalili.webp", alt: "Illustrative lantern-lit lane in Cairo's Khan el-Khalili bazaar", credit: generatedCredit },
  "saqqara-memphis": { src: "/images/egypt/sites/saqqara-memphis.webp", alt: "Illustrative view of the Step Pyramid at Saqqara", credit: generatedCredit },
  "karnak-temple": { src: "/images/egypt/sites/karnak-temple.webp", alt: "Illustrative view of the monumental columns at Karnak Temple", credit: generatedCredit },
  "valley-of-the-kings": { src: "/images/egypt/sites/valley-of-the-kings.webp", alt: "Illustrative view of a royal tomb entrance in the Valley of the Kings", credit: generatedCredit },
  "hatshepsut-temple": { src: "/images/egypt/sites/hatshepsut-temple.webp", alt: "Illustrative view of the terraced Temple of Hatshepsut", credit: generatedCredit },
  "philae-temple": { src: "/images/egypt/sites/philae-temple.webp", alt: "Illustrative view of Philae Temple beside the Nile", credit: generatedCredit },
  "nubian-village": { src: "/images/egypt/sites/nubian-village.webp", alt: "Illustrative view of colourful Nubian riverside houses", credit: generatedCredit },
  "edfu-temple": { src: "/images/egypt/sites/edfu-temple.webp", alt: "Illustrative view of the pylon and falcon imagery at Edfu Temple", credit: generatedCredit },
  "kom-ombo-temple": { src: "/images/egypt/sites/kom-ombo-temple.webp", alt: "Illustrative view of the symmetrical entrance at Kom Ombo Temple", credit: generatedCredit },
  "dendera-temple": { src: "/images/egypt/sites/dendera-temple.webp", alt: "Illustrative view of the decorated Hathor columns inside Dendera Temple", credit: generatedCredit },
  "abydos-temple": { src: "/images/egypt/sites/abydos-temple.webp", alt: "Illustrative view of an ancient temple court inspired by Abydos", credit: generatedCredit },
  "old-cairo-citadel": { src: "/images/egypt/places/old-cairo-citadel.svg", alt: "Original editorial illustration of the Citadel and historic Cairo skyline", credit: "Egypt Tour original editorial illustration" },
  "qaitbay-citadel": { src: "/images/egypt/places/qaitbay-citadel.svg", alt: "Original editorial illustration of Qaitbay Citadel beside Alexandria harbour", credit: "Egypt Tour original editorial illustration" },
  "bibliotheca-alexandrina": { src: "/images/egypt/places/bibliotheca-alexandrina.svg", alt: "Original editorial illustration of the circular Bibliotheca Alexandrina facade", credit: "Egypt Tour original editorial illustration" },
  "catacombs-of-kom-el-shoqafa": { src: "/images/egypt/places/catacombs-kom-el-shoqafa.svg", alt: "Original editorial illustration of the underground arches and chambers at Kom el-Shoqafa", credit: "Egypt Tour original editorial illustration" },
  "hurghada-giftun-islands": { src: "/images/egypt/places/hurghada-giftun.svg", alt: "Original editorial illustration of Giftun Island, Red Sea water and sailing", credit: "Egypt Tour original editorial illustration" },
  "el-gouna": { src: "/images/egypt/places/el-gouna.svg", alt: "Original editorial illustration of El Gouna lagoons, marina and waterfront villas", credit: "Egypt Tour original editorial illustration" },
  "marsa-alam": { src: "/images/egypt/places/marsa-alam.svg", alt: "Original editorial illustration of a sea turtle and coral reef at Marsa Alam", credit: "Egypt Tour original editorial illustration" },
  "wadi-el-rayan": { src: "/images/egypt/places/wadi-el-rayan.svg", alt: "Original editorial illustration of Wadi El Rayan waterfalls and desert lakes", credit: "Egypt Tour original editorial illustration" },
  "tunis-village-qarun-lake": { src: "/images/egypt/places/tunis-village-qarun.svg", alt: "Original editorial illustration of pottery workshops and Lake Qarun near Tunis Village", credit: "Egypt Tour original editorial illustration" },
  "siwa-oasis": { src: "/images/egypt/places/siwa-oasis.svg", alt: "Original editorial illustration of Siwa Oasis, salt lake and palm groves", credit: "Egypt Tour original editorial illustration" },
  "white-desert": { src: "/images/egypt/places/white-desert.svg", alt: "Original editorial illustration of the White Desert's sculpted chalk formations", credit: "Egypt Tour original editorial illustration" },
  "sharm-el-sheikh": { src: "/images/egypt/places/sharm-el-sheikh.svg", alt: "Original editorial illustration of the Red Sea coast and Sinai mountains near Sharm El Sheikh", credit: "Egypt Tour original editorial illustration" },
  "saint-catherine-mount-sinai": { src: "/images/egypt/places/saint-catherine-mount-sinai.svg", alt: "Original editorial illustration of Mount Sinai and Saint Catherine's monastery landscape", credit: "Egypt Tour original editorial illustration" },
};

const slugAliases: Record<string, string> = {
  "pyramids of giza sphinx": "pyramids-of-giza-sphinx",
  "pyramids of giza": "pyramids-of-giza-sphinx",
  "giza pyramids": "pyramids-of-giza-sphinx",
  "great pyramid sphinx": "pyramids-of-giza-sphinx",
  "grand egyptian museum": "grand-egyptian-museum",
  "gem": "grand-egyptian-museum",
  "khan el khalili": "khan-el-khalili",
  "khan el-khalili": "khan-el-khalili",
  "saqqara memphis": "saqqara-memphis",
  "saqqara": "saqqara-memphis",
  "memphis": "saqqara-memphis",
  "luxor temple": "luxor-temple",
  "karnak temple": "karnak-temple",
  "valley of the kings": "valley-of-the-kings",
  "hatshepsut temple": "hatshepsut-temple",
  "edfu temple": "edfu-temple",
  "kom ombo temple": "kom-ombo-temple",
  "dendera temple": "dendera-temple",
  "abydos temple": "abydos-temple",
  "seti i temple": "abydos-temple",
  "philae temple": "philae-temple",
  "temple of philae": "philae-temple",
  "nubian village": "nubian-village",
  "ghar b soheil": "nubian-village",
  "abu simbel": "abu-simbel",
  "aswan the nile": "aswan-the-nile",
  "aswan and the nile": "aswan-the-nile",
};

const normalize = (value: string) => value.toLocaleLowerCase().normalize("NFKD").replace(/[’']/g, " ").replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const cleanName = (value: string) => value.toLocaleLowerCase().replace(/[’']/g, " ").replace(/&/g, " ").replace(/\s+/g, " ").trim();

function cityImage(city: string): PlaceImage | null {
  const value = city.toLocaleLowerCase();
  if (value.includes("cairo") && !value.includes("giza")) return { src: "/images/egypt/cairo.webp", alt: "Cairo Citadel and historic Cairo skyline", credit: "Weloow · CC BY-SA 4.0" };
  if (value.includes("giza")) return { src: "/images/egypt/giza.webp", alt: "Illustrative panoramic view of the Giza pyramids", credit: "Egypt Tour generated illustration" };
  if (value.includes("aswan")) return placeImages["aswan-the-nile"];
  if (value.includes("luxor")) return placeImages["luxor-temple"];
  if (value.includes("upper egypt")) return placeImages["edfu-temple"];
  if (value.includes("nile cruise")) return placeImages["aswan-the-nile"];
  return null;
}

/** Exact destination matching only. It never substitutes an unrelated city image for an unknown landmark. */
export function getPlaceImage(place: PlaceLike = {}): PlaceImage | null {
  if (place.slug && placeImages[place.slug]) return placeImages[place.slug];

  const name = cleanName(place.name ?? "");
  const alias = slugAliases[name];
  if (alias && placeImages[alias]) return placeImages[alias];

  const normalizedName = normalize(place.name ?? "");
  if (normalizedName && placeImages[normalizedName]) return placeImages[normalizedName];

  // A regional image is used only when the caller asks for the city/region itself.
  const city = (place.city ?? "").toLocaleLowerCase().trim();
  if (!place.name || place.name.toLocaleLowerCase().trim() === city) return cityImage(city);

  return null;
}

/**
 * Tours are experiences rather than fixed landmarks. Match explicit itinerary
 * clues first, then use a relevant region image for the route/city as context.
 */
export function getTourImage(place: PlaceLike = {}): PlaceImage | null {
  const exact = getPlaceImage(place);
  if (exact) return exact;

  const name = cleanName(place.name ?? "");
  const rules: Array<[RegExp, string]> = [
    [/\b(aswan to luxor|luxor to aswan)\b/, "aswan-the-nile"],
    [/\b(khan|bazaar|market|food walk|old cairo)\b/, "khan-el-khalili"],
    [/\b(grand egyptian museum|museum|gem)\b/, "grand-egyptian-museum"],
    [/\b(giza|pyramid|sphinx)\b/, "pyramids-of-giza-sphinx"],
    [/\b(saqqara|memphis)\b/, "saqqara-memphis"],
    [/\b(philae)\b/, "philae-temple"],
    [/\b(nubian)\b/, "nubian-village"],
    [/\b(abu simbel)\b/, "abu-simbel"],
    [/\b(valley|west bank|kings)\b/, "valley-of-the-kings"],
    [/\b(hatshepsut)\b/, "hatshepsut-temple"],
    [/\b(karnak)\b/, "karnak-temple"],
    [/\b(luxor)\b/, "luxor-temple"],
    [/\b(kom ombo)\b/, "kom-ombo-temple"],
    [/\b(edfu|horus)\b/, "edfu-temple"],
    [/\b(dendera|hathor)\b/, "dendera-temple"],
    [/\b(abydos|seti)\b/, "abydos-temple"],
    [/\b(lake nasser)\b/, "abu-simbel"],
  ];
  for (const [pattern, key] of rules) if (pattern.test(name)) return placeImages[key];
  if (/\bcairo\b/.test(name)) return cityImage("Cairo");
  if (/\b(felucca|sail|cruise|nile|river)\b/.test(name)) return placeImages["aswan-the-nile"];

  return cityImage(place.city ?? "");
}
