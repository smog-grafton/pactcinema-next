"use client";

import { useCallback, useRef, useState } from "react";
import { call, fieldErrors, message } from "@/lib/client";

/** Sends one form at a time and keeps what the server said about each field. */
export function useSend() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const running = useRef(false);

  const send = useCallback(async <T = unknown>(path: string, method: string, body?: unknown): Promise<T | null> => {
    if (running.current) return null;
    running.current = true;
    setBusy(true);
    setProblem("");
    setErrors({});
    try {
      return ((await call<T>(path, { method, body })) ?? ({} as T)) as T;
    } catch (error) {
      setErrors(fieldErrors(error));
      setProblem(message(error));
      return null;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, problem, errors, send, setProblem, setErrors };
}

/** A form's fields as plain values. Empty answers are left out, so optional fields stay optional. */
export function values(form: HTMLFormElement): Record<string, string> {
  const given: Record<string, string> = {};
  new FormData(form).forEach((value, key) => {
    if (typeof value === "string" && value.trim() !== "") given[key] = value;
  });
  return given;
}
