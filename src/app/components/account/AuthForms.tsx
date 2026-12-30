"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/ClientLayout";
import Alert from "@/components/Alert";
import Loader from "@/components/Loader";
import { Input, Send, Trap } from "@/components/form/Field";
import { useSend, values } from "@/components/form/useSend";
import type { Me } from "@/lib/types";

const carry = (next: string) => `?next=${encodeURIComponent(next)}`;

export function SignIn({ next }: { next: string }) {
  const { busy, problem, errors, send } = useSend();
  const { setMe } = useSession();
  const router = useRouter();
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ data: Me }>("/api/session", "POST", values(event.currentTarget));
    if (!answer) return;
    setDone(true);
    setMe(answer.data);
    router.replace(next);
    router.refresh();
  }

  return (
    <form method="post" className="pact-form" onSubmit={submit}>
      <Input label="Email" name="email" type="email" autoComplete="email" autoFocus error={errors.email} />
      <Input label="Password" name="password" type="password" autoComplete="current-password" error={errors.password} />
      {problem && !errors.email && !errors.password && <Alert kind="bad" live>{problem}</Alert>}
      <Send busy={busy || done}>Sign in</Send>
      <p className="mb-0">
        <Link href="/forgot-password">I forgot my password</Link>
      </p>
      <p className="mb-0">
        New here? <Link href={`/register${carry(next)}`}>Create an account</Link>
      </p>
    </form>
  );
}

export function Register({ next }: { next: string }) {
  const { busy, problem, errors, send } = useSend();
  const { setMe, say } = useSession();
  const router = useRouter();
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ data: Me }>("/api/session", "POST", { ...values(event.currentTarget), register: true });
    if (!answer) return;
    setDone(true);
    setMe(answer.data);
    say("Your account is ready. We sent you an email to confirm your address.");
    router.replace(next);
    router.refresh();
  }

  return (
    <form method="post" className="pact-form" onSubmit={submit}>
      <Trap />
      <Input label="Name" name="name" autoComplete="name" autoFocus maxLength={120} error={errors.name} />
      <Input label="Email" name="email" type="email" autoComplete="email" help="Receipts and quotes go here." error={errors.email} />
      <Input label="Password" name="password" type="password" autoComplete="new-password" minLength={10} help="At least 10 characters. A few ordinary words together work well." error={errors.password} />
      {problem && !Object.keys(errors).length && <Alert kind="bad" live>{problem}</Alert>}
      <p className="text-quiet small mb-0">
        By creating an account you agree to the <Link href="/pages/terms">terms of use</Link>. Read how we treat your data in <Link href="/pages/privacy">privacy</Link>.
      </p>
      <Send busy={busy || done}>Create an account</Send>
      <p className="mb-0">
        Already have one? <Link href={`/login${carry(next)}`}>Sign in</Link>
      </p>
    </form>
  );
}

export function Forgot() {
  const { busy, problem, errors, send } = useSend();
  const [sent, setSent] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send<{ message: string }>("auth/forgot", "POST", values(event.currentTarget));
    if (answer) setSent(answer.message);
  }

  if (sent)
    return (
      <>
        <Alert kind="good" live>{sent}</Alert>
        <p className="mt-4">
          <Link href="/login">Back to sign in</Link>
        </p>
      </>
    );
  return (
    <form method="post" className="pact-form" onSubmit={submit}>
      <Input label="Email" name="email" type="email" autoComplete="email" autoFocus error={errors.email} />
      {problem && !errors.email && <Alert kind="bad" live>{problem}</Alert>}
      <Send busy={busy}>Send me a link</Send>
      <p className="mb-0">
        <Link href="/login">Back to sign in</Link>
      </p>
    </form>
  );
}

export function Reset({ token, email }: { token: string; email: string }) {
  const { busy, problem, errors, send } = useSend();
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await send("auth/reset", "POST", { ...values(event.currentTarget), token, email })) setDone(true);
  }

  if (!token || !email)
    return (
      <>
        <Alert kind="bad">This link is not complete. Open it again from the email, or ask for a new one.</Alert>
        <p className="mt-4">
          <Link href="/forgot-password">Send me a new link</Link>
        </p>
      </>
    );
  if (done)
    return (
      <>
        <Alert kind="good" live>Your password has been changed. For safety, you were signed out everywhere.</Alert>
        <Link className="btn btn-primary mt-4" href="/login">
          Sign in
        </Link>
      </>
    );
  return (
    <form method="post" className="pact-form" onSubmit={submit}>
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <Input label="New password" name="password" type="password" autoComplete="new-password" autoFocus minLength={10} help="At least 10 characters." error={errors.password} />
      {problem && !errors.password && (
        <Alert kind="bad" live>
          {problem} {errors.token && <Link href="/forgot-password">Send me a new link</Link>}
        </Alert>
      )}
      <Send busy={busy}>Change password</Send>
    </form>
  );
}

/** Confirms on arrival. The link's signature is checked by the backend. */
export function Verify({ link }: { link: string }) {
  const { problem, send } = useSend();
  const { me, setMe } = useSession();
  const [done, setDone] = useState(false);
  const asked = useRef(false);
  const good = /^auth\/verify\/\d+\/[a-f0-9]+\?/.test(link);

  useEffect(() => {
    if (!good || asked.current) return;
    asked.current = true;
    send(link, "GET").then((answer) => {
      if (!answer) return;
      setDone(true);
      if (me) setMe({ ...me, verified: true });
    });
  }, [good, link, send, me, setMe]);

  if (!good || problem)
    return (
      <>
        <Alert kind="bad" live>{problem || "This link is not complete. Open it again from the email."}</Alert>
        <Link className="btn btn-outline-light mt-4" href="/account">
          Ask for a new link
        </Link>
      </>
    );
  if (!done) return <Loader label="Confirming your email" />;
  return (
    <>
      <Alert kind="good" live>Your email is confirmed.</Alert>
      <Link className="btn btn-primary mt-4" href="/films">
        See the films
      </Link>
    </>
  );
}
