"use client";

import { useEffect, useState } from "react";
import ContinueWatchCard from "@/components/cards/ContinueWatchCard";
import SectionSlider from "@/components/slider/SectionSlider";
import { forget, stops, type Stop } from "@/lib/progress";

/** Reads this browser only, so it appears after the page has loaded. */
export default function ContinueWatching() {
  const [list, setList] = useState<Stop[]>([]);
  useEffect(() => setList(stops()), []);
  if (!list.length) return null;

  return (
    <SectionSlider title="Continue watching" intro="Kept on this device only.">
      {list.map((stop) => (
        <ContinueWatchCard
          key={`${stop.slug}-${stop.episode ?? 0}`}
          stop={stop}
          onForget={() => {
            forget(stop.slug);
            setList(stops());
          }}
        />
      ))}
    </SectionSlider>
  );
}
