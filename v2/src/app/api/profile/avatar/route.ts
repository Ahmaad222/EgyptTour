import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";

const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

function validImage(bytes: Uint8Array, mimeType: string) {
  if (mimeType === "image/jpeg") return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
  if (mimeType === "image/png") return bytes.length > 20 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  if (mimeType === "image/webp") return bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.id },
      select: { avatarData: true, avatarMimeType: true },
    });
    if (!profile?.avatarData || !profile.avatarMimeType) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(profile.avatarData), {
      headers: {
        "Content-Type": profile.avatarMimeType,
        "Cache-Control": "private, max-age=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    const formData = await request.formData();
    const file = formData.get("avatar");
    if (!(file instanceof File)) throw new Error("Choose a profile image to upload.");
    if (file.size < 1 || file.size > MAX_AVATAR_BYTES) throw new Error("Profile images must be smaller than 3 MB.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Use a JPG, PNG or WebP image.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!validImage(bytes, file.type)) throw new Error("The selected file is not a valid image.");
    const fileName = file.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 160) || "profile-image";
    await prisma.userProfile.upsert({
      where: { userId: session.id },
      create: { userId: session.id, avatarData: Buffer.from(bytes), avatarMimeType: file.type, avatarFileName: fileName, avatarUpdatedAt: new Date() },
      update: { avatarData: Buffer.from(bytes), avatarMimeType: file.type, avatarFileName: fileName, avatarUpdatedAt: new Date() },
    });
    return NextResponse.json({ ok: true, avatarUrl: "/api/profile/avatar?v=" + Date.now(), message: "Profile photo updated." });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    await prisma.userProfile.updateMany({
      where: { userId: session.id },
      data: { avatarData: null, avatarMimeType: null, avatarFileName: null, avatarUpdatedAt: null },
    });
    return NextResponse.json({ ok: true, message: "Profile photo removed." });
  } catch (error) {
    return errorResponse(error);
  }
}
