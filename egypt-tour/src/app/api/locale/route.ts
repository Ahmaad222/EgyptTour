import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let body: { locale?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid language selection." }, { status: 400 });
  }

  if (body.locale !== "en" && body.locale !== "ar") {
    return NextResponse.json({ error: "Unsupported language." }, { status: 400 });
  }

  const response = NextResponse.json({ locale: body.locale });
  response.cookies.set("egypt-tour-locale", body.locale, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
