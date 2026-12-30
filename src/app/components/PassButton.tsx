"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/ClientLayout";
import CheckoutModal from "@/components/checkout/CheckoutModal";
import { localPrice } from "@/lib/format";
import type { EditionDetail } from "@/lib/types";

export default function PassButton({ edition }: { edition: EditionDetail }) {
  const { me, country, signInAddress } = useSession();
  const router = useRouter();
  const path = usePathname();
  const asked = useSearchParams().get("pass") === "1";
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (asked && me) {
      setShow(true);
      router.replace(path, { scroll: false });
    }
  }, [asked, me, path, router]);

  if (!edition.pass) return null;
  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => (me ? setShow(true) : router.push(signInAddress(`${path}?pass=1`)))}>
        Buy a pass for {localPrice(edition.pass.prices, country)}
      </button>
      <CheckoutModal
        show={show}
        onHide={() => setShow(false)}
        purpose="pass"
        id={edition.id}
        returnPath={path}
        done={{ text: "Your pass is in your library.", label: edition.state === "open" ? "Choose a film" : "See the programme", href: `${path}#programme` }}
      />
    </>
  );
}
