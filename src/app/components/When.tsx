"use client";

import { useEffect, useState } from "react";

const say = (iso: string, zone?: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: zone, timeZoneName: zone ? "short" : undefined }).format(new Date(iso));

/** A deadline in the visitor's own time. The server does not know their clock, so it says UTC until the page is running. */
export default function When({ iso }: { iso: string }) {
  const [text, setText] = useState(() => say(iso, "UTC"));
  useEffect(() => setText(say(iso)), [iso]);
  return <time dateTime={iso}>{text}</time>;
}
