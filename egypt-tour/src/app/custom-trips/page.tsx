import { Header } from "@/components/header";
import { CustomTripInbox } from "@/components/custom-trip-inbox";
import { getSession, ensureVerified } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export default async function CustomTripsPage() {
  const session = await getSession();
  if (!session) return <><Header /><main className="page-shell"><h1 className="page-title">Custom trip requests</h1><p>Please log in to view your requests.</p></main></>;
  ensureVerified(session);
  const agencyIds = session.memberships.filter((m) => m.agency.status === "APPROVED").map((m) => m.agencyId);
  const where = session.platformRole === "SUPER_ADMIN" ? {} : agencyIds.length ? { OR: [{ touristId: session.id }, { status: "OPEN" as const, agencyId: null }, { agencyId: { in: agencyIds } }] } : { touristId: session.id };
  const rows = await prisma.customTripRequest.findMany({ where, include: { tourist: { select: { id: true, name: true } }, agency: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } });
  const trips = rows.map((trip) => ({ ...trip, startDate: trip.startDate.toISOString(), endDate: trip.endDate.toISOString(), budget: trip.budget?.toString() ?? null, quotedPrice: trip.quotedPrice?.toString() ?? null, commissionRate: agencyIds[0] && trip.agencyId === agencyIds[0] ? trip.commissionRate?.toString() ?? null : null, platformCommission: agencyIds[0] && trip.agencyId === agencyIds[0] ? trip.platformCommission?.toString() ?? null : null, itinerary: trip.itinerary as { day: number; city: string; stops: string[]; notes?: string }[] }));
  return <><Header /><main className="page-shell"><p className="eyebrow">PLAN AND MANAGE</p><h1 className="page-title">Custom trip requests</h1>{agencyIds.length ? <p className="page-intro">Review open requests and prepare a tailored quote for travellers.</p> : <p className="page-intro">Track your tailor-made Egypt journeys and review supplier offers.</p>}<CustomTripInbox trips={trips} agencyId={agencyIds[0]} currentUserId={session.id} /></main></>;
}
