"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Props = { title: string; intro?: string | null; link?: { href: string; name: string }; poster?: boolean; children: ReactNode[] };

/** A row of cards. It scrolls by itself with touch, wheel or keyboard; the arrows are a convenience. */
const SectionSlider = ({ title, intro, link, poster = false, children }: Props) => {
  const list = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const look = useCallback(() => {
    const box = list.current;
    if (box) setEdge({ start: box.scrollLeft < 8, end: box.scrollLeft + box.clientWidth > box.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    look();
    const watcher = new ResizeObserver(look);
    if (list.current) watcher.observe(list.current);
    return () => watcher.disconnect();
  }, [look]);

  const move = (way: number) => list.current?.scrollBy({ left: way * list.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <section className={`section-padding card-style-slider ${poster ? "is-poster" : ""}`}>
      <div className="container-fluid">
        <div className="section-head">
          <div className="section-name">
            <h2 className="main-title">{title}</h2>
            {intro && <p>{intro}</p>}
          </div>
          {!(edge.start && edge.end) && (
            <div className="slider-arrows">
              <button type="button" className="swiper-button" aria-label={`Earlier in ${title}`} disabled={edge.start} onClick={() => move(-1)}>
                <i className="ph ph-caret-left" aria-hidden="true" />
              </button>
              <button type="button" className="swiper-button" aria-label={`More in ${title}`} disabled={edge.end} onClick={() => move(1)}>
                <i className="ph ph-caret-right" aria-hidden="true" />
              </button>
            </div>
          )}
          {link && (
            <Link className="iq-view-all" href={link.href}>
              {link.name}
            </Link>
          )}
        </div>
        <ul className="slider-list" ref={list} onScroll={look}>
          {children.map((child, index) => (
            <li key={index}>{child}</li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default SectionSlider;
