// Tourism catalogue: cities, sites, tours and Nile cruises.
// Destination copy is editorial discovery content. Bookable tours remain agency-owned records.
export const CITIES = ["Cairo & Giza", "Luxor", "Aswan", "Upper Egypt", "Alexandria", "Red Sea", "Fayoum", "Western Desert", "Sinai", "Nile cruises"] as const;
export const LANGUAGES = ["English", "Arabic", "French", "German", "Spanish", "Italian", "Russian", "Japanese", "Chinese"] as const;

export type Site = {
  city: string; region: string; name: string; description: string;
  nameAr: string; descriptionAr: string; isFeatured?: boolean; sortOrder: number;
};
export type TourItem = {
  city: string; kind: "TOUR" | "CRUISE"; name: string; description: string;
  priceUsd: number; duration: string; pricingModel?: "PER_PERSON" | "PER_GROUP"; category?: string; nameAr?: string; descriptionAr?: string;
};

export const DESTINATIONS: Site[] = [
  { city: "Cairo & Giza", region: "Greater Cairo", name: "Pyramids of Giza & Sphinx", nameAr: "أهرامات الجيزة وأبو الهول", description: "Explore the Great Pyramid, the Sphinx and the monumental Giza Plateau with a private local guide.", descriptionAr: "اكتشف الهرم الأكبر وأبو الهول وهضبة الجيزة الأثرية مع مرشد محلي في تجربة خاصة.", isFeatured: true, sortOrder: 1 },
  { city: "Cairo & Giza", region: "Greater Cairo", name: "Grand Egyptian Museum", nameAr: "المتحف المصري الكبير", description: "Discover ancient Egyptian collections and monumental galleries near the Giza Plateau.", descriptionAr: "اكتشف مجموعات الحضارة المصرية القديمة وقاعات العرض الضخمة بالقرب من هضبة الجيزة.", isFeatured: true, sortOrder: 2 },
  { city: "Cairo & Giza", region: "Greater Cairo", name: "Khan el-Khalili", nameAr: "خان الخليلي", description: "Explore historic lanes, traditional workshops, cafés and market life in Islamic Cairo.", descriptionAr: "تجول في الأزقة التاريخية والورش التقليدية والمقاهي وأجواء الأسواق في القاهرة الإسلامية.", sortOrder: 3 },
  { city: "Cairo & Giza", region: "Greater Cairo", name: "Saqqara & Memphis", nameAr: "سقارة ومنف", description: "Trace the early story of pyramid building at Saqqara and the ancient capital of Memphis.", descriptionAr: "تعرّف على بدايات بناء الأهرامات في سقارة واستكشف آثار مدينة منف عاصمة مصر القديمة.", isFeatured: true, sortOrder: 4 },
  { city: "Cairo & Giza", region: "Greater Cairo", name: "Old Cairo & Citadel", nameAr: "القاهرة القديمة والقلعة", description: "Discover historic mosques, churches, the Citadel and the layered heritage of Cairo.", descriptionAr: "اكتشف المساجد والكنائس التاريخية وقلعة صلاح الدين وطبقات التراث المتنوعة في القاهرة.", sortOrder: 5 },
  { city: "Luxor", region: "Upper Egypt", name: "Karnak Temple", nameAr: "معبد الكرنك", description: "Walk through vast temple precincts, monumental columns and the sacred landscape of ancient Thebes.", descriptionAr: "تجول بين صروح معبد الكرنك وأعمدته الضخمة ومعالم طيبة القديمة.", isFeatured: true, sortOrder: 10 },
  { city: "Luxor", region: "Upper Egypt", name: "Valley of the Kings", nameAr: "وادي الملوك", description: "Explore royal tombs carved into the Theban hills on Luxor’s West Bank.", descriptionAr: "استكشف المقابر الملكية المنحوتة في تلال طيبة بالبر الغربي للأقصر.", isFeatured: true, sortOrder: 11 },
  { city: "Luxor", region: "Upper Egypt", name: "Luxor Temple", nameAr: "معبد الأقصر", description: "Discover a monumental riverside temple at the heart of ancient and modern Luxor.", descriptionAr: "اكتشف المعبد الأثري الضخم على ضفاف النيل في قلب الأقصر القديمة والحديثة.", sortOrder: 12 },
  { city: "Luxor", region: "Upper Egypt", name: "Hatshepsut Temple", nameAr: "معبد حتشبسوت", description: "Visit the striking terraced mortuary temple at Deir el-Bahari beneath the cliffs.", descriptionAr: "زر المعبد الجنائزي المدرج المميز للدير البحري أسفل الجبال الصخرية.", sortOrder: 13 },
  { city: "Aswan", region: "Nubia & Southern Nile", name: "Aswan & the Nile", nameAr: "أسوان والنيل", description: "Experience island gardens, Nubian culture and private journeys across the southern Nile.", descriptionAr: "استمتع بجزر النيل والحدائق والثقافة النوبية والرحلات الخاصة في جنوب مصر.", isFeatured: true, sortOrder: 20 },
  { city: "Aswan", region: "Nubia & Southern Nile", name: "Philae Temple", nameAr: "معبد فيلة", description: "Reach the island sanctuary of Isis by boat and explore its beautiful temple complex.", descriptionAr: "اعبر بالقارب إلى جزيرة معبد إيزيس واستكشف مجمع فيلة الأثري.", isFeatured: true, sortOrder: 21 },
  { city: "Aswan", region: "Nubia & Southern Nile", name: "Abu Simbel", nameAr: "أبو سمبل", description: "Discover the colossal rock-cut temples of Ramesses II beside Lake Nasser.", descriptionAr: "اكتشف معبدي رمسيس الثاني المنحوتين في الصخر على ضفاف بحيرة ناصر.", sortOrder: 22 },
  { city: "Aswan", region: "Nubia & Southern Nile", name: "Nubian Village", nameAr: "القرية النوبية", description: "Meet the living culture, colourful architecture, crafts and hospitality of Nubian communities.", descriptionAr: "تعرّف على الثقافة النوبية الحية والبيوت الملونة والحرف والضيافة المحلية.", sortOrder: 23 },
  { city: "Upper Egypt", region: "Nile Valley", name: "Edfu Temple", nameAr: "معبد إدفو", description: "Visit one of Egypt’s best-preserved ancient temples, dedicated to Horus.", descriptionAr: "زر أحد أفضل المعابد المصرية القديمة حفظاً والمكرس للمعبود حورس.", sortOrder: 30 },
  { city: "Upper Egypt", region: "Nile Valley", name: "Kom Ombo Temple", nameAr: "معبد كوم أمبو", description: "Explore the distinctive riverside double temple dedicated to Sobek and Horus.", descriptionAr: "استكشف المعبد المزدوج المميز على النيل والمكرس لسوبك وحورس.", sortOrder: 31 },
  { city: "Upper Egypt", region: "Nile Valley", name: "Dendera Temple", nameAr: "معبد دندرة", description: "Discover the Temple of Hathor and its richly decorated halls and astronomical ceiling.", descriptionAr: "اكتشف معبد حتحور وقاعاته المزخرفة وسقفه ذي الزخارف الفلكية.", sortOrder: 32 },
  { city: "Upper Egypt", region: "Nile Valley", name: "Abydos Temple", nameAr: "معبد أبيدوس", description: "Explore the temple of Seti I, celebrated for its carved reliefs and royal king list.", descriptionAr: "استكشف معبد سيتي الأول المشهور بنقوشه وقائمة ملوك مصر القديمة.", sortOrder: 33 },
  { city: "Alexandria", region: "Mediterranean Coast", name: "Qaitbay Citadel", nameAr: "قلعة قايتباي", description: "Explore the historic seaside fortress overlooking Alexandria’s Eastern Harbour.", descriptionAr: "استكشف القلعة التاريخية المطلة على الميناء الشرقي بالإسكندرية.", isFeatured: true, sortOrder: 40 },
  { city: "Alexandria", region: "Mediterranean Coast", name: "Bibliotheca Alexandrina", nameAr: "مكتبة الإسكندرية", description: "Discover the modern cultural landmark inspired by the legacy of the ancient Library of Alexandria.", descriptionAr: "اكتشف الصرح الثقافي الحديث المستلهم من إرث مكتبة الإسكندرية القديمة.", sortOrder: 41 },
  { city: "Alexandria", region: "Mediterranean Coast", name: "Catacombs of Kom el-Shoqafa", nameAr: "مقابر كوم الشقافة", description: "Explore an extraordinary underground necropolis blending Egyptian, Greek and Roman influences.", descriptionAr: "استكشف جبانة أثرية تحت الأرض تجمع بين التأثيرات المصرية واليونانية والرومانية.", sortOrder: 42 },
  { city: "Red Sea", region: "Red Sea", name: "Hurghada & Giftun Islands", nameAr: "الغردقة وجزر الجفتون", description: "Plan private sea experiences, island visits and time along the Red Sea coast.", descriptionAr: "خطط لتجارب بحرية خاصة وزيارات الجزر والاستمتاع بساحل البحر الأحمر.", isFeatured: true, sortOrder: 50 },
  { city: "Red Sea", region: "Red Sea", name: "El Gouna", nameAr: "الجونة", description: "Discover lagoons, marinas and relaxed private experiences in this Red Sea resort town.", descriptionAr: "اكتشف البحيرات والمراسي والتجارب الخاصة الهادئة في مدينة الجونة الساحلية.", sortOrder: 51 },
  { city: "Red Sea", region: "Red Sea", name: "Marsa Alam", nameAr: "مرسى علم", description: "Explore the southern Red Sea’s reefs, desert scenery and nature experiences with local specialists.", descriptionAr: "استكشف الشعاب المرجانية والمناظر الصحراوية وتجارب الطبيعة في جنوب البحر الأحمر.", sortOrder: 52 },
  { city: "Fayoum", region: "Fayoum Oasis", name: "Wadi El Rayan", nameAr: "وادي الريان", description: "Discover desert lakes, waterfalls and wide open landscapes in the Fayoum region.", descriptionAr: "اكتشف البحيرات الصحراوية والشلالات والمناظر المفتوحة في منطقة الفيوم.", isFeatured: true, sortOrder: 60 },
  { city: "Fayoum", region: "Fayoum Oasis", name: "Tunis Village & Qarun Lake", nameAr: "قرية تونس وبحيرة قارون", description: "Experience pottery workshops, village life and the landscapes around Lake Qarun.", descriptionAr: "استمتع بورش الفخار والحياة الريفية والمناظر الطبيعية حول بحيرة قارون.", sortOrder: 61 },
  { city: "Western Desert", region: "Western Desert", name: "Siwa Oasis", nameAr: "واحة سيوة", description: "Explore Siwa’s oasis culture, salt lakes, historic sites and desert landscapes.", descriptionAr: "اكتشف ثقافة واحة سيوة وبحيرات الملح والمواقع التاريخية والمناظر الصحراوية.", isFeatured: true, sortOrder: 70 },
  { city: "Western Desert", region: "Western Desert", name: "White Desert", nameAr: "الصحراء البيضاء", description: "Plan a private desert journey among the sculpted chalk formations and wide night skies.", descriptionAr: "خطط لرحلة صحراوية خاصة بين التكوينات الجيرية البيضاء والسماء المفتوحة ليلاً.", sortOrder: 71 },
  { city: "Sinai", region: "South Sinai", name: "Sharm El Sheikh", nameAr: "شرم الشيخ", description: "Discover Red Sea reefs, coastal landscapes and private nature and sea experiences.", descriptionAr: "اكتشف شعاب البحر الأحمر والمناظر الساحلية والتجارب البحرية والطبيعية الخاصة.", isFeatured: true, sortOrder: 80 },
  { city: "Sinai", region: "South Sinai", name: "Saint Catherine & Mount Sinai", nameAr: "سانت كاترين وجبل موسى", description: "Explore the mountain landscape and heritage around Saint Catherine with a qualified local guide.", descriptionAr: "استكشف الطبيعة الجبلية والتراث المحيط بسانت كاترين مع مرشد محلي مؤهل.", sortOrder: 81 },
];

