import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeEmailVerification } from "@/lib/auth-operations";
import { errorResponse } from "@/lib/http";
import { assertSameOrigin, rateLimit } from "@/lib/security";
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { token } = z.object({ token: z.string().min(20) }).parse(await request.json());
    const limited = rateLimit(request, "auth-verify", 10, 15 * 60_000, token);
    if (limited) return limited;
    const verified = await consumeEmailVerification(token);
    if (!verified) throw new Error("Verification link is expired or already used.");
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
