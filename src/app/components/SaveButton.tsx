"use client";

import { useSession } from "@/ClientLayout";

type Props = { film: { id: number; title: string }; label?: boolean };

export default function SaveButton({ film, label = false }: Props) {
  const { saved, toggleSaved } = useSession();
  const on = saved(film.id);
  return (
    <button
      type="button"
      className={label ? "btn btn-link" : "add-to-wishlist-btn"}
      aria-pressed={on}
      aria-label={label ? undefined : `Save ${film.title}`}
      onClick={() => toggleSaved(film.id, film.title)}
    >
      <i className={on ? "ph-fill ph-bookmark-simple" : "ph ph-bookmark-simple"} aria-hidden="true" />
      {label && <span>{on ? "Saved" : "Save for later"}</span>}
    </button>
  );
}
