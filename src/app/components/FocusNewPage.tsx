"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Next.js keeps focus where it was after a page change. Screen readers then miss the new page, so move it to the top. */
const FocusNewPage = () => {
  const path = usePathname();
  useEffect(() => {
    if (document.activeElement && document.activeElement !== document.body) document.getElementById("main")?.focus({ preventScroll: true });
  }, [path]);
  return null;
};

export default FocusNewPage;
