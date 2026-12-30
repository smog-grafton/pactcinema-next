/**
 * PactCinema's uploader for large video files. A file goes up in numbered parts, several at once, and
 * whatever arrives is kept: a lost connection, a closed laptop or a paused upload only costs the parts
 * that were on their way. Parts go straight to the storage bucket when there is one that allows it,
 * and through the server otherwise. This file uses nothing else: `npm run share` copies it to the backend.
 */

export type UploadStage = "opening" | "sending" | "waiting" | "paused" | "sent";
export type UploadProgress = { stage: UploadStage; sent: number; bytes: number; speed: number; left: number | null };
type Described = { id: string; bytes: number; part_bytes: number; parts: number; received: number[]; direct: boolean };

/** How this page talks to its server: resolves with the answer's `data`, rejects with an UploadError. */
export type Ask = (method: string, address: string, body?: object, signal?: AbortSignal) => Promise<unknown>;

export type UploadOptions = {
  /** For example /api/backend/studio/3/films/9/uploads */
  address: string;
  purpose: "version" | "trailer";
  ask: Ask;
  /** Sent with parts that go through the server, never to a bucket. */
  headers?: Record<string, string>;
  onProgress: (progress: UploadProgress) => void;
};

export class UploadError extends Error {
  constructor(message: string, readonly status: number, readonly errors: Record<string, string[]> = {}) {
    super(message);
  }
}
export const isStopped = (error: unknown) => (error as Error | null)?.name === "AbortError";

const LINKS = 20; // parts per request for bucket addresses
const LINK_LIFE = 50 * 60 * 1000; // they work for an hour
const GIVE_UP = 9; // failures in a row, with waits that add up to a few minutes

const later = (wait: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const end = () => (clearTimeout(timer), window.removeEventListener("online", online), signal.removeEventListener("abort", stop));
    const online = () => (end(), resolve());
    const stop = () => (end(), reject(new DOMException("Stopped", "AbortError")));
    const timer = setTimeout(online, wait);
    if (signal.aborted) return stop();
    window.addEventListener("online", online);
    signal.addEventListener("abort", stop);
  });

export class Upload {
  private stop = new AbortController();
  private described: Described | null = null;
  private waiting: number[] = [];
  private moving = new Map<number, number>();
  private have = new Set<number>();
  private links = new Map<number, { address: string; until: number }>();
  private asking: Promise<void> | null = null;
  private direct = false;
  private wentDirect = false;
  private failures = 0;
  private samples: [number, number][] = [];
  private stage: UploadStage = "opening";
  private awake: { release: () => Promise<void> } | null = null;

  constructor(readonly file: File, private options: UploadOptions) {}

  get id(): string | null {
    return this.described?.id ?? null;
  }

