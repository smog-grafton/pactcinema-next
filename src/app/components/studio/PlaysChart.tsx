"use client";

import { useState } from "react";
import { day } from "@/lib/format";

/** Plays per day. One series, so the title names it and there is no legend. */
export default function PlaysChart({ days }: { days: { day: string; plays: number }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const most = Math.max(...days.map((each) => each.plays), 1);
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000].find((size) => most / size <= 4) ?? Math.ceil(most / 4);
  const top = Math.ceil(most / step) * step;
  const total = days.reduce((sum, each) => sum + each.plays, 0);
  const short = (iso: string) => day(iso, { month: "short", year: undefined });
  const shown = at === null ? null : days[at];

  return (
    <figure className="plays-chart">
      <figcaption>
        <h2 className="main-title">{total.toLocaleString("en")} plays in the last 30 days</h2>
        <p aria-live="polite">{shown ? `${day(shown.day)}: ${shown.plays} ${shown.plays === 1 ? "play" : "plays"}` : "We count plays per film. Who watched is never recorded."}</p>
      </figcaption>
      <div className="plot" onMouseLeave={() => setAt(null)}>
        <div className="grid" aria-hidden="true">
          {Array.from({ length: top / step + 1 }, (_, index) => (
            <span key={index} style={{ bottom: `${((index * step) / top) * 100}%` }}>
              {(index * step).toLocaleString("en")}
            </span>
          ))}
        </div>
        <div className="bars" aria-hidden="true">
          {days.map((each, index) => (
            <span key={each.day} className={at === index ? "is-on" : ""} onMouseEnter={() => setAt(index)} onTouchStart={() => setAt(index)}>
              <i style={{ height: `${(each.plays / top) * 100}%` }} />
            </span>
          ))}
        </div>
      </div>
      <div className="dates" aria-hidden="true">
        {[0, Math.floor(days.length / 2), days.length - 1].map((index) => (
          <span key={index}>{days[index] && short(days[index].day)}</span>
        ))}
      </div>
      <details>
        <summary>Show the numbers as a table</summary>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col" className="number">
                  Plays
                </th>
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((each) => (
                <tr key={each.day}>
                  <td>{day(each.day)}</td>
                  <td className="number">{each.plays}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
