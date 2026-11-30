export type BrochureImage = { src: string; alt: string; caption: string };
export type DestinationBrochure = {
  tagline: string;
  overview: string;
  bestTime: string;
  suggestedStay: string;
  highlights: string[];
  visitTips: string[];
  relatedSlugs: string[];
  gallery: BrochureImage[];
};

const image = (src: string, alt: string, caption: string): BrochureImage => ({ src, alt, caption });
const luxorGallery = [
  image("/images/egypt/luxor.webp", "Luxor Temple columns", "Luxor Temple · the city’s riverside landmark"),
  image("/images/egypt/sites/karnak-temple.webp", "Illustrative Karnak Temple columns", "Karnak Temple · the vast sacred precinct"),
  image("/images/egypt/sites/valley-of-the-kings.webp", "Illustrative royal tomb entrance", "Valley of the Kings · royal necropolis"),
  image("/images/egypt/sites/hatshepsut-temple.webp", "Illustrative terraced mortuary temple", "Hatshepsut Temple · Deir el-Bahari terraces"),
];
const upperEgyptGallery = [
  image("/images/egypt/sites/edfu-temple.webp", "Illustrative Edfu Temple pylon", "Edfu Temple · sanctuary of Horus"),
  image("/images/egypt/sites/kom-ombo-temple.webp", "Illustrative Kom Ombo Temple facade", "Kom Ombo Temple · the double sanctuary"),
  image("/images/egypt/sites/dendera-temple.webp", "Illustrative decorated Hathor columns", "Dendera Temple · the house of Hathor"),
];

