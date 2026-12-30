import { NextRequest, NextResponse } from "next/server";
import { COUNTRY_COOKIE, canSwitchCountry, fromOurPages } from "@/lib/backend";

/** For checking territory rules on a test site. Answers 404 unless ALLOW_COUNTRY_SWITCH is on. */
export async function POST(request: NextRequest) {
  if (!canSwitchCountry || !fromOurPages(request)) return NextResponse.json({ message: "We could not find that." }, { status: 404 });
  const { country } = await request.json().catch(() => ({}));
  const response = new NextResponse(null, { status: 204 });
  if (/^[A-Z]{2}$/.test(country ?? "")) response.cookies.set(COUNTRY_COOKIE, country, { sameSite: "lax", path: "/" });
  else response.cookies.delete(COUNTRY_COOKIE);

  return response;
}
