import Image from "@/components/Picture";
import type { ReactNode } from "react";
import Logo from "@/components/logo";
import { data } from "@/lib/api";
import type { Home } from "@/lib/types";

/** A still from the current programme beside the form. If there is none, the form stands alone. */
export default async function AuthFrame({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  const film = await data<Home>("home").then((home) => home.featured.find((item) => item.still) ?? null).catch(() => null);
  return (
    <div className="auth-frame">
      <div className="auth-form">
        <Logo />
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
        {children}
      </div>
      <div className="auth-still">
        {film?.still && (
          <>
            <Image src={film.still} alt="" fill sizes="55vw" priority />
            <p className="pact-note">
              {film.title}, {film.countries.map((country) => country.name).join(", ")}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
