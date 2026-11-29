import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const city = params.get("city");
    const region = params.get("region");
    const search = params.get("q")?.trim();
    const featured = params.get("featured") === "true";
    const locale = params.get("locale") === "ar" ? "ar" : "en";
    const destinations = await prisma.destination.findMany({
      where: {
        isActive: true,
        ...(city ? { city } : {}),
        ...(region ? { region } : {}),
        ...(featured ? { isFeatured: true } : {}),
        ...(search ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { translations: { some: { locale, OR: [{ name: { contains: search, mode: "insensitive" } }, { description: { contains: search, mode: "insensitive" } }] } } },
          ],
        } : {}),
      },
      include: { translations: true },
      orderBy: [{ sortOrder: "asc" }, { region: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ destinations });
  } catch (error) { return errorResponse(error); }
}
