export const egyptCities = [
  "Hurghada", "Sharm el-Sheikh", "Cairo", "Luxor", "Marsa Alam",
  "El Gouna", "Aswan", "Alexandria", "Makadi Bay", "Giza", "Dahab",
  "Soma Bay", "Port Safaga", "Fayoum", "Port Ghalib", "Siwa Oasis",
  "Ain Sokhna", "Nubian Village Aswan", "El-Alamein", "Quseer",
] as const;

export const egyptAttractions = [
  { name: "The Nile", city: "Luxor & Aswan" },
  { name: "Grand Egyptian Museum", city: "Giza" },
  { name: "Pyramids of Giza", city: "Giza" },
  { name: "Farsha Cafe", city: "Sharm el-Sheikh" },
  { name: "Mahmya Island", city: "Hurghada" },
  { name: "Orange Bay", city: "Hurghada" },
  { name: "Valley of the Kings", city: "Luxor" },
  { name: "Abu Simbel", city: "Aswan" },
  { name: "Sakkara", city: "Giza" },
  { name: "Cairo Tower", city: "Cairo" },
  { name: "White Island", city: "Sharm el-Sheikh" },
  { name: "Mount Sinai", city: "Sinai" },
  { name: "Ras Muhammad National Park", city: "Sharm el-Sheikh" },
  { name: "Hurghada Grand Aquarium", city: "Hurghada" },
  { name: "Egyptian Museum of Antiquities", city: "Cairo" },
  { name: "Khan el-Khalili", city: "Cairo" },
  { name: "Makadi Water World", city: "Makadi Bay" },
  { name: "Hurghada Marina", city: "Hurghada" },
  { name: "Senzo Mall", city: "Hurghada" },
  { name: "Temple of Karnak", city: "Luxor" },
] as const;

export const egyptRegions = [
  { name: "Cairo & Giza", cities: ["Cairo & Giza", "Cairo", "Giza"] },
  { name: "Red Sea Coast", cities: ["Hurghada", "El Gouna", "Makadi Bay", "Soma Bay", "Marsa Alam", "Port Safaga", "Port Ghalib", "Quseer"] },
  { name: "Sinai Peninsula", cities: ["Sharm el-Sheikh", "Dahab"] },
  { name: "Upper Egypt & Nile Valley", cities: ["Luxor", "Aswan", "Upper Egypt", "Nile cruises", "Nubian Village Aswan"] },
  { name: "Western Desert & Oases", cities: ["Siwa Oasis", "Fayoum"] },
  { name: "Mediterranean Coast", cities: ["Alexandria", "El-Alamein"] },
  { name: "Suez & Red Sea Gateway", cities: ["Ain Sokhna"] },
] as const;
