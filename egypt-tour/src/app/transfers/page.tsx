import Link from "next/link";
import { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { Header } from "@/components/header";
import { TransportCard } from "@/components/marketplace-cards";
import { prisma } from "@/lib/prisma";

export const instant = false;

type Filters = { city?: string; serviceType?: string; mode?: string; passengers?: string; maxPrice?: string };

export default async function TransfersPage({ searchParams }: { searchParams: Promise<Filters> }) {
  await connection();
  const filters = await searchParams;
  const passengers = Number(filters.passengers || 0);
  const maxPrice = Number(filters.maxPrice || 0);
  const validServices = ["AIRPORT_TRANSFER", "HOTEL_TRANSFER", "CITY_TRANSFER", "INTERCITY_TRANSFER", "GUIDED_DAY"];
  const validModes = ["DRIVER_ONLY", "DRIVER_AND_GUIDE", "GUIDE_AS_DRIVER"];
  const where: Prisma.TransportOfferingWhereInput = {
    isActive: true,
    status: "APPROVED",
    agency: { status: "APPROVED" },
    vehicle: { status: "APPROVED" },
    OR: [
      { mode: "DRIVER_ONLY", driver: { is: { status: "APPROVED" } } },
      { mode: "DRIVER_AND_GUIDE", driver: { is: { status: "APPROVED" } }, guide: { is: { status: "APPROVED" } } },
      { mode: "GUIDE_AS_DRIVER", guide: { is: { status: "APPROVED" } } },
    ],
    ...(filters.city ? { city: filters.city } : {}),
    ...(filters.serviceType && validServices.includes(filters.serviceType) ? { serviceType: filters.serviceType as never } : {}),
    ...(filters.mode && validModes.includes(filters.mode) ? { mode: filters.mode as never } : {}),
    ...(passengers > 0 ? { maxPassengers: { gte: Math.min(100, passengers) } } : {}),
    ...(maxPrice > 0 ? { price: { lte: maxPrice } } : {}),
  };
  type OfferingRow = Prisma.TransportOfferingGetPayload<{ include: { agency: true; driver: { select: { name: true } }; guide: { select: { name: true } }; vehicle: { select: { type: true; make: true; model: true; passengerCapacity: true; luggageCapacity: true } } } }>;
  let offerings: OfferingRow[] = [];
  let cities: { city: string }[] = [];
  let available = true;
  try {
    [offerings, cities] = await Promise.all([
      prisma.transportOffering.findMany({
        where,
        include: {
          agency: true,
          driver: { select: { name: true } },
          guide: { select: { name: true } },
          vehicle: { select: { type: true, make: true, model: true, passengerCapacity: true, luggageCapacity: true } },
        },
        orderBy: [{ city: "asc" }, { price: "asc" }],
      }),
      prisma.transportOffering.findMany({
        where: { isActive: true, status: "APPROVED", agency: { status: "APPROVED" }, vehicle: { status: "APPROVED" }, OR: [
          { mode: "DRIVER_ONLY", driver: { is: { status: "APPROVED" } } },
          { mode: "DRIVER_AND_GUIDE", driver: { is: { status: "APPROVED" } }, guide: { is: { status: "APPROVED" } } },
          { mode: "GUIDE_AS_DRIVER", guide: { is: { status: "APPROVED" } } },
        ] },
        distinct: ["city"], select: { city: true }, orderBy: { city: "asc" },
      }),
    ]);
  } catch { available = false; }
  const title = filters.serviceType === "AIRPORT_TRANSFER" ? "Private airport transfers" : "Private cars & transfers";

  return <>
    <Header/>
    <main className="page-shell page-shell--wide transfers-marketplace">
      <div className="page-intro-block"><p className="eyebrow">ARRIVE COMFORTABLY · TRAVEL PRIVATELY</p><h1 className="page-title">{title}.</h1><p className="page-intro">Book a professional driver, a driver with a private guide, or a guide who drives their own approved vehicle. Every listing shows its vehicle capacity and pricing basis before you request.</p></div>
      <form className="filter-panel filter-panel--marketplace" action="/transfers" method="get">
        <label><span>DESTINATION / CITY</span><select name="city" defaultValue={filters.city ?? ""}><option value="">All cities</option>{cities.map((item)=><option key={item.city}>{item.city}</option>)}</select></label>
        <label><span>SERVICE</span><select name="serviceType" defaultValue={filters.serviceType ?? ""}><option value="">All services</option><option value="AIRPORT_TRANSFER">Airport transfer</option><option value="HOTEL_TRANSFER">Hotel transfer</option><option value="CITY_TRANSFER">City transfer</option><option value="INTERCITY_TRANSFER">Between cities</option><option value="GUIDED_DAY">Guided day with car</option></select></label>
        <label><span>WHO TRAVELS WITH YOU?</span><select name="mode" defaultValue={filters.mode ?? ""}><option value="">Any service type</option><option value="DRIVER_ONLY">Driver only</option><option value="DRIVER_AND_GUIDE">Driver + guide</option><option value="GUIDE_AS_DRIVER">Guide with own car</option></select></label>
        <label><span>PASSENGERS</span><input name="passengers" type="number" min="1" max="100" defaultValue={filters.passengers ?? ""} placeholder="Any group size"/></label>
        <label><span>MAX PRICE · USD</span><input name="maxPrice" type="number" min="0" step="1" defaultValue={filters.maxPrice ?? ""} placeholder="Any price"/></label>
        <div className="filter-actions"><button className="button button-dark" type="submit">Find a private ride <span aria-hidden="true">↗</span></button><Link className="filter-reset" href="/transfers">Reset filters</Link></div>
      </form>
      {available && <div className="results-bar"><p>{offerings.length} private transport {offerings.length===1?"service":"services"} available</p><span className="pill">Private vehicles only</span></div>}
      {!available ? <div className="empty-state"><p>The transport catalogue is unavailable at the moment.</p></div>
        : offerings.length ? <div className="transport-grid">{offerings.map((offering)=><TransportCard offering={offering} key={offering.id}/>)}</div>
        : <div className="empty-state"><p>No approved transport services match these filters yet.</p><p>New driver and vehicle applications will appear after provider review.</p><Link className="text-link" href="/register/driver">Offer private transport on Egypt Tour ↗</Link></div>}
      <section className="marketplace-note"><p className="eyebrow">A CAR WITH YOUR GUIDE?</p><h2>Make the journey part of the experience.</h2><p>Some guides also offer their own approved vehicle. You can choose a guide with a car when that service is listed on their profile.</p><Link className="button button-dark" href="/guides">Explore local guides <span aria-hidden="true">↗</span></Link></section>
    </main>
  </>;
}