  /** Send everything the server does not have yet. Call it again to carry on after a pause or a failure. */
  async send(): Promise<string> {
    this.stop = new AbortController();
    const { signal } = this.stop;
    this.failures = 0;
    this.samples = [];
    this.links.clear();
    this.moving.clear();
    this.tell("opening");
    try {
      this.awake = await (navigator as Navigator & { wakeLock?: { request: (what: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").catch(() => null) ?? null;
      const { address, purpose, ask } = this.options;
      const upload = (this.described = (await this.again(() => ask("POST", address, { purpose, name: this.file.name, size: this.file.size }, signal))) as Described);
      this.direct = upload.direct;
      // The check at the end finds parts that were lost on the way, so there may be a second round.
      for (let round = 0; round < 3; round++) {
        this.have = new Set(round ? ((await this.again(() => ask("GET", `${address}/${upload.id}`, undefined, signal))) as Described).received : upload.received);
        this.waiting = Array.from({ length: upload.parts }, (_, n) => n + 1).filter((part) => !this.have.has(part));
        if (!this.waiting.length) break;
        this.tell("sending");
        const lanes = Array.from({ length: Math.min(this.direct ? 4 : 3, this.waiting.length) }, () => this.lane(signal));
        await Promise.all(lanes);
      }
      if (this.have.size < upload.parts) throw new UploadError("Some of the file did not arrive. Continue the upload to send the rest.", 0);
      this.tell("sent");
      return upload.id;
    } catch (error) {
      this.stop.abort();
      this.moving.clear();
      this.tell("paused");
      throw error;
    } finally {
      void this.awake?.release().catch(() => null);
    }
  }

  pause(): void {
    this.stop.abort();
  }

  /** Stop and throw away what has arrived. */
  async cancel(): Promise<void> {
    this.stop.abort();
    if (this.described) await this.options.ask("DELETE", `${this.options.address}/${this.described.id}`).catch(() => null);
    this.described = null;
  }

  private async lane(signal: AbortSignal): Promise<void> {
    for (let part = this.waiting.shift(); part !== undefined; part = this.waiting.shift()) {
      for (let done = false; !done; ) {
        const direct = this.direct;
        try {
          await this.sendPart(part, direct, signal);
          done = true;
          this.failures = 0;
          this.wentDirect ||= direct;
          this.have.add(part);
          this.moving.delete(part);
          this.tell("sending");
        } catch (error) {
          this.moving.delete(part);
          if (!(error instanceof UploadError) || !this.passing(error, part, direct)) throw error;
          if (++this.failures >= GIVE_UP) throw new UploadError("The connection keeps dropping. What has arrived is safe, so continue when it is steadier.", 0);
          this.tell("waiting");
          await later(Math.min(30_000, 700 * 2 ** Math.min(this.failures, 6)) * (0.75 + Math.random() / 2), signal);
          this.tell("sending");
        }
      }
    }
  }

  /** Is it worth sending this part again? */
  private passing(error: UploadError, part: number, direct: boolean): boolean {
    if (direct) {
      this.links.delete(part); // It may simply have run out.
      // Refused every time, with no answer or a plain no: the bucket does not know this website, or a
      // firewall is in the way. The server can pass the parts on. A bucket that is only busy gets more time.
      if (!this.wentDirect && this.failures >= 2 && (error.status === 0 || error.status === 403)) {
        this.direct = false;
        this.failures = 0;
      }
      return true;
    }
    return error.status === 0 || error.status === 408 || error.status === 422 || error.status === 429 || error.status >= 500;
  }

  private async sendPart(part: number, direct: boolean, signal: AbortSignal): Promise<void> {
    const { part_bytes, id } = this.described!;
    const piece = this.file.slice((part - 1) * part_bytes, Math.min(part * part_bytes, this.file.size));
    const address = direct ? await this.linkFor(part, signal) : `${this.options.address}/${id}/parts/${part}`;
    await new Promise<void>((resolve, reject) => {
      const request = new XMLHttpRequest();
      const stop = () => request.abort();
      const end = (error?: Error) => {
        signal.removeEventListener("abort", stop);
        if (error) reject(error);
        else resolve();
      };
      request.open("PUT", address);
      // A bucket signs the exact headers it expects, so it gets none from us.
      if (!direct) for (const [name, value] of Object.entries({ Accept: "application/json", "Content-Type": "application/octet-stream", ...this.options.headers })) request.setRequestHeader(name, value);
      request.upload.onprogress = (event) => {
        this.moving.set(part, event.loaded);
        this.tell(this.stage === "waiting" ? "waiting" : "sending");
      };
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) return end();
        let answer: { message?: string } = {};
        try {
          answer = JSON.parse(request.responseText);
        } catch { /* buckets answer in XML */ }
        end(new UploadError(request.status === 401 || request.status === 419 ? "You have been signed out. Sign in again, choose the same file, and the upload continues." : (answer.message ?? "That part did not arrive."), request.status));
      };
      request.onerror = () => end(new UploadError("The connection dropped.", 0));
      request.onabort = () => end(new DOMException("Stopped", "AbortError"));
      signal.addEventListener("abort", stop);
      if (signal.aborted) stop();
      // Chrome reports no abort for a request that was never sent.
      if (signal.aborted) end(new DOMException("Stopped", "AbortError"));
      else request.send(new Blob([piece])); // no type, so no Content-Type header
    });
  }

  private async linkFor(part: number, signal: AbortSignal): Promise<string> {
    for (;;) {
      const link = this.links.get(part);
      if (link && link.until > Date.now()) return link.address;
      // Lanes that need an address at the same moment share one request.
      this.asking ??= this.fetchLinks(part, signal).finally(() => (this.asking = null));
      await this.asking;
    }
  }

  private async fetchLinks(part: number, signal: AbortSignal): Promise<void> {
    const parts = [part, ...this.waiting.filter((other) => !this.links.has(other)).slice(0, LINKS - 1)];
    const links = (await this.options.ask("POST", `${this.options.address}/${this.described!.id}/links`, { parts }, signal)) as Record<string, string>;
    for (const [number, address] of Object.entries(links)) this.links.set(Number(number), { address, until: Date.now() + LINK_LIFE });
    if (!this.links.has(part)) throw new UploadError("The storage did not say where to send this part.", 500);
  }

  /** Small questions get the same patience as the parts. */
  private async again<T>(what: () => Promise<T>): Promise<T> {
    for (let n = 1; ; n++) {
      try {
        return await what();
      } catch (error) {
        if (!(error instanceof UploadError) || n > 5 || !(error.status === 0 || error.status === 429 || error.status >= 500)) throw error;
        this.tell("waiting");
        await later(700 * 2 ** n, this.stop.signal);
      }
    }
  }

  private tell(stage: UploadStage): void {
    this.stage = stage;
    const bytes = this.file.size;
    const size = this.described?.part_bytes ?? 0;
    let sent = 0;
    for (const part of this.have) sent += Math.min(size, bytes - (part - 1) * size);
    for (const loaded of this.moving.values()) sent += loaded;
    sent = Math.min(sent, bytes);

    const now = performance.now();
    if (stage === "sending") this.samples.push([now, sent]);
    while (this.samples.length > 2 && this.samples[0][0] < now - 12_000) this.samples.shift();
    const [first, last] = [this.samples[0], this.samples[this.samples.length - 1]];
    const speed = first && last[0] - first[0] > 1500 ? Math.max(0, ((last[1] - first[1]) / (last[0] - first[0])) * 1000) : 0;
    this.options.onProgress({ stage, sent, bytes, speed, left: speed ? (bytes - sent) / speed : null });
  }
}

/* ---------- a look inside the file before it is sent ---------- */

export type VideoFacts = { video: string | null; audio: string | null; seconds: number; width: number; height: number };
const PICTURE: Record<string, string> = { hvc1: "H.265", hev1: "H.265", dvh1: "Dolby Vision", dvhe: "Dolby Vision", av01: "AV1", vp08: "VP8", vp09: "VP9", mp4v: "MPEG-4 Part 2", ap4h: "ProRes", ap4x: "ProRes", apch: "ProRes", apcn: "ProRes", apcs: "ProRes", apco: "ProRes", mjpa: "Motion JPEG", jpeg: "Motion JPEG" };
const SOUND: Record<string, string> = { "ac-3": "Dolby Digital", "ec-3": "Dolby Digital Plus", "ac-4": "Dolby AC-4", alac: "Apple Lossless", fLaC: "FLAC", Opus: "Opus", dtsc: "DTS", lpcm: "uncompressed", sowt: "uncompressed", twos: "uncompressed", in24: "uncompressed", ipcm: "uncompressed" };
const INSIDE = new Set(["moov", "trak", "mdia", "minf", "stbl"]);

/** Reads only the index of an MP4, which is quick even for a 20 GB file. Null when it is not an MP4. */
export async function lookInside(file: Blob): Promise<VideoFacts | null> {
  const header = async (at: number) => {
    const view = new DataView(await file.slice(at, at + 16).arrayBuffer());
    if (view.byteLength < 8) return null;
    const type = String.fromCharCode(view.getUint8(4), view.getUint8(5), view.getUint8(6), view.getUint8(7));
    const short = view.getUint32(0);
    const size = short === 1 && view.byteLength === 16 ? Number(view.getBigUint64(8)) : short === 0 ? file.size - at : short;
    return size < 8 ? null : { type, size };
  };
  let at = 0;
  for (let n = 0; n < 200 && at < file.size; n++) {
    const box = await header(at);
    if (!box || (at === 0 && box.type !== "ftyp")) return null;
    if (box.type === "moov") {
      if (box.size > 128 * 1024 ** 2 || at + box.size > file.size) return null;
      return readIndex(new DataView(await file.slice(at, at + box.size).arrayBuffer()));
    }
    at += box.size;
  }
  return null;
}

function readIndex(view: DataView): VideoFacts {
  const facts: VideoFacts = { video: null, audio: null, seconds: 0, width: 0, height: 0 };
  const name = (at: number) => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));
  const walk = (from: number, to: number, kind: { is: string }) => {
    for (let at = from; at + 8 <= to; ) {
      const size = view.getUint32(at);
      const type = name(at + 4);
      if (size < 8 || at + size > to) return;
      if (INSIDE.has(type)) walk(at + 8, at + size, type === "trak" ? { is: "" } : kind);
      else if (type === "mvhd") {
        const long = view.getUint8(at + 8) === 1;
        const scale = view.getUint32(at + (long ? 28 : 20));
        facts.seconds = scale ? (long ? Number(view.getBigUint64(at + 32)) : view.getUint32(at + 24)) / scale : 0;
      } else if (type === "hdlr") kind.is = name(at + 16);
      else if (type === "stsd" && view.getUint32(at + 12) > 0) {
        if (kind.is === "vide" && !facts.video) Object.assign(facts, { video: name(at + 20), width: view.getUint16(at + 48), height: view.getUint16(at + 50) });
        if (kind.is === "soun" && !facts.audio) facts.audio = name(at + 20);
      }
      at += size;
    }
  };
  try {
    walk(0, view.byteLength, { is: "" });
  } catch { /* A damaged index. The server looks at the file again when it has arrived. */ }
  return facts;
}

