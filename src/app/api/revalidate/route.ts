import { timingSafeEqual } from "crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

/** The backend calls this when a film changes or is withdrawn, so no stored copy of its page survives. */
export async function POST(request: NextRequest) {
  const key = Buffer.from(process.env.PACT_PROXY_KEY ?? "");
  const given = Buffer.from(request.headers.get("x-pact-proxy-key") ?? "");
  if (!key.length || key.length !== given.length || !timingSafeEqual(key, given)) {
    return NextResponse.json({ message: "We could not find that." }, { status: 404 });
  }
  const { slug } = await request.json().catch(() => ({}));
  if (typeof slug === "string" && slug) revalidatePath(`/films/${slug}`);
  revalidatePath("/", "layout");

  return NextResponse.json({ done: true });
}