// Demo-priced entries below remain clearly marked as seed/demo listings in the project docs.
// They are not live supplier quotes and must be replaced by agency-owned offers before launch.
export const TOURS: TourItem[] = [
  { city: "Cairo & Giza", kind: "TOUR", name: "Private Giza & Saqqara Day Tour", nameAr: "جولة خاصة بالجيزة وسقارة ليوم كامل", descriptionAr: "استكشف الأهرامات وأبو الهول وسقارة مع مرشد محلي مخصص لمجموعتك.", description: "Explore the Pyramids, Sphinx and Saqqara with a dedicated local guide.", priceUsd: 95, duration: "1 day", pricingModel: "PER_GROUP", category: "Art, Culture & History" },
  { city: "Cairo & Giza", kind: "TOUR", name: "Private Old Cairo Food Walk", nameAr: "جولة طعام خاصة في القاهرة القديمة", descriptionAr: "اكتشف المأكولات الشعبية والأزقة التاريخية والأسواق مع مرشد خاص.", description: "Discover traditional street food, historic lanes and local bazaars with your own guide.", priceUsd: 45, duration: "½ day", pricingModel: "PER_PERSON", category: "Food & Drink" },
  { city: "Luxor", kind: "TOUR", name: "Private Luxor West Bank Full Day", nameAr: "جولة خاصة بالبر الغربي للأقصر", descriptionAr: "زر وادي الملوك ومعبد حتشبسوت وتمثالي ممنون في رحلة خاصة.", description: "Visit the Valley of the Kings, Hatshepsut Temple and the Colossi of Memnon.", priceUsd: 110, duration: "1 day", pricingModel: "PER_GROUP", category: "Art, Culture & History" },
  { city: "Luxor", kind: "TOUR", name: "Private Sunrise Balloon & Karnak Experience", nameAr: "تجربة منطاد الشروق والكرنك الخاصة", descriptionAr: "برنامج خاص يجمع بين تجربة منطاد وقت الشروق وزيارة معبد الكرنك مع مرشد.", description: "A private itinerary pairing a sunrise balloon experience with a guided temple visit.", priceUsd: 140, duration: "1 day", pricingModel: "PER_PERSON", category: "Nature & Outdoor" },
  { city: "Aswan", kind: "TOUR", name: "Private Abu Simbel Day Trip", nameAr: "رحلة أبو سمبل الخاصة ليوم كامل", descriptionAr: "انطلق مبكراً لاستكشاف معابد أبو سمبل بجوار بحيرة ناصر مع مرشد مخصص.", description: "Travel early to explore the temples beside Lake Nasser with a dedicated guide.", priceUsd: 130, duration: "1 day", pricingModel: "PER_GROUP", category: "Day Trip" },
  { city: "Aswan", kind: "TOUR", name: "Private Philae & Nubian Village Experience", nameAr: "تجربة فيلة والقرية النوبية الخاصة", descriptionAr: "اجمع بين زيارة معبد الجزيرة ورحلة بالقارب والتعرف على الثقافة النوبية.", description: "Combine an island temple visit, a private boat arrangement and Nubian culture.", priceUsd: 70, duration: "½ day", pricingModel: "PER_PERSON", category: "Culture & Heritage" },
  { city: "Upper Egypt", kind: "TOUR", name: "Private Edfu & Kom Ombo Day Tour", nameAr: "جولة إدفو وكوم أمبو الخاصة", descriptionAr: "اكتشف معبدين مميزين بين الأقصر وأسوان مع انتقالات وإرشاد خاص.", description: "Discover two remarkable temples between Luxor and Aswan with private transport and guiding.", priceUsd: 85, duration: "1 day", pricingModel: "PER_GROUP", category: "Art, Culture & History" },
  { city: "Upper Egypt", kind: "TOUR", name: "Private Dendera & Abydos Day Trip", nameAr: "رحلة دندرة وأبيدوس الخاصة", descriptionAr: "استكشف موقعين أثريين مهمين في رحلة برية خاصة من الأقصر.", description: "Explore two important temple sites on a privately arranged road journey from Luxor.", priceUsd: 100, duration: "1 day", pricingModel: "PER_GROUP", category: "Day Trip" },
  { city: "Nile cruises", kind: "CRUISE", name: "Private Nile Cruise: Luxor to Aswan", nameAr: "رحلة نيلية خاصة من الأقصر إلى أسوان", descriptionAr: "برنامج إبحار خاص لعدة أيام على النيل مع محطات أثرية وترتيبات إقامة متفق عليها.", description: "A private multi-day Nile sailing itinerary with agreed temple stops and onboard arrangements.", priceUsd: 520, duration: "4 nights", pricingModel: "PER_GROUP", category: "Nile & Sailing" },
  { city: "Nile cruises", kind: "CRUISE", name: "Private Nile Cruise: Aswan to Luxor", nameAr: "رحلة نيلية خاصة من أسوان إلى الأقصر", descriptionAr: "رحلة نيلية خاصة شمالاً مع محطات مخططة في كوم أمبو وإدفو.", description: "A private northbound Nile journey with planned stops at Kom Ombo and Edfu.", priceUsd: 430, duration: "3 nights", pricingModel: "PER_GROUP", category: "Nile & Sailing" },
  { city: "Aswan", kind: "CRUISE", name: "Private Felucca Sunset Sail", nameAr: "إبحار خاص بالفلوكة وقت الغروب", descriptionAr: "تجربة إبحار تقليدية خاصة حول جزر أسوان.", description: "A traditional private sailing experience around Aswan’s islands.", priceUsd: 25, duration: "2 h", pricingModel: "PER_PERSON", category: "Nile & Sailing" },
  { city: "Cairo & Giza", kind: "CRUISE", name: "Private Cairo Dinner Cruise", nameAr: "عشاء خاص على النيل بالقاهرة", descriptionAr: "أمسية على النيل مصممة لمجموعتك الخاصة.", description: "An evening Nile experience arranged for your private party.", priceUsd: 40, duration: "2 h", pricingModel: "PER_PERSON", category: "Food & Drink" },
  { city: "Nile cruises", kind: "CRUISE", name: "Private Lake Nasser Cruise", nameAr: "رحلة ناصر النيلية الخاصة", descriptionAr: "رحلة إبحار خاصة لعدة أيام بين آثار النوبة ومنطقة أبو سمبل.", description: "A private multi-day sailing journey among Nubian monuments and the Abu Simbel area.", priceUsd: 680, duration: "4 nights", pricingModel: "PER_GROUP", category: "Nile & Sailing" },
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
    note: "Egypt Tour lists private boat experiences only. Confirm the vessel, route, fare and return point with the provider before boarding.",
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
    note: "Compare the named stops, sailing direction, cabin type, meals and shore excursions in the provider’s confirmed private itinerary.",
  },
  {
    title: "Dahabiya & Lake Nasser sailing",
    category: "Multi-day cruise",
    summary: "A slower, more intimate sailing option for exploring the waters and ancient sites south of Aswan.",
    route: "Aswan · Lake Nasser · Nubian monuments · Abu Simbel area",
    duration: "Multi-day; depends on the vessel and itinerary",
    note: "Confirm that the vessel and sailing are reserved privately for your party, then compare the exact itinerary, meals, transfers and cancellation terms.",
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