/** What is wrong with this file, in words its maker can act on. Null when it can be sent. */
export async function whyNot(file: File, most: number): Promise<string | null> {
  if (file.size > most) return `That file is ${sizeOf(file.size)}. The most we can take is ${sizeOf(most)}.`;
  const facts = await lookInside(file).catch(() => null);
  if (!facts) return "This is not a complete MP4 file. Export it as MP4, with H.264 picture and AAC sound, and choose that.";
  if (!facts.video) return "There is no picture in this file. Choose the exported film.";
  if (facts.video !== "avc1" && facts.video !== "avc3") return `The picture in this file is ${PICTURE[facts.video] ?? facts.video}, which many browsers cannot play. Export it again with H.264.`;
  if (facts.audio && facts.audio !== "mp4a" && facts.audio !== ".mp3") return `The sound in this file is ${SOUND[facts.audio] ?? facts.audio}, which many browsers cannot play. Export it again with AAC.`;
  return null;
}

/* ---------- words ---------- */

export const sizeOf = (bytes: number) => (bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(bytes % 1024 ** 3 ? 1 : 0)} GB` : `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`);
const timeLeft = (seconds: number) => (seconds < 60 ? "less than a minute left" : seconds < 5400 ? `about ${Math.round(seconds / 60)} ${Math.round(seconds / 60) === 1 ? "minute" : "minutes"} left` : `about ${Math.round(seconds / 3600)} hours left`);

export function sayProgress({ stage, sent, bytes, speed, left }: UploadProgress): string {
  const share = `${Math.floor((sent / bytes) * 100)}%`;
  switch (stage) {
    case "opening": return "Getting ready.";
    case "waiting": return navigator.onLine ? `The connection dropped at ${share}. Trying again.` : `You are offline. The upload continues at ${share} when the connection is back.`;
    case "paused": return `Paused at ${share}. What has arrived is kept.`;
    case "sent": return "All of it arrived. Checking that it plays in every browser.";
    default: return `${share} of ${sizeOf(bytes)}${speed ? `, ${(speed / 1024 ** 2).toFixed(1)} MB a second` : ""}${left !== null ? `, ${timeLeft(left)}` : ""}`;
  }
}
