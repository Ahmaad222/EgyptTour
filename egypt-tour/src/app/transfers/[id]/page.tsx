import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { TransportBookingForm } from "@/components/transport-booking-form";
import { prisma } from "@/lib/prisma";

const modeLabels = {
  DRIVER_ONLY: "Professional driver and private vehicle",
  DRIVER_AND_GUIDE: "Professional driver with a private guide",
  GUIDE_AS_DRIVER: "Private guide driving their own vehicle",
} as const;
const serviceLabels: Record<string, string> = {
  AIRPORT_TRANSFER: "Airport pickup and drop-off",
  HOTEL_TRANSFER: "Hotel transfer",
  CITY_TRANSFER: "Private city transfer",
  INTERCITY_TRANSFER: "Private intercity transfer",
  GUIDED_DAY: "Private guided day with a car",
};

export default async function TransferDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offering = await prisma.transportOffering.findFirst({
    where: { id, isActive: true, status: "APPROVED", agency: { status: "APPROVED" }, vehicle: { status: "APPROVED" }, OR: [
      { mode: "DRIVER_ONLY", driver: { is: { status: "APPROVED" } } },
      { mode: "DRIVER_AND_GUIDE", driver: { is: { status: "APPROVED" } }, guide: { is: { status: "APPROVED" } } },
      { mode: "GUIDE_AS_DRIVER", guide: { is: { status: "APPROVED" } } },
    ] },
    include: {
      agency: { select: { id: true, name: true, city: true } },
      driver: { select: { id: true, name: true, bio: true, yearsExperience: true, languages: true } },
      guide: { select: { id: true, name: true, bio: true, yearsExperience: true, languages: true, pricePerDay: true } },
      vehicle: { select: { type: true, make: true, model: true, year: true, color: true, passengerCapacity: true, luggageCapacity: true, amenities: true, description: true } },
    },
  });
  if (!offering) notFound();
  const unit = offering.pricingModel === "PER_HOUR" ? "hour" : offering.pricingModel === "PER_DAY" ? "day" : "trip";

  return <>
    <Header/>
    <main className="page-shell page-shell--wide transfer-detail-page">
      <div className="breadcrumbs"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/transfers">Cars & transfers</Link><span aria-hidden="true">/</span><span>{offering.title}</span></div>
      <section className="transfer-detail-hero">
        <div className="transfer-detail-hero__copy">
          <p className="eyebrow">{offering.city} · {serviceLabels[offering.serviceType] || offering.serviceType}</p>
          <h1 className="page-title">{offering.title}</h1>
          <p className="page-intro">{offering.description}</p>
          <span className="pill">{modeLabels[offering.mode]}</span>
        </div>
        <div className="transfer-vehicle-panel">
          <p className="eyebrow">YOUR PRIVATE VEHICLE</p>
          <h2>{offering.vehicle.make} {offering.vehicle.model}</h2>
          <p>{offering.vehicle.type.replaceAll("_", " ")}{offering.vehicle.year ? ` · ${offering.vehicle.year}` : ""}</p>
          <div className="profile-facts">
            <div><span>Passengers</span><strong>Up to {Math.min(offering.maxPassengers, offering.vehicle.passengerCapacity)}</strong></div>
            <div><span>Large bags</span><strong>Up to {Math.min(offering.maxLuggage, offering.vehicle.luggageCapacity)}</strong></div>
          </div>
          {offering.vehicle.description && <p>{offering.vehicle.description}</p>}
          {offering.vehicle.amenities.length > 0 && <p className="form-hint">{offering.vehicle.amenities.join(" · ")}</p>}
        </div>
      </section>
      <div className="transfer-detail-layout">
        <section className="profile-section">
          <p className="eyebrow">THE SERVICE</p><h2>Private travel, arranged around you.</h2>
          <p className="profile-bio">{modeLabels[offering.mode]}. Your request includes your pickup and drop-off details, passenger and luggage counts, and flight information when relevant.</p>
          <div className="profile-facts">
            <div><span>Provider</span><strong>{offering.agency.name}</strong></div>
            <div><span>Service area</span><strong>{offering.city}</strong></div>
            <div><span>Price basis</span><strong>{offering.pricingModel.replaceAll("_", " ").toLowerCase()}</strong></div>
            {offering.driver && <div><span>Driver</span><strong>{offering.driver.name}</strong></div>}
            {offering.guide && <div><span>Guide</span><strong>{offering.guide.name}</strong></div>}
          </div>
          {(offering.driver || offering.guide) && <div className="provider-bio"><h3>Meet your local provider</h3>{offering.driver && <p><strong>{offering.driver.name}</strong> · {offering.driver.yearsExperience} years&apos; experience · {offering.driver.languages.join(" · ")}<br/>{offering.driver.bio}</p>}{offering.guide && <p><strong>{offering.guide.name}</strong> · {offering.guide.yearsExperience} years&apos; experience · {offering.guide.languages.join(" · ")}<br/>{offering.guide.bio}</p>}</div>}
          {offering.destinations.length > 0 && <div className="provider-bio"><h3>Areas served</h3><p>{offering.destinations.join(" · ")}</p></div>}
        </section>
        <aside className="booking-panel" id="request-ride">
          <p className="eyebrow">REQUEST YOUR RIDE</p>
          <h2>${Number(offering.price).toFixed(2)} <span>USD / {unit}</span></h2>
          {offering.mode === "GUIDE_AS_DRIVER" && offering.guide && <p className="form-hint">The guide&apos;s daily fee (${Number(offering.guide.pricePerDay).toFixed(2)} USD/day) is added to the vehicle fee for a guided day.</p>}
          <TransportBookingForm offeringId={offering.id} maxPassengers={Math.min(offering.maxPassengers, offering.vehicle.passengerCapacity)} maxLuggage={Math.min(offering.maxLuggage, offering.vehicle.luggageCapacity)}/>
        </aside>
      </div>
    </main>
  </>;
}
