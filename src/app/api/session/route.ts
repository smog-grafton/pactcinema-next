import { NextRequest, NextResponse } from "next/server";
import { BACKEND, TOKEN_COOKIE, fromOurPages, visitorHeaders } from "@/lib/backend";

/** Signing in and out. The token goes into a cookie that scripts on the page cannot read. */

const DAYS = 30;

export async function POST(request: NextRequest) {
  if (!fromOurPages(request)) return NextResponse.json({ message: "This request did not come from PactCinema." }, { status: 403 });

  const { register, ...input } = await request.json().catch(() => ({}));
  const headers = await visitorHeaders();
  delete headers.Authorization;

  let answer: Response;
  try {
    answer = await fetch(BACKEND + (register ? "auth/register" : "auth/login"), {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(input),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "We could not sign you in just now. Try again in a moment." }, { status: 502 });
  }
  const { token, ...body } = await answer.json().catch(() => ({ message: "We could not sign you in just now. Try again in a moment." }));
  const response = NextResponse.json(body, { status: answer.status });
  if (answer.ok && token) {
    response.cookies.set(TOKEN_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400 });
  }

  return response;
}

export async function DELETE(request: NextRequest) {
  if (!fromOurPages(request)) return NextResponse.json({ message: "This request did not come from PactCinema." }, { status: 403 });

  const headers = await visitorHeaders();
  if (headers.Authorization) await fetch(BACKEND + "auth/logout", { method: "POST", headers }).catch(() => null);
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(TOKEN_COOKIE);

  return response;
}
