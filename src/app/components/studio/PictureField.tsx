"use client";

import Image from "@/components/Picture";
import { useRef, useState } from "react";
import { useSession } from "@/ClientLayout";
import { useSend } from "@/components/form/useSend";

type Props = { label: string; about: string; image: string | null; address: string; fields?: Record<string, string>; shape: string; wide?: string; most?: number; locked?: boolean; onSaved: (answer: unknown) => void };

/** Choosing a picture uploads it. There is nothing else to press. */
export default function PictureField({ label, about, image, address, fields = {}, shape, wide, most = 12, locked, onSaved }: Props) {
  const { say } = useSession();
  const { busy, problem, errors, send, setProblem } = useSend();
  const [preview, setPreview] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function take(file?: File) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setProblem("Use a JPG, PNG or WebP picture.");
    if (file.size > most * 1024 * 1024) return setProblem(`That picture is ${Math.ceil(file.size / 1048576)} MB. Use one up to ${most} MB.`);
    const shown = URL.createObjectURL(file);
    setPreview(shown);
    const body = new FormData();
    Object.entries(fields).forEach(([name, value]) => body.append(name, value));
    body.append("image", file);
    const answer = await send(address, "POST", body);
    if (answer) {
      onSaved(answer);
      say(`${label} saved.`);
    }
    setPreview(null);
    URL.revokeObjectURL(shown);
    if (input.current) input.current.value = "";
  }

  const shown = preview ?? image;

  return (
    <div className="picture-field">
      <h3>{label}</h3>
      <div className={`frame ${busy ? "is-busy" : ""}`} style={{ aspectRatio: shape, maxWidth: wide }}>
        {/* A picture being uploaded only exists in this browser, so Next's image server cannot resize it. */}
        {shown && <Image src={shown} alt={`${label} now in use`} fill sizes="24rem" unoptimized={shown.startsWith("blob:")} />}
      </div>
      <p>{about}</p>
      {!locked && (
        <label className="btn btn-outline-light btn-sm">
          <input ref={input} type="file" className="visually-hidden" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => take(event.target.files?.[0])} />
          {busy ? "Uploading" : image ? "Replace" : "Choose a picture"}
        </label>
      )}
      {problem && (
        <p className="invalid-feedback" role="alert">
          {errors.image ?? problem}
        </p>
      )}
    </div>
  );
}
