import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
export async function GET(request: Request) {
  try {
    const city = new URL(request.url).searchParams.get("city");
    const destinations = await prisma.destination.findMany({ where: { isActive: true, ...(city ? { city } : {}) }, orderBy: [{ city: "asc" }, { name: "asc" }] });
    return NextResponse.json({ destinations });
  } catch (error) { return errorResponse(error); }
}
