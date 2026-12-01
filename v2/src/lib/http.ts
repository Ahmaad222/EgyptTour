import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

const bookingExclusions: Record<string, string> = {
  booking_no_overlap_active: "This guide is reserved for overlapping dates.",
  booking_vehicle_no_overlap_active: "This vehicle is reserved for overlapping dates.",
  transport_booking_vehicle_no_overlap: "This vehicle is reserved for an overlapping trip.",
  transport_booking_driver_no_overlap: "This driver is reserved for an overlapping trip.",
  transport_booking_guide_no_overlap: "This guide is reserved for an overlapping trip.",
};

export function errorResponse(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientUnknownRequestError) {
    const details = error.message + (error instanceof Prisma.PrismaClientKnownRequestError ? JSON.stringify(error.meta ?? {}) : "");
    const exclusion = Object.keys(bookingExclusions).find(name => details.includes(name));
    if (exclusion) return NextResponse.json({ error: bookingExclusions[exclusion] }, { status: 409 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return NextResponse.json({ error: "A record with these details already exists." }, { status: 409 });
    if (error.code === "P2003" || error.code === "P2025") return NextResponse.json({ error: "The requested record was not found or is no longer available." }, { status: 404 });
    if (error.code === "P2004") {
      return NextResponse.json({ error: "This change conflicts with booking or data integrity rules." }, { status: 409 });
    }
    if (error.code === "P2034") return NextResponse.json({ error: "The booking changed at the same time as another request. Refresh and try again." }, { status: 409 });
  }
  const message = error instanceof Error ? error.message : "Unexpected server error.";
  const conflict = message.startsWith("Conflict:");
  const status = conflict ? 409 : message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : message === "Not found" ? 404 : 400;
  return NextResponse.json({ error: conflict ? message.slice("Conflict:".length).trim() : message }, { status });
}

export function slugify(value: string) { return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