export const DESTINATION_BROCHURES: Record<string, DestinationBrochure> = {
  "pyramids-of-giza-sphinx": {
    tagline: "The skyline that has defined Egypt for millennia",
    overview: "Explore the Giza Plateau, where the Great Pyramid, its neighbouring pyramids and the Great Sphinx form one of the world’s most recognisable archaeological landscapes. Give yourself time to appreciate the scale of the plateau, not just the main viewpoints.",
    bestTime: "October to April; start early for cooler temperatures",
    suggestedStay: "Half day to a full day",
    highlights: ["The Great Pyramid of Khufu", "The pyramids of Khafre and Menkaure", "The Great Sphinx", "Panoramic plateau viewpoints"],
    visitTips: ["Wear comfortable closed shoes and bring sun protection.", "Agree prices and inclusions before accepting any camel, horse or transport offer.", "Check current site access and ticket rules with the official monuments authority."],
    relatedSlugs: ["saqqara-memphis", "grand-egyptian-museum"],
    gallery: [image("/images/egypt/giza-hero.webp", "Illustrative view of the Giza pyramids", "Giza Plateau · the pyramids on the desert edge"), image("/images/egypt/giza.webp", "Illustrative panorama of the Giza pyramids", "The pyramid field · broad plateau perspective")],
  },
  "grand-egyptian-museum": {
    tagline: "A new perspective on ancient Egyptian civilization",
    overview: "Plan time for the monumental museum experience near the Giza Plateau. Its galleries bring together objects, royal history and stories of daily life across thousands of years. Check the official museum site for current visitor arrangements and gallery access.",
    bestTime: "Year-round; reserve a comfortable block of time indoors",
    suggestedStay: "Half day to a full day",
    highlights: ["Tutankhamun-related collections", "Monumental sculpture and galleries", "Chronological stories of ancient Egypt", "A convenient pairing with the Giza Plateau"],
    visitTips: ["Check the museum’s official ticketing and entry guidance before travelling.", "Allow extra time for security, the main galleries and breaks.", "Confirm photography rules for the galleries you plan to visit."],
    relatedSlugs: ["pyramids-of-giza-sphinx", "saqqara-memphis"],
    gallery: [image("/images/egypt/sites/grand-egyptian-museum.webp", "Illustrative exterior view of the Grand Egyptian Museum", "Grand Egyptian Museum · monumental modern facade"), image("/images/egypt/giza-hero.webp", "Illustrative view of the nearby Giza Plateau", "Giza Plateau · nearby landmark area to pair with the museum")],
  },
  "khan-el-khalili": {
    tagline: "A maze of historic lanes, makers and market life",
    overview: "Discover the atmosphere of historic Cairo through the lanes and courtyards of Khan el-Khalili. The experience is as much about wandering, observing craft traditions and enjoying a break in a traditional café as it is about shopping.",
    bestTime: "Late afternoon into the evening",
    suggestedStay: "2–3 hours",
    highlights: ["Historic market lanes", "Metalwork, textiles and craft shops", "Traditional cafés and street scenes", "Nearby Islamic Cairo architecture"],
    visitTips: ["Keep small cash available and agree prices before purchasing.", "Ask permission before photographing shopkeepers or residents.", "Wear comfortable shoes for uneven lanes and busy crowds."],
    relatedSlugs: ["grand-egyptian-museum", "pyramids-of-giza-sphinx"],
    gallery: [image("/images/egypt/sites/khan-el-khalili.webp", "Illustrative lantern-lit lane in Khan el-Khalili", "Khan el-Khalili · traditional market atmosphere"), image("/images/egypt/cairo.webp", "Historic Cairo skyline at the Citadel", "Historic Cairo · wider architectural context")],
  },
  "saqqara-memphis": {
    tagline: "The early chapters of monumental Egyptian architecture",
    overview: "Saqqara and Memphis reveal the foundations of ancient Egyptian statehood and monumental stone building. The Step Pyramid complex is the centrepiece, while the wider archaeological landscape rewards a slower visit.",
    bestTime: "October to April; visit earlier in the day",
    suggestedStay: "Half day to a full day",
    highlights: ["Step Pyramid of Djoser", "Saqqara’s wider necropolis", "The archaeological heritage of Memphis", "Early royal and funerary architecture"],
    visitTips: ["The archaeological sites are spread out; plan transport between them.", "Bring water and sun protection, especially in open areas.", "Confirm which tombs and interior spaces are open on your visit date."],
    relatedSlugs: ["pyramids-of-giza-sphinx", "grand-egyptian-museum"],
    gallery: [image("/images/egypt/sites/saqqara-memphis.webp", "Illustrative Step Pyramid of Djoser at Saqqara", "Saqqara · the Step Pyramid and ancient necropolis")],
  },
  "karnak-temple": {
    tagline: "A monumental sacred landscape on Luxor’s East Bank",
    overview: "Karnak is a vast temple complex that grew over many centuries. Its monumental columns, pylons, courtyards and sacred spaces make it one of the essential stops for understanding ancient Thebes.",
    bestTime: "October to April; early morning is more comfortable",
    suggestedStay: "2–3 hours",
    highlights: ["Great Hypostyle Hall", "Monumental pylons and obelisks", "Sacred lake and temple precincts", "Layers of royal building projects"],
    visitTips: ["Set aside enough time to walk beyond the first courtyard.", "A qualified guide can help explain the different building periods.", "Check current access restrictions and ticket details before arrival."],
    relatedSlugs: ["luxor-temple", "valley-of-the-kings", "hatshepsut-temple"],
    gallery: [luxorGallery[1], luxorGallery[0], luxorGallery[2], luxorGallery[3]],
  },
  "valley-of-the-kings": {
    tagline: "Royal tombs hidden among the Theban hills",
    overview: "On Luxor’s West Bank, the Valley of the Kings preserves the burial place of many New Kingdom pharaohs. Each tomb has its own decoration and conservation story; the tombs open to visitors can change, so check the current ticket and tomb list.",
    bestTime: "October to April; arrive early",
    suggestedStay: "2–3 hours, depending on open tombs",
    highlights: ["Painted corridors and burial chambers", "Royal funerary inscriptions", "The landscape of the Theban hills", "Nearby West Bank monuments"],
    visitTips: ["Tomb access may rotate to protect fragile decoration.", "Photography rules and any camera fees can change; check on site.", "The valley is exposed and uneven, so bring water and suitable footwear."],
    relatedSlugs: ["hatshepsut-temple", "karnak-temple", "luxor-temple"],
    gallery: [luxorGallery[2], luxorGallery[1], luxorGallery[0], luxorGallery[3]],
  },
  "luxor-temple": {
    tagline: "Ancient Thebes at the heart of modern Luxor",
    overview: "Luxor Temple stands close to the modern city and the Nile. Its monumental entrance, courts and colonnades tell a story of royal ceremony and later layers of use. The temple is especially atmospheric when illuminated after dark, subject to current opening arrangements.",
    bestTime: "Late afternoon or evening; October to April is generally more comfortable",
    suggestedStay: "1–2 hours",
    highlights: ["The monumental entrance and statues", "Colonnaded courts", "Historic connections with Karnak", "Evening illumination"],
    visitTips: ["Combine the visit with a walk along the nearby riverfront.", "Check evening access and current ticket arrangements.", "Allow time to view the inscriptions and later architectural layers."],
    relatedSlugs: ["karnak-temple", "valley-of-the-kings", "hatshepsut-temple"],
    gallery: luxorGallery,
  },
  "hatshepsut-temple": {
    tagline: "A striking terraced temple beneath the cliffs of Deir el-Bahari",
    overview: "The mortuary temple of Hatshepsut is set against the limestone cliffs of Deir el-Bahari. Its terraces, colonnades and reliefs create a distinctive architectural setting on Luxor’s West Bank.",
    bestTime: "October to April; morning visits are often more comfortable",
    suggestedStay: "1–2 hours",
    highlights: ["Three broad terraces", "Colonnaded ramps and courts", "Reliefs associated with Hatshepsut’s reign", "The dramatic cliff backdrop"],
    visitTips: ["The site has limited shade; bring sun protection.", "Pair the visit with other West Bank sites using a planned route.", "Check current access to specific areas before arrival."],
    relatedSlugs: ["valley-of-the-kings", "karnak-temple", "luxor-temple"],
    gallery: [luxorGallery[3], luxorGallery[2], luxorGallery[1], luxorGallery[0]],
  },
  "aswan-the-nile": {
    tagline: "Slow down beside the river, islands and Nubian culture",
    overview: "Aswan is a place to enjoy the Nile as well as its monuments. Boat journeys connect islands and gardens, while Nubian heritage, traditional markets and the southern river landscape give the city a character distinct from the busier northern Nile destinations.",
    bestTime: "October to April; plan outdoor activities for the cooler parts of the day",
    suggestedStay: "2–4 days, with extra time for Abu Simbel",
    highlights: ["Felucca sailing among the islands", "Philae Temple on Agilkia Island", "Elephantine Island and the botanical garden", "Nubian village visits and local culture"],
    visitTips: ["Use agreed boat fares and confirm the return point before departure.", "For island temples, check boat transfers and monument admission separately.", "Ask permission before photographing people in residential Nubian villages."],
    relatedSlugs: ["philae-temple", "nubian-village", "abu-simbel"],
    gallery: [image("/images/egypt/aswan.webp", "The Nile and riverfront at Aswan", "Aswan · Nile riverfront and island scenery"), image("/images/egypt/abu-simbel.webp", "The Great Temple of Abu Simbel", "Abu Simbel · a separate longer excursion south of Aswan")],
  },
  "philae-temple": {
    tagline: "An island sanctuary reached by boat",
    overview: "The Temple of Isis at Philae was relocated to Agilkia Island following the construction of the Aswan High Dam. The boat crossing is an integral part of the visit and gives the temple its distinctive island setting.",
    bestTime: "October to April; check the latest daytime and evening schedule",
    suggestedStay: "Allow 2–3 hours for the crossing and visit",
    highlights: ["Temple of Isis", "Island setting and Nile approach", "Reliefs and courtyards", "Optional evening sound-and-light presentation"],
    visitTips: ["Confirm boat fare, waiting arrangements and return transfer.", "For the evening show, check the official schedule before travelling.", "Carry water and protect yourself from the sun while waiting for boats."],
    relatedSlugs: ["aswan-the-nile", "nubian-village", "abu-simbel"],
    gallery: [image("/images/egypt/sites/philae-temple.webp", "Illustrative view of Philae Temple beside the Nile", "Philae Temple · island sanctuary on the water"), image("/images/egypt/aswan.webp", "The Nile at Aswan", "Aswan river landscape · the wider setting for the Philae crossing")],
  },
  "abu-simbel": {
    tagline: "Colossal temples carved into the rock beside Lake Nasser",
    overview: "The temples of Abu Simbel are among Egypt’s most imposing monuments. The Great Temple is associated with Ramesses II, while the smaller temple is dedicated to Nefertari and Hathor. They were relocated to higher ground during the international campaign to save Nubian monuments.",
    bestTime: "October to April; an early start helps manage the long journey",
    suggestedStay: "A dedicated day trip from Aswan, or a stop on a Lake Nasser itinerary",
    highlights: ["The four colossal statues at the Great Temple", "The Temple of Nefertari", "Lake Nasser setting", "The international rescue of the Nubian monuments"],
    visitTips: ["Abu Simbel is a substantial journey south of Aswan; plan transport in advance.", "Confirm road convoy, flight or cruise arrangements for your date.", "Check current site entry and photography guidance."],
    relatedSlugs: ["aswan-the-nile", "philae-temple", "nubian-village"],
    gallery: [image("/images/egypt/abu-simbel.webp", "The Great Temple of Abu Simbel", "Abu Simbel · monumental rock-cut facade"), image("/images/egypt/aswan.webp", "The Nile at Aswan", "Aswan · common starting point for the excursion")],
  },
  "nubian-village": {
    tagline: "A living cultural experience along the Nile",
    overview: "A visit to a Nubian village is an opportunity to learn about local architecture, food, crafts and daily life. Approach the experience with curiosity and respect: these are living communities, not open-air attractions.",
    bestTime: "October to April; late afternoon can be pleasant",
    suggestedStay: "Usually planned as a half-day outing",
    highlights: ["Colourful Nubian homes and architecture", "Local crafts and markets", "Traditional food and hibiscus tea", "A boat journey through the river landscape"],
    visitTips: ["Arrange the visit with a reputable local operator or host.", "Ask permission before photographing residents, homes or businesses.", "Clarify what is included in the fare, including waiting and return transfers."],
    relatedSlugs: ["aswan-the-nile", "philae-temple", "abu-simbel"],
    gallery: [image("/images/egypt/sites/nubian-village.webp", "Illustrative colourful Nubian riverside houses", "Nubian Village · colourful homes beside the Nile"), image("/images/egypt/aswan.webp", "The Nile at Aswan", "Aswan · the river route to Nubian communities")],
  },
  "edfu-temple": {
    tagline: "One of the best-preserved temples of ancient Egypt",
    overview: "Dedicated to Horus, the temple at Edfu preserves a remarkable sequence of courts, halls and inscriptions. Its scale and state of preservation make it a major stop on many journeys between Luxor and Aswan.",
    bestTime: "October to April; visit earlier in the day when possible",
    suggestedStay: "1–2 hours",
    highlights: ["Monumental entrance pylon", "Courtyards and hypostyle halls", "Sanctuary of Horus", "Detailed ritual and mythological inscriptions"],
    visitTips: ["Edfu is commonly combined with Kom Ombo on a longer transfer day.", "Leave time for the approach to the temple and its large outer walls.", "Confirm site access and transport timing in advance."],
    relatedSlugs: ["kom-ombo-temple", "dendera-temple", "abydos-temple"],
    gallery: upperEgyptGallery,
  },
  "kom-ombo-temple": {
    tagline: "A rare double sanctuary overlooking the Nile",
    overview: "Kom Ombo is unusual because the temple is arranged around two parallel sanctuaries, associated with Sobek and Horus. Its setting above the Nile makes it a memorable stop on the river route north or south.",
    bestTime: "October to April; check cruise stop times if arriving by boat",
    suggestedStay: "1–1.5 hours",
    highlights: ["The twin temple layout", "Sanctuaries of Sobek and Horus", "Carved reliefs and ritual scenes", "Nile-side setting"],
    visitTips: ["Cruise passengers should confirm how much shore time is included.", "The site is partly exposed, so take water and sun protection.", "Check current entry guidance and any museum access separately."],
    relatedSlugs: ["edfu-temple", "aswan-the-nile", "philae-temple"],
    gallery: [upperEgyptGallery[1], upperEgyptGallery[0], upperEgyptGallery[2]],
  },
  "dendera-temple": {
    tagline: "The richly decorated sanctuary of Hathor",
    overview: "The Dendera temple complex is dedicated chiefly to Hathor and is celebrated for its decorated halls, astronomical ceiling and substantial surviving architecture. Its setting north of Luxor makes it a popular dedicated excursion.",
    bestTime: "October to April; allow time for the drive from Luxor",
    suggestedStay: "2–3 hours, plus road travel",
    highlights: ["Hypostyle hall and Hathor-headed columns", "Astronomical ceiling decoration", "Reliefs and temple chambers", "The wider Dendera complex"],
    visitTips: ["Plan road transport and return timing before setting out.", "Some interior spaces may have separate access rules.", "Check current ticketing and conservation restrictions."],
    relatedSlugs: ["abydos-temple", "edfu-temple", "kom-ombo-temple"],
    gallery: [upperEgyptGallery[2], upperEgyptGallery[0], upperEgyptGallery[1]],
  },
  "abydos-temple": {
    tagline: "The temple of Seti I and a celebrated royal record",
    overview: "Abydos was one of ancient Egypt’s important religious centres. The temple of Seti I is known for its finely carved reliefs and the king list, making it a rewarding destination for visitors interested in royal history and temple art.",
    bestTime: "October to April; plan the road journey in advance",
    suggestedStay: "2–3 hours, plus road travel",
    highlights: ["Temple of Seti I", "The Abydos King List", "Detailed reliefs and painted decoration", "The long religious history of Abydos"],
    visitTips: ["Abydos is a separate archaeological destination from Dendera; plan transport accordingly.", "Ask in advance which parts of the site are accessible.", "Bring water and allow sufficient time for the road journey."],
    relatedSlugs: ["dendera-temple", "edfu-temple", "kom-ombo-temple"],
    gallery: [image("/images/egypt/sites/abydos-temple.webp", "Illustrative ancient temple court inspired by Abydos", "Abydos · temple architecture and carved reliefs")],
  },
};

export function getDestinationBrochure(slug: string, description: string): DestinationBrochure {
  return DESTINATION_BROCHURES[slug] ?? {
    tagline: "A place to discover, one story at a time",
    overview: description,
    bestTime: "October to April is generally more comfortable for outdoor visits",
    suggestedStay: "Confirm a visit length with a local guide",
    highlights: [description],
    visitTips: ["Check current opening arrangements and ticket details before travelling.", "Use trusted local transport and agree service details in advance.", "Bring water, comfortable footwear and sun protection."],
    relatedSlugs: [],
    gallery: [],
  };
}
