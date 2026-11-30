import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin } from "@/lib/security";
import { savePrivateFile, deletePrivateFile } from "@/lib/storage";

export async function POST(request: Request) {
  let saved: Awaited<ReturnType<typeof savePrivateFile>> | null = null;
  try {
    assertSameOrigin(request);
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");
    if (session.accountType !== "GUIDE") throw new Error("This workspace is available to tour guides only.");
    const guide = await prisma.guideProfile.findUnique({ where: { userId: session.id }, select: { id: true } });
    if (!guide) throw new Error("Guide profile not found.");
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) throw new Error("Choose a CV file.");
    if (file.type !== "application/pdf") throw new Error("CV files must be PDF documents.");
    saved = await savePrivateFile(file);
    const document = await prisma.document.create({
      data: { guideId: guide.id, type: "CV", storageKey: saved.key, fileName: saved.fileName, mimeType: saved.mimeType, sizeBytes: saved.sizeBytes },
      select: { id: true, type: true, fileName: true, createdAt: true },
    });
    return NextResponse.json({ document, message: "CV uploaded successfully." }, { status: 201 });
  } catch (error) {
    if (saved) await deletePrivateFile(saved.key).catch(() => undefined);
    return errorResponse(error);
  }
}
