import Image from "next/image";
import Link from "next/link";
import { getPlaceImage, getTourImage, type PlaceLike } from "@/lib/place-imagery";

export type DestinationCardData = {
  id: string; slug: string; city: string; region?: string; name: string; description: string;
  isFeatured?: boolean; translations?: { locale: string; name: string; description: string }[];
};
export type GuideCardData = { id: string; name: string; bio: string; cities: string[]; languages: string[]; yearsExperience: number; pricePerDay: unknown; hasCar?: boolean; agency: { name: string } };
export type TourCardData = {
  id: string; name: string; description: string; city: string; kind: string; category?: string;
  duration: string; durationDays?: number; maxPartySize?: number; price: unknown;
  pricingModel?: "PER_PERSON" | "PER_GROUP"; agency: { name: string };
  translations?: { locale: string; name: string; description: string }[];
};

export function SectionHeading({ eyebrow, title, href, linkLabel }: { eyebrow: string; title: string; href?: string; linkLabel?: string }) {
  return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>{href && linkLabel && <Link className="text-link" href={href}>{linkLabel}<span aria-hidden="true">↗</span></Link>}</div>;
}

export function PlacePhoto({ place, className = "", priority = false, sizes = "(max-width: 700px) 100vw, 50vw", imageKind = "place" }: { place: PlaceLike; className?: string; priority?: boolean; sizes?: string; imageKind?: "place" | "tour" }) {
  const image = imageKind === "tour" ? getTourImage(place) : getPlaceImage(place);
  const label = place.name ?? place.city ?? "Egypt";
  return <div className={`place-photo ${className}${image ? " has-place-image" : " is-placeholder"}`}>
    {image ? <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} /> : <span className="place-photo__fallback" aria-label={`Image for ${label} is not available`}>Image unavailable</span>}
  </div>;
}

export function DestinationCard({ destination, locale = "en" }: { destination: DestinationCardData; locale?: "en" | "ar" }) {
  const image = getPlaceImage(destination);
  const translation = destination.translations?.find((item) => item.locale === locale);
  const name = translation?.name || destination.name;
  return <Link href={`/destinations/${destination.slug}`} className="destination-card">
    {image ? <Image src={image.src} alt={image.alt} fill sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 25vw" /> : <span className="destination-card__fallback">{destination.region || destination.city}</span>}
    <span className="destination-card__shade" />
    <span className="destination-card__copy"><span>{destination.region || destination.city}{destination.isFeatured ? " · FEATURED" : ""}</span><strong dir={locale === "ar" ? "rtl" : undefined}>{name}</strong><span className="destination-card__link">{locale === "ar" ? "استكشف الوجهة" : "Explore destination"} <span aria-hidden="true">↗</span></span></span>
  </Link>;
}

export function GuideCard({ guide }: { guide: GuideCardData }) {
  const city = guide.cities[0] ?? "Egypt";
  return <Link href={`/guides/${guide.id}`} className="guide-card">
    <span className="guide-card__top">
      <InitialsAvatar name={guide.name} className="guide-card__avatar" />
      <span className="guide-card__badge">{guide.hasCar ? "Guide · private car" : "Approved guide"}</span>
    </span>
    <span className="guide-card__body">
      <span className="guide-card__kicker">{city}</span>
      <strong>{guide.name}</strong>
      <span className="guide-card__agency">{guide.agency.name}</span>
      <span className="guide-card__meta">{guide.yearsExperience} years experience <span aria-hidden="true">·</span> {guide.languages.slice(0, 3).join(" · ")}</span>
      <span className="guide-card__price">${Number(guide.pricePerDay).toFixed(0)} <span>USD / day</span><span className="guide-card__arrow" aria-hidden="true">↗</span></span>
    </span>
  </Link>;
}

export function TourCard({ tour, locale = "en" }: { tour: TourCardData; locale?: "en" | "ar" }) {
  const translation = tour.translations?.find((item) => item.locale === locale);
  const name = translation?.name || tour.name;
  const description = translation?.description || tour.description;
  return <Link href={`/tours/${tour.id}`} className="tour-card" dir={locale === "ar" ? "rtl" : "ltr"}>
    <PlacePhoto place={{ city: tour.city, name: tour.name }} imageKind="tour" className="tour-card__photo" sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 30vw" />
    <span className="tour-card__body">
      <span className="tour-card__kicker">{tour.city} <span aria-hidden="true">·</span> Private {tour.kind === "CRUISE" ? "Nile experience" : "tour"}{tour.category ? ` · ${tour.category}` : ""}</span>
      <strong>{name}</strong>
      <span className="tour-card__description">{description}</span>
      <span className="tour-card__meta">{tour.duration} <span aria-hidden="true">·</span> {tour.agency.name}</span>
      <span className="tour-card__bottom"><span className="tour-card__price">${Number(tour.price).toFixed(0)} <small>USD · {tour.pricingModel === "PER_PERSON" ? "per person" : "per private group"}</small></span><span aria-hidden="true">↗</span></span>
    </span>
  </Link>;
}


export type TransportCardData = {
  id: string;
  title: string;
  description: string;
  city: string;
  mode: "DRIVER_ONLY" | "DRIVER_AND_GUIDE" | "GUIDE_AS_DRIVER";
  serviceType: string;
  price: unknown;
  pricingModel: "PER_TRIP" | "PER_HOUR" | "PER_DAY";
  maxPassengers: number;
  maxLuggage: number;
  agency: { name: string };
  driver?: { name: string } | null;
  guide?: { name: string } | null;
  vehicle: { type: string; make: string; model: string; passengerCapacity: number };
};

const transportLabels: Record<string, string> = {
  AIRPORT_TRANSFER: "Airport transfer",
  HOTEL_TRANSFER: "Hotel transfer",
  CITY_TRANSFER: "City transfer",
  INTERCITY_TRANSFER: "Intercity transfer",
  GUIDED_DAY: "Private day with guide",
};
const modeLabels: Record<string, string> = {
  DRIVER_ONLY: "Driver only",
  DRIVER_AND_GUIDE: "Driver + guide",
  GUIDE_AS_DRIVER: "Guide with private car",
};

export function TransportCard({ offering }: { offering: TransportCardData }) {
  const priceUnit = offering.pricingModel === "PER_HOUR" ? "hour" : offering.pricingModel === "PER_DAY" ? "day" : "trip";
  return <Link href={`/transfers/${offering.id}`} className="transport-card">
    <span className="transport-card__visual"><span className="transport-card__vehicle">{offering.vehicle.type.replaceAll("_", " ")}</span><span className="transport-card__mode">{modeLabels[offering.mode] || offering.mode}</span></span>
    <span className="transport-card__body">
      <span className="transport-card__kicker">{offering.city} · {transportLabels[offering.serviceType] || offering.serviceType.replaceAll("_", " ")}</span>
      <strong>{offering.title}</strong>
      <span className="transport-card__description">{offering.description}</span>
      <span className="transport-card__meta">{offering.vehicle.make} {offering.vehicle.model} · Up to {offering.maxPassengers} passengers · {offering.maxLuggage} large bags</span>
      <span className="transport-card__meta">{offering.driver?.name || offering.guide?.name || offering.agency.name}</span>
      <span className="transport-card__bottom"><span className="transport-card__price">${Number(offering.price).toFixed(0)} <small>USD / {priceUnit}</small></span><span aria-hidden="true">↗</span></span>
    </span>
  </Link>;
}

export function InitialsAvatar({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`initials-avatar ${className}`} aria-label={`Initials for ${name}`}>{initials(name)}</span>;
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase()).join("") || "ET";
}
