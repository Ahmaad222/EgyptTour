import Image from "next/image";
import Link from "next/link";
import { getPlaceImage, getTourImage, type PlaceLike } from "@/lib/place-imagery";

export type DestinationCardData = { id: string; slug: string; city: string; name: string; description: string };
export type GuideCardData = { id: string; name: string; bio: string; cities: string[]; languages: string[]; yearsExperience: number; pricePerDay: unknown; agency: { name: string } | null; averageRating?: number | null; reviewCount?: number };
export type TourCardData = { id: string; name: string; description: string; city: string | null; kind: string | null; duration: string | null; durationDays?: number | null; price: unknown; imagePath?: string | null; pricingModel?: string | null; currency?: string | null; agency: { name: string } | null };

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

export function DestinationCard({ destination }: { destination: DestinationCardData }) {
  const image = getPlaceImage(destination);
  return <Link href={`/destinations/${destination.slug}`} className="destination-card">
    {image ? <Image src={image.src} alt={image.alt} fill sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 25vw" /> : <span className="destination-card__fallback">Image unavailable</span>}
    <span className="destination-card__shade" />
    <span className="destination-card__copy"><span>{destination.city}</span><strong>{destination.name}</strong><span className="destination-card__link">Explore destination <span aria-hidden="true">↗</span></span></span>
  </Link>;
}

export function GuideCard({ guide }: { guide: GuideCardData }) {
  const city = guide.cities[0] ?? "Egypt";
  return <Link href={`/guides/${guide.id}`} className="guide-card">
    <span className="guide-card__top">
      <InitialsAvatar name={guide.name} className="guide-card__avatar" />
      <span className="guide-card__badge">Local guide</span>
    </span>
    <span className="guide-card__body">
      <span className="guide-card__kicker">{city}</span>
      <strong>{guide.name}</strong>
      <span className="guide-card__agency">{guide.agency?.name ?? "Independent guide"}</span>
      <span className="guide-card__meta">{guide.yearsExperience} years experience <span aria-hidden="true">·</span> {guide.languages.slice(0, 3).join(" · ")}</span>
      <span className="guide-card__meta">{guide.reviewCount ? `★ ${Number(guide.averageRating).toFixed(1)} · ${guide.reviewCount} verified review${guide.reviewCount === 1 ? "" : "s"}` : "Not rated yet"}</span>
      <span className="guide-card__price">${Number(guide.pricePerDay).toFixed(0)} <span>USD / day</span><span className="guide-card__arrow" aria-hidden="true">↗</span></span>
    </span>
  </Link>;
}

export function TourCard({ tour }: { tour: TourCardData }) {
  return <Link href={`/tours/${tour.id}`} className="tour-card">
    <PlacePhoto place={{ city: tour.city, name: tour.name }} imageKind="tour" className="tour-card__photo" sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 30vw" />
    <span className="tour-card__body">
      <span className="tour-card__kicker">{tour.city} <span aria-hidden="true">·</span> {tour.kind === "CRUISE" ? "Nile cruise" : "Local experience"}</span>
      <strong>{tour.name}</strong>
      <span className="tour-card__description">{tour.description}</span>
      <span className="tour-card__meta">{tour.duration} <span aria-hidden="true">·</span> {tour.agency?.name}</span>
      <span className="tour-card__bottom"><span className="tour-card__price">{Number(tour.price).toFixed(2)} <small>{tour.currency} · {tour.pricingModel === "PER_PERSON" ? "per person" : "per group"}</small></span><span className="tour-card__cta">Quick booking ↗</span></span>
    </span>
  </Link>;
}

export function InitialsAvatar({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`initials-avatar ${className}`} aria-label={`Initials for ${name}`}>{initials(name)}</span>;
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase()).join("") || "ET";
}
