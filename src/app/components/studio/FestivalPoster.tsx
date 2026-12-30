"use client";

import { useRouter } from "next/navigation";
import PictureField from "./PictureField";

export default function FestivalPoster({ address, image, locked }: { address: string; image: string | null; locked: boolean }) {
  const router = useRouter();
  return <PictureField label="Festival picture" about="Wide, at least 1600 pixels across. It appears behind the festival's name." image={image} address={address} shape="16 / 7" locked={locked} onSaved={() => router.refresh()} />;
}
