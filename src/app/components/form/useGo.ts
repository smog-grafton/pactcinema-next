"use client";

import { useRouter } from "next/navigation";
import { useCallback, useTransition } from "react";

/** Opens a page and says so until it is there, so the button that led to it cannot be pressed twice. */
export function useGo() {
  const router = useRouter();
  const [going, start] = useTransition();
  const go = useCallback((address: string) => start(() => router.push(address)), [router]);
  return { going, go };
}
