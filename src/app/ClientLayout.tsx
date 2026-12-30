"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Toast, ToastContainer } from "react-bootstrap";
import { call, message } from "@/lib/client";
import type { Me } from "@/lib/types";

type Session = {
  me: Me | null;
  country: string | null;
  setMe: (me: Me | null) => void;
  saved: (film: number) => boolean;
  toggleSaved: (film: number, title: string) => Promise<void>;
  say: (text: string) => void;
  signInAddress: (next?: string) => string;
};

const Context = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error("useSession needs ClientLayout around it");
  return session;
}

/** Who is signed in, what they saved, and the short messages that confirm an action. */
export default function ClientLayout({ user, country, children }: { user: Me | null; country: string | null; children: ReactNode }) {
  const [me, setMe] = useState(user);
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const path = usePathname();
  const router = useRouter();

  // The server reads the session again on every full navigation. Follow it when it changes.
  const [seen, setSeen] = useState(user);
  if (seen !== user) {
    setSeen(user);
    setMe(user);
  }

  const say = useCallback((text: string) => setNote({ id: Date.now(), text }), []);
  const signInAddress = useCallback((next?: string) => `/login?next=${encodeURIComponent(next ?? path)}`, [path]);

  const toggleSaved = useCallback(
    async (film: number, title: string) => {
      if (!me) return router.push(signInAddress());
      const had = me.saved.includes(film);
      const change = (current: Me | null, add: boolean) => current && { ...current, saved: add ? [film, ...current.saved] : current.saved.filter((id) => id !== film) };
      setMe((current) => change(current, !had));
      try {
        await call(`me/saved/${film}`, { method: had ? "DELETE" : "PUT" });
        say(had ? `Removed ${title} from your saved films.` : `Saved ${title}.`);
      } catch (error) {
        setMe((current) => change(current, had));
        say(message(error));
      }
    },
    [me, router, say, signInAddress],
  );

  const value = useMemo<Session>(
    () => ({ me, country, setMe, saved: (film) => me?.saved.includes(film) ?? false, toggleSaved, say, signInAddress }),
    [me, country, toggleSaved, say, signInAddress],
  );

  return (
    <Context.Provider value={value}>
      {children}
      <ToastContainer position="bottom-center" className="p-3 mb-5 position-fixed" style={{ zIndex: 1200 }}>
        {note && (
          <Toast key={note.id} onClose={() => setNote(null)} delay={4500} autohide>
            <Toast.Body role="status">{note.text}</Toast.Body>
          </Toast>
        )}
      </ToastContainer>
    </Context.Provider>
  );
}
