import { describe, expect, it } from "vitest";
import { DESTINATIONS, TOURS } from "@/data/destinations";
import { getDestinationBrochure } from "@/data/destination-brochures";
import { getPlaceImage, getTourImage } from "@/lib/place-imagery";

const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

describe("destination image matching", () => {
  it("provides a dedicated local image for every seeded destination", () => {
    const matched = DESTINATIONS.map((destination) => ({
      name: destination.name,
      image: getPlaceImage({ city: destination.city, name: destination.name, slug: slugify(destination.name) }),
    }));
    expect(matched.filter((item) => !item.image).map((item) => item.name)).toEqual([]);
    expect(new Set(matched.map((item) => item.image?.src)).size).toBe(DESTINATIONS.length);
  });

  it("keeps the six previously repeated Luxor / Upper Egypt sites on separate images", () => {
    const slugs = ["valley-of-the-kings", "karnak-temple", "hatshepsut-temple", "edfu-temple", "kom-ombo-temple", "dendera-temple"];
    const sources = slugs.map((slug) => getPlaceImage({ slug })?.src);
    expect(new Set(sources).size).toBe(slugs.length);
    expect(sources.every((source) => source && !source.endsWith("/luxor.webp"))).toBe(true);
  });

  it("provides itinerary-appropriate images for all seeded tours", () => {
    const missing = TOURS.filter((tour) => !getTourImage({ city: tour.city, name: tour.name })).map((tour) => tour.name);
    expect(missing).toEqual([]);
  });

  it("gives every seeded destination a non-empty brochure gallery", () => {
    const missing = DESTINATIONS.filter((destination) => getDestinationBrochure(slugify(destination.name), destination.description).gallery.length === 0).map((destination) => destination.name);
    expect(missing).toEqual([]);
  });

  it("does not assign unrelated city photography to an unknown destination landmark", () => {
    expect(getPlaceImage({ city: "Luxor", name: "Unknown West Bank Site" })).toBeNull();
    expect(getPlaceImage({ city: "Aswan", name: "Unknown Island" })).toBeNull();
  });

  it("keeps the dedicated city-level Aswan photograph for Aswan itself", () => {
    expect(getPlaceImage({ city: "Aswan", name: "Aswan" })?.src).toBe("/images/egypt/aswan.webp");
  });
});
