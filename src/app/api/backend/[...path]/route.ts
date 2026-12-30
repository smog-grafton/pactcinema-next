import { NextRequest, NextResponse } from "next/server";
import { BACKEND, TOKEN_COOKIE, fromOurPages, visitorHeaders } from "@/lib/backend";

/** Passes the browser's calls to the backend and adds the sign-in the browser is not allowed to see. */

export const dynamic = "force-dynamic";

// These answer with a token or belong to payment companies, so they have their own doors.
const CLOSED = /^(webhooks|auth\/(login|register|logout))(\/|$)/;
const UP = ["content-type", "content-length", "range", "if-range", "accept"];
const DOWN = ["content-type", "content-length", "content-range", "accept-ranges", "content-disposition", "cache-control", "etag", "last-modified", "retry-after"];

async function pass(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const path = parts.map(encodeURIComponent).join("/");
  if (parts.some((part) => part === "." || part === ".." || part.includes("/")) || CLOSED.test(path)) {
    return NextResponse.json({ message: "We could not find that." }, { status: 404 });
  }
  const reads = request.method === "GET" || request.method === "HEAD";
  if (!reads && !fromOurPages(request)) {
    return NextResponse.json({ message: "This request did not come from PactCinema." }, { status: 403 });
  }

  const headers: Record<string, string> = await visitorHeaders();
  for (const name of UP) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }

  let answer: Response;
  try {
    answer = await fetch(BACKEND + path + request.nextUrl.search, {
      method: request.method,
      headers,
      body: reads ? undefined : request.body,
      redirect: "manual",
      cache: "no-store",
      signal: request.signal,
      // Needed to stream an upload through without holding it in memory.
      ...(reads ? {} : { duplex: "half" }),
    } as RequestInit);
  } catch {
    return NextResponse.json({ message: "The film library is not answering. Try again in a moment." }, { status: 502 });
  }

  const back = new Headers();
  for (const name of DOWN) {
    const value = answer.headers.get(name);
    // The body arrives here already unpacked, so a packed length would be wrong.
    if (value && !(name === "content-length" && answer.headers.get("content-encoding"))) back.set(name, value);
  }
  const redirect = answer.headers.get("location");
  if (redirect) back.set("location", redirect);

  const response = new NextResponse(answer.status === 204 || answer.status === 304 ? null : answer.body, { status: answer.status, headers: back });
  // The sign-in is no longer valid, so stop sending it.
  if (answer.status === 401) response.cookies.delete(TOKEN_COOKIE);

  return response;
}

export { pass as GET, pass as HEAD, pass as POST, pass as PUT, pass as PATCH, pass as DELETE };
