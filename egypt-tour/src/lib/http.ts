import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export function errorResponse(error: unknown) {
  if (error instanceof Error && error.name === "PrivateStorageUnavailableError") {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return NextResponse.json({ error: "A record with these details already exists." }, { status: 409 });
    if (error.code === "P2003" || error.code === "P2025") return NextResponse.json({ error: "The requested record was not found or is no longer available." }, { status: 404 });
    if (error.code === "P2004") {
      const details = JSON.stringify(error.meta || {});
      if (details.includes("booking_no_overlap_confirmed")) return NextResponse.json({ error: "Another confirmed booking overlaps these dates for this guide." }, { status: 409 });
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
