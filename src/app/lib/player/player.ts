/**
 * PactCinema's own video player. It draws every control itself, so films look and behave the same in
 * each browser and in the admin. This file uses nothing else: `npm run share` copies it to the backend.
 */

export type PlayerTrack = { id: number | string; kind: "subtitles" | "captions"; language: string; label: string; src: string; default?: boolean };
export type PlayerStoryboard = { src: string; columns: number; count: number; every: number; width: number; height: number };
export type PlayerEpisode = { id: number | string; title: string; note?: string; group?: string; current?: boolean };

/** The parts of hls.js the player needs. The page decides how to load it. */
type HlsLevel = { height: number; bitrate: number };
type HlsStream = {
  levels: HlsLevel[];
  currentLevel: number;
  nextLevel: number;
  autoLevelEnabled: boolean;
  loadSource(address: string): void;
  attachMedia(video: HTMLVideoElement): void;
  on(event: string, listener: (event: string, data: { fatal?: boolean; type?: string }) => void): void;
  startLoad(): void;
  recoverMediaError(): void;
  destroy(): void;
};
export type HlsLibrary = { new (settings?: object): HlsStream; isSupported(): boolean; Events: Record<string, string>; ErrorTypes: Record<string, string> };

export type PlayerOptions = {
  kind: "mp4" | "hls";
  /** Asked again when the address stops working, with `again` set. May throw an Error whose message is shown. */
  source: (again: boolean) => string | Promise<string>;
  title: string;
  subtitle?: string;
  poster?: string | null;
  tracks?: PlayerTrack[];
  storyboard?: PlayerStoryboard | null;
  startAt?: number;
  autoplay?: boolean;
  /** Listen to keys anywhere on the page, not only while the player has focus. */
  pageKeys?: boolean;
  back?: { label: string; href: string; onClick?: (event: MouseEvent) => void };
  episodes?: PlayerEpisode[];
  onEpisode?: (id: number | string) => void;
  next?: { title: string } | null;
  onNext?: () => void;
  hls?: () => Promise<HlsLibrary>;
  onFirstFrame?: () => void;
  onFailure?: () => void;
  /** Every few seconds, and whenever it pauses or closes. */
  onTime?: (seconds: number, length: number) => void;
};

type Saved = { volume: number; muted: boolean; caption: string | null; size: string; back: string };
type Panel = "captions" | "settings" | "episodes" | "keys";

const HIDE_AFTER = 2800;
const STEP = 10;
const REPAIRS = [0, 1500, 4000];
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SIZES = [["small", "Small"], ["normal", "Normal"], ["large", "Large"], ["huge", "Extra large"]] as const;
const BACKS = [["solid", "Solid"], ["soft", "See-through"], ["none", "None"]] as const;
const KEYS = [
  ["Space or K", "Play or pause"],
  ["Left, right", "Back or forward 10 seconds"],
  ["Up, down", "Volume"],
  ["0 to 9", "Jump to a part of the film"],
  ["C", "Subtitles on or off"],
  ["F", "Full screen"],
  ["M", "Sound on or off"],
  ["N", "Next episode"],
  ["Esc", "Close a panel or leave full screen"],
];

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string | boolean | undefined> = {}, ...children: (Node | string | null | undefined | false)[]): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) if (value !== undefined && value !== false) element.setAttribute(name, value === true ? "" : value);
  for (const child of children) if (child) element.append(child);
  return element;
};
const icon = (name: string, fill = true) => make("i", { class: `${fill ? "ph-fill" : "ph"} ph-${name}`, "aria-hidden": "true" });

export const clock = (value: number): string => {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60];
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};
/** "1 hour 4 minutes 10 seconds" for screen readers. */
const spoken = (value: number): string => {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  const parts = ([[Math.floor(seconds / 3600), "hour"], [Math.floor((seconds % 3600) / 60), "minute"], [seconds % 60, "second"]] as const).filter(([n]) => n).map(([n, unit]) => `${n} ${unit}${n === 1 ? "" : "s"}`);
  return parts.join(" ") || "0 seconds";
};
const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export class Player {
  readonly video: HTMLVideoElement;
  private root: HTMLDivElement;
  private saved: Saved = { volume: 1, muted: false, caption: null, size: "normal", back: "soft" };
  private ends = new AbortController();
  private timers: Record<string, ReturnType<typeof setTimeout> | undefined> = {};
  private stream: HlsStream | null = null;
  private run = 0;
  private wantAt = 0;
  private wantPlay = false;
  private repairs = 0;
  private repairedAt = 0;
  private started = false;
  private scrubbing = false;
  private closed = false;
  private open: Panel | null = null;
  private opener: HTMLElement | null = null;
  private track: TextTrack | null = null;
  private toldAt = 0;
  private mouse = false;
  private lastTap = { at: 0, side: 0 };
  private ui!: Record<"play" | "mute" | "captions" | "settings" | "episodes" | "keys" | "pip" | "airplay" | "full" | "again", HTMLButtonElement> & {
    gate: HTMLButtonElement; line: HTMLDivElement; loaded: HTMLElement; played: HTMLElement; knob: HTMLElement; bubble: HTMLDivElement; shot: HTMLSpanElement; bubbleTime: HTMLElement;
    now: HTMLSpanElement; length: HTMLSpanElement; volume: HTMLInputElement; cues: HTMLDivElement; panel: HTMLDivElement; note: HTMLDivElement; flash: HTMLDivElement; trouble: HTMLDivElement; troubleText: HTMLParagraphElement; next: HTMLDivElement; bar: HTMLDivElement; say: HTMLSpanElement;
  };

  constructor(private host: HTMLElement, private options: PlayerOptions) {
    this.recall();
    this.video = make("video", { class: "pp-video", playsinline: true, preload: "metadata", tabindex: "-1", "aria-label": options.title });
    if (options.poster) this.video.poster = options.poster;
    this.root = this.build();
    // Full screen belongs to the host, so it stays when the next episode takes this player's place.
    host.classList.add("pp-host");
    host.replaceChildren(this.root);
    this.listen();
    this.applySaved();
    this.set("loading");
    this.wantPlay = options.autoplay ?? true;
    void this.load(options.startAt ?? 0, false);
  }

  /** Stop, tell the page where we were, and leave nothing running. */
  destroy(): void {
    if (this.closed) return;
    this.tell();
    this.closed = true;
    this.run++;
    this.ends.abort();
    Object.values(this.timers).forEach(clearTimeout);
    this.drop();
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = null;
      for (const action of ["play", "pause", "seekbackward", "seekforward", "seekto", "nexttrack"] as MediaSessionAction[]) try { navigator.mediaSession.setActionHandler(action, null); } catch { /* not every browser knows every action */ }
    }
    this.host.replaceChildren();
  }

  play(): void {
    this.wantPlay = true;
    if (this.video.ended) this.video.currentTime = 0;
    this.video.play().catch((error: DOMException) => {
      // The browser wants a press first. Anything else is reported by the video itself.
      if (error.name === "NotAllowedError") this.set("ready");
    });
  }

  pause(): void {
    this.wantPlay = false;
    this.video.pause();
  }

  toggle(): void {
    if (this.root.dataset.state === "failed") this.retry();
    else if (this.video.paused || this.video.ended) this.play();
    else this.pause();
  }

  seek(to: number): void {
    const length = this.length();
    if (!length) {
      if (this.started) this.wantAt = Math.max(0, to); // An address is being replaced. Go there when it has loaded.
      return;
    }
    this.video.currentTime = within(to, 0, Math.max(0, length - 0.1));
    this.hideNext();
    this.paint();
  }

  /* ---------- building ---------- */

  private build(): HTMLDivElement {
    const { options } = this;
    const button = (name: string, image: string, label: string, fill = true) => {
      const element = make("button", { type: "button", class: `pp-button pp-${name}`, "aria-label": label, title: label }, icon(image, fill));
      return element;
    };
    const volume = make("input", { type: "range", class: "pp-volume", min: "0", max: "1", step: "0.05", "aria-label": "Volume" });
    const shot = make("span", { class: "pp-shot", hidden: true });
    const bubbleTime = make("time", {});
    const [loaded, played, knob] = [make("span", { class: "pp-loaded" }), make("span", { class: "pp-played" }), make("span", { class: "pp-knob" })];
    const bubble = make("div", { class: "pp-bubble", "aria-hidden": "true" }, shot, bubbleTime);
    const line = make("div", { class: "pp-line", role: "slider", tabindex: "0", "aria-label": "Position in the film", "aria-valuemin": "0", "aria-valuemax": "0", "aria-valuenow": "0", "aria-valuetext": "0 seconds" }, make("span", { class: "pp-rail" }, loaded, played), knob, bubble);
    const [now, length] = [make("span", {}, "0:00"), make("span", {}, "0:00")];
    const troubleText = make("p", {});
    const again = make("button", { type: "button", class: "pp-paper-button" }, "Try again");

    this.ui = {
      play: button("play", "play", "Play"), mute: button("mute", "speaker-high", "Turn the sound off"), captions: button("captions-button", "subtitles", "Subtitles", false), settings: button("settings", "gear-six", options.kind === "hls" ? "Speed and quality" : "Playback speed", false),
      episodes: button("episodes", "list-bullets", "Episodes", false), keys: button("keys", "keyboard", "Keyboard shortcuts", false), pip: button("pip", "picture-in-picture", "Small window", false), airplay: button("airplay", "screencast", "Play on another screen", false), full: button("full", "corners-out", "Full screen", false),
      gate: make("button", { type: "button", class: "pp-gate", "aria-label": `Play ${options.title}` }, icon("play")), again,
      line, loaded, played, knob, bubble, shot, bubbleTime, now, length, volume,
      cues: make("div", { class: "pp-cues", "aria-hidden": "true" }), panel: make("div", { class: "pp-panel", hidden: true, role: "dialog" }), note: make("div", { class: "pp-note", role: "status" }), flash: make("div", { class: "pp-flash", "aria-hidden": "true" }),
      trouble: make("div", { class: "pp-trouble", role: "alert", hidden: true }, troubleText, again), troubleText, next: make("div", { class: "pp-next", hidden: true }), bar: make("div", { class: "pp-bar" }), say: make("span", { class: "pp-hidden", "aria-live": "polite" }),
    };
    const { ui } = this;
    const [back, ahead] = [button("back", "arrow-counter-clockwise", `Back ${STEP} seconds`, false), button("ahead", "arrow-clockwise", `Forward ${STEP} seconds`, false)];
    back.addEventListener("click", () => this.jump(-STEP));
    ahead.addEventListener("click", () => this.jump(STEP));

    ui.captions.hidden = !options.tracks?.length;
    ui.episodes.hidden = !options.episodes?.length;
    ui.pip.hidden = !(document.pictureInPictureEnabled && "requestPictureInPicture" in this.video);
    ui.airplay.hidden = true;
    for (const name of ["captions", "settings", "episodes", "keys"] as const) ui[name].setAttribute("aria-expanded", "false");

    ui.bar.append(
      line,
      make("div", { class: "pp-controls" }, ui.play, back, ahead, make("div", { class: "pp-sound" }, ui.mute, volume), make("span", { class: "pp-time" }, now, make("span", { class: "pp-of" }, " / "), length), make("span", { class: "pp-gap" }), ui.episodes, ui.captions, ui.settings, ui.keys, ui.airplay, ui.pip, ui.full),
    );
    const top = make("div", { class: "pp-top" });
    if (options.back) {
      const link = make("a", { class: "pp-leave", href: options.back.href }, icon("caret-left", false), options.back.label);
      const leave = options.back.onClick;
      link.addEventListener("click", (event) => (this.tell(), leave?.(event)));
      top.append(link);
    }
    top.append(make("p", { class: "pp-title" }, options.title, options.subtitle && make("span", {}, options.subtitle)));

    this.options.tracks?.forEach((track) => this.video.append(make("track", { kind: track.kind, srclang: track.language, label: track.label, src: track.src, id: `pp-track-${track.id}` })));

    return make("div", { class: "pp", "data-state": "loading", role: "region", "aria-label": `Video player: ${options.title}` }, this.video, make("div", { class: "pp-shade" }), ui.cues, make("div", { class: "pp-spin", "aria-hidden": "true" }), ui.flash, top, ui.gate, ui.note, ui.next, ui.trouble, ui.bar, ui.panel, ui.say);
  }

  private listen(): void {
    const { video, ui, root } = this;
    const { signal } = this.ends;
    const on = <T extends EventTarget>(target: T, names: string, listener: (event: never) => void, more: AddEventListenerOptions = {}) => names.split(" ").forEach((name) => target.addEventListener(name, listener as EventListener, { signal, ...more }));

    on(video, "loadedmetadata", () => {
      if (this.wantAt > 0 && this.wantAt < video.duration - 5) video.currentTime = this.wantAt;
      this.paint();
      if (this.wantPlay) this.play();
      else this.set(this.started ? "paused" : "ready");
    });
    on(video, "playing", () => {
      this.set("playing");
      this.wake();
      if (this.started) return;
      this.started = true;
      this.options.onFirstFrame?.();
      this.session();
      const { storyboard } = this.options;
      if (storyboard) new Image().src = storyboard.src;
      if (this.wantAt > 30) this.tellResumed();
    });
    on(video, "pause", () => {
      if (video.ended || ["failed", "loading"].includes(this.root.dataset.state!) || !this.started) return;
      this.set("paused");
      this.tell();
    });
    on(video, "waiting seeking", () => this.busy());
    on(video, "seeked canplay", () => this.settle());
    on(video, "ended", () => {
      this.set("ended");
      this.tell();
      this.offerNext();
    });
    on(video, "timeupdate", () => {
      this.settle();
      this.paint();
      if (Math.abs(video.currentTime - this.toldAt) > 5) this.tell();
      if (this.repairs && !video.paused && performance.now() > this.repairedAt + 20_000) this.repairs = 0;
    });
    on(video, "progress durationchange", () => this.paint());
    on(video, "volumechange", () => this.paintSound());
    on(video, "ratechange", () => { if (this.open === "settings") this.draw("settings"); });
    on(video, "error", () => { if (video.error && !this.stream) this.trouble(); });
    on(video, "contextmenu", (event: Event) => event.preventDefault());
    // iPhones show films full screen in their own player, where our subtitles cannot be drawn.
    on(video, "webkitbeginfullscreen", () => { if (this.track) this.track.mode = "showing"; });
    on(video, "webkitendfullscreen", () => { if (this.track) this.track.mode = "hidden"; });
    on(video, "webkitplaybacktargetavailabilitychanged", (event: Event & { availability?: string }) => { ui.airplay.hidden = event.availability !== "available"; });

    on(ui.play, "click", () => this.toggle());
    on(ui.gate, "click", () => this.play());
    on(ui.again, "click", () => this.retry());
    on(ui.mute, "click", () => this.mute());
    on(ui.volume, "input", () => this.setVolume(Number(ui.volume.value)));
    on(ui.full, "click", () => this.fullscreen());
    on(ui.pip, "click", () => void (document.pictureInPictureElement ? document.exitPictureInPicture() : video.requestPictureInPicture()).catch(() => null));
    on(ui.airplay, "click", () => (video as HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void }).webkitShowPlaybackTargetPicker?.());
    for (const name of ["captions", "settings", "episodes", "keys"] as const) on(ui[name], "click", () => (this.open === name ? this.closePanel(true) : this.showPanel(name, ui[name])));

    const paintFull = () => {
      const full = document.fullscreenElement === this.host;
      this.label(ui.full, full ? "Leave full screen" : "Full screen", full ? "corners-in" : "corners-out", false);
      if (!full) try { screen.orientation?.unlock?.(); } catch { /* only phones can turn */ }
    };
    on(document, "fullscreenchange", paintFull);
    paintFull();

    this.listenToLine(on);

    // A mouse shows the controls by moving; a finger by touching.
    on(root, "pointermove pointerdown", (event: PointerEvent) => {
      // After a touch, "hover" stays on whatever was touched last, so it says nothing.
      this.mouse = event.pointerType !== "touch";
      if (this.mouse) this.wake();
    });
    on(root, "pointerleave", (event: PointerEvent) => { if (event.pointerType !== "touch") this.sleepSoon(700); });
    on(root, "focusin", () => this.wake());
    // A press beside an open panel only closes it. The film goes on as it was.
    let dismissing = false;
    on(root, "pointerdown", (event: PointerEvent) => {
      dismissing = Boolean(this.open && !ui.panel.contains(event.target as Node) && !(event.target as Element).closest("[aria-expanded]"));
      if (dismissing) this.closePanel(false);
    });
    const stage = [video, root.querySelector(".pp-shade")!, ui.cues];
    let touched = false;
    for (const surface of stage) {
      on(surface, "pointerup", (event: PointerEvent) => {
        touched = event.pointerType === "touch";
        if (touched && !dismissing) this.tap(event);
      });
      on(surface, "click", () => { if (!touched && !dismissing && this.started) this.toggle(); });
      on(surface, "dblclick", () => { if (!touched) this.fullscreen(); });
    }

    on(this.options.pageKeys ? document : root, "keydown", (event: KeyboardEvent) => this.key(event), { capture: this.options.pageKeys });
    on(window, "pagehide", () => this.tell());
    on(window, "online", () => { if (this.root.dataset.state === "failed") this.retry(); });
  }

  private listenToLine(on: <T extends EventTarget>(target: T, names: string, listener: (event: never) => void) => void): void {
    const { line, bubble, shot, bubbleTime } = this.ui;
    const at = (event: PointerEvent) => {
      const box = line.getBoundingClientRect();
      return within((event.clientX - box.left) / box.width, 0, 1) * this.length();
    };
    const preview = (seconds: number) => {
      const share = this.length() ? seconds / this.length() : 0;
      bubbleTime.textContent = clock(seconds);
      const board = this.options.storyboard;
      if (board && !shot.style.backgroundImage) {
        shot.hidden = false;
        shot.style.aspectRatio = `${board.width} / ${board.height}`;
        shot.style.backgroundImage = `url("${board.src}")`;
        shot.style.backgroundSize = `${board.columns * 100}% ${Math.ceil(board.count / board.columns) * 100}%`;
      }
      if (board) {
        const n = within(Math.floor(seconds / board.every), 0, board.count - 1);
        const rows = Math.ceil(board.count / board.columns);
        shot.style.backgroundPosition = `${board.columns > 1 ? ((n % board.columns) / (board.columns - 1)) * 100 : 0}% ${rows > 1 ? (Math.floor(n / board.columns) / (rows - 1)) * 100 : 0}%`;
      }
      // Keep the picture inside the player at both ends.
      const [width, half] = [line.clientWidth, bubble.offsetWidth / 2];
      bubble.style.left = `${within(share * width, half, Math.max(half, width - half))}px`;
    };
    on(line, "pointerenter pointermove", (event: PointerEvent) => {
      if (!this.length() || (event.pointerType === "touch" && !this.scrubbing)) return;
      line.toggleAttribute("data-looking", true);
      const seconds = at(event);
      preview(seconds);
      if (this.scrubbing) this.paintLine(seconds);
    });
    on(line, "pointerleave", () => { if (!this.scrubbing) line.removeAttribute("data-looking"); });
    on(line, "pointerdown", (event: PointerEvent) => {
      if (!this.length() || event.button > 0) return;
      event.preventDefault();
      line.setPointerCapture(event.pointerId);
      line.focus({ preventScroll: true });
      this.scrubbing = true;
      line.toggleAttribute("data-looking", true);
      preview(at(event));
      this.paintLine(at(event));
    });
    // The film jumps once, when the finger lifts, not at every point it passes.
    on(line, "pointerup", (event: PointerEvent) => {
      if (!this.scrubbing) return;
      this.scrubbing = false;
      line.removeAttribute("data-looking");
      this.seek(at(event));
      this.wake();
    });
    on(line, "pointercancel", () => {
      this.scrubbing = false;
      line.removeAttribute("data-looking");
      this.paint();
    });
  }

  /* ---------- loading and repairing ---------- */

  private async load(at: number, again: boolean): Promise<void> {
    const run = ++this.run;
    this.wantAt = at;
    let address: string;
    try {
      address = await this.options.source(again);
    } catch (error) {
      if (run !== this.run) return;
      this.drop(); // Refused. Not even a still picture may stay behind.
      this.fail(error instanceof Error ? error.message : "The video did not load.");
      return;
    }
    if (run !== this.run) return;
    this.drop();
    if (this.options.kind === "hls" && this.options.hls) {
      const Hls = await this.options.hls().catch(() => null);
      if (run !== this.run) return;
      if (Hls?.isSupported()) {
        this.attach(Hls, address);
        return;
      }
    }
    this.video.src = address;
    this.video.load();
  }

  private attach(Hls: HlsLibrary, address: string): void {
    const stream = new Hls({ startPosition: this.wantAt > 0 ? this.wantAt : -1 });
    this.stream = stream;
    stream.on(Hls.Events.MANIFEST_PARSED, () => { if (this.open === "settings") this.draw("settings"); });
    let recovered = false;
    stream.on(Hls.Events.ERROR, (_, problem) => {
      if (!problem.fatal) return;
      if (problem.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
        recovered = true;
        stream.recoverMediaError();
      } else this.trouble();
    });
    stream.loadSource(address);
    stream.attachMedia(this.video);
  }

  private drop(): void {
    this.stream?.destroy();
    this.stream = null;
    if (this.video.hasAttribute("src")) {
      this.video.removeAttribute("src");
      this.video.load();
    }
  }

  /** Addresses run out and connections drop. Try quietly from the same place before bothering anyone. */
  private trouble(): void {
    const at = this.video.currentTime || this.wantAt;
    const wait = REPAIRS[this.repairs];
    if (wait === undefined) {
      this.options.onFailure?.();
      this.fail(navigator.onLine ? "The video stopped loading. Try again in a moment." : "You are offline. The film continues when the connection is back.");
      this.wantAt = at;
      return;
    }
    this.repairs++;
    this.repairedAt = performance.now();
    this.busy();
    this.after("repair", wait, () => void this.load(at, true));
  }

  private retry(): void {
    this.repairs = 0;
    this.wantPlay = true;
    this.set("loading");
    void this.load(this.video.currentTime || this.wantAt, true);
  }

  private fail(message: string): void {
    this.calm();
    this.set("failed");
    this.ui.troubleText.textContent = message;
    this.ui.trouble.hidden = false;
    this.ui.again.focus({ preventScroll: true });
  }

  /* ---------- state on screen ---------- */

  private set(state: "loading" | "ready" | "playing" | "paused" | "ended" | "failed"): void {
    this.root.dataset.state = state;
    if (state !== "failed") this.ui.trouble.hidden = true;
    const playing = state === "playing";
    this.label(this.ui.play, playing ? "Pause" : state === "ended" ? "Watch again" : "Play", playing ? "pause" : state === "ended" ? "arrow-counter-clockwise" : "play");
    this.ui.gate.hidden = !(state === "ready" || (state === "ended" && !this.options.next));
    this.ui.gate.replaceChildren(icon(state === "ended" ? "arrow-counter-clockwise" : "play"));
    this.ui.gate.setAttribute("aria-label", state === "ended" ? "Watch again" : `Play ${this.options.title}`);
    if (playing) this.sleepSoon();
    else this.wake();
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }

  private busy(): void {
    // Most waits are too short to be worth a spinner.
    this.timers.busy ??= setTimeout(() => this.root.toggleAttribute("data-busy", true), 350);
  }

  private settle(): void {
    if (!this.video.seeking && this.video.readyState >= 3) this.calm();
  }

  private calm(): void {
    clearTimeout(this.timers.busy);
    this.timers.busy = undefined;
    this.root.removeAttribute("data-busy");
  }

  private paint(): void {
    const length = this.length();
    if (!length) return; // Between two addresses. Keep showing where we were.
    if (!this.scrubbing) this.paintLine(this.video.currentTime);
    this.ui.length.textContent = clock(length);
    const { buffered, currentTime } = this.video;
    let end = 0;
    for (let n = 0; n < buffered.length; n++) if (buffered.start(n) <= currentTime + 0.5) end = Math.max(end, buffered.end(n));
    this.ui.loaded.style.width = `${length ? within(end / length, 0, 1) * 100 : 0}%`;
  }

  private paintLine(seconds: number): void {
    const { ui } = this;
    const length = this.length();
    const share = `${length ? within(seconds / length, 0, 1) * 100 : 0}%`;
    ui.played.style.width = share;
    ui.knob.style.left = share;
    ui.now.textContent = clock(seconds);
    ui.line.setAttribute("aria-valuemax", String(Math.floor(length)));
    ui.line.setAttribute("aria-valuenow", String(Math.floor(seconds)));
    ui.line.setAttribute("aria-valuetext", `${spoken(seconds)} of ${spoken(length)}`);
  }

  private paintSound(): void {
    const { volume, muted } = this.video;
    const silent = muted || volume === 0;
    this.ui.volume.value = String(silent ? 0 : volume);
    this.ui.volume.style.setProperty("--pp-level", `${(silent ? 0 : volume) * 100}%`);
    this.label(this.ui.mute, silent ? "Turn the sound on" : "Turn the sound off", silent ? "speaker-x" : volume < 0.5 ? "speaker-low" : "speaker-high");
  }

  private wake(): void {
    this.root.removeAttribute("data-idle");
    this.sleepSoon();
  }

  private sleepSoon(wait = HIDE_AFTER): void {
    this.after("idle", wait, () => {
      if (this.root.dataset.state === "playing" && !this.open && !this.scrubbing && !(this.mouse && this.ui.bar.matches(":hover"))) this.root.toggleAttribute("data-idle", true);
    });
  }

  /** Shown near the bottom for a while: what just happened, sometimes with one thing to do about it. */
  private tellResumed(): void {
    const again = make("button", { type: "button" }, "Start over");
    again.addEventListener("click", () => {
      this.seek(0);
      this.ui.note.replaceChildren();
    });
    this.ui.note.replaceChildren(make("span", {}, `Continuing from ${clock(this.wantAt)}`), again);
    this.after("note", 8000, () => this.ui.note.replaceChildren());
  }

  private flash(side: -1 | 0 | 1, text: string): void {
    this.ui.flash.dataset.side = String(side);
    this.ui.flash.textContent = text;
    this.ui.flash.removeAttribute("data-on");
    void this.ui.flash.offsetWidth; // restart the fade
    this.ui.flash.toggleAttribute("data-on", true);
  }

  private label(button: HTMLButtonElement, text: string, image: string, fill = true): void {
    if (button.getAttribute("aria-label") === text) return;
    button.setAttribute("aria-label", text);
    button.title = text;
    button.replaceChildren(icon(image, fill));
  }

  /* ---------- actions ---------- */

  private jump(by: number): void {
    if (!this.started) return;
    this.seek((this.length() ? this.video.currentTime : this.wantAt) + by);
    this.flash(by < 0 ? -1 : 1, `${Math.abs(by)} seconds ${by < 0 ? "back" : "forward"}`);
    this.wake();
  }

  private mute(): void {
    const silent = this.video.muted || this.video.volume === 0;
    this.video.muted = !silent;
    if (silent && this.video.volume === 0) this.video.volume = 0.5;
    this.saved.muted = this.video.muted;
    this.keep();
  }

  private setVolume(level: number): void {
    this.video.volume = within(level, 0, 1);
    this.video.muted = level <= 0;
    Object.assign(this.saved, { volume: this.video.volume || this.saved.volume, muted: this.video.muted });
    this.keep();
  }

  private fullscreen(): void {
    const video = this.video as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => null);
    else if (this.host.requestFullscreen) {
      this.host.requestFullscreen().then(
        () => { if (matchMedia("(pointer: coarse)").matches && video.videoWidth > video.videoHeight) void (screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> }).lock?.("landscape").catch(() => null); },
        () => video.webkitEnterFullscreen?.(),
      );
    } else video.webkitEnterFullscreen?.();
  }

  private tap(event: PointerEvent): void {
    const box = this.root.getBoundingClientRect();
    const third = (event.clientX - box.left) / box.width;
    const side = third < 1 / 3 ? -1 : third > 2 / 3 ? 1 : 0;
    const double = event.timeStamp - this.lastTap.at < 320 && this.lastTap.side === side;
    this.lastTap = { at: event.timeStamp, side };
    if (!this.started) return;
    if (double && side) {
      clearTimeout(this.timers.tap);
      this.jump(side * STEP);
      return;
    }
    // Wait a moment: this may be the first half of a double tap.
    const hidden = this.root.hasAttribute("data-idle");
    this.after("tap", 330, () => {
      if (hidden) this.wake();
      else if (side === 0) this.toggle();
      else if (this.root.dataset.state === "playing") this.root.toggleAttribute("data-idle", true);
    });
    if (hidden) this.wake();
  }

  private key(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    const inside = this.root.contains(target);
    if (event.key === "Escape" && this.open) {
      event.stopPropagation();
      event.preventDefault();
      this.closePanel(true);
      return;
    }
    // Somewhere else on the page, or choosing in a list: those keys belong to that control.
    if (!inside && target.closest("input, textarea, select, button, a, [contenteditable]")) return;
    if (this.ui.panel.contains(target) || (target.matches("input") && event.key.startsWith("Arrow"))) return;
    const onButton = target.matches("button, a");
    const act = ((): (() => void) | null => {
      switch (event.key) {
        case " ": return onButton ? null : () => this.toggle();
        case "k": case "K": return () => this.toggle();
        case "ArrowLeft": case "j": case "J": return () => this.jump(-STEP);
        case "ArrowRight": case "l": case "L": return () => this.jump(STEP);
        case "PageDown": return () => this.jump(-60);
        case "PageUp": return () => this.jump(60);
        case "Home": return () => this.seek(0);
        case "End": return target === this.ui.line ? () => this.seek(this.length()) : null;
        case "ArrowUp": return () => { this.setVolume(this.video.volume + 0.1); this.flash(0, `Volume ${Math.round(this.video.volume * 100)}%`); };
        case "ArrowDown": return () => { this.setVolume(this.video.volume - 0.1); this.flash(0, `Volume ${Math.round(this.video.volume * 100)}%`); };
        case "m": case "M": return () => this.mute();
        case "f": case "F": return () => this.fullscreen();
        case "c": case "C": return this.options.tracks?.length ? () => this.toggleCaptions() : null;
        case "n": case "N": return this.options.next ? () => this.goNext() : null;
        case "?": return () => this.showPanel("keys", this.ui.keys);
        default: return /^[0-9]$/.test(event.key) ? () => this.seek((this.length() * Number(event.key)) / 10) : null;
      }
    })();
    if (!act) return;
    event.preventDefault();
    act();
    this.wake();
  }

  /* ---------- subtitles ---------- */

  private toggleCaptions(): void {
    const usual = this.options.tracks?.find((track) => track.default) ?? this.options.tracks?.[0];
    const last = this.options.tracks?.find((track) => this.captionKey(track) === this.saved.caption);
    const next = this.track ? null : (last ?? usual ?? null);
    this.choose(next);
    this.flash(0, next ? next.label : "Subtitles off");
  }

  private captionKey = (track: PlayerTrack) => `${track.language}:${track.kind}`;

  private choose(wanted: PlayerTrack | null, keep = true): void {
    if (this.track) this.track.oncuechange = null;
    this.track = null;
    for (const track of Array.from(this.video.textTracks)) {
      const mine = wanted !== null && track.id === `pp-track-${wanted.id}`;
      track.mode = mine ? "hidden" : "disabled";
      if (mine) {
        this.track = track;
        track.oncuechange = () => this.cues();
      }
    }
    if (keep) {
      this.saved.caption = wanted ? this.captionKey(wanted) : "off";
      this.keep();
    }
    this.ui.captions.toggleAttribute("data-on", Boolean(wanted));
    this.cues();
    if (this.open === "captions") this.draw("captions");
  }

  private cues(): void {
    const lines: HTMLElement[] = [];
    let top = false;
    for (const cue of Array.from(this.track?.activeCues ?? []) as VTTCue[]) {
      top ||= typeof cue.line === "number" && (cue.snapToLines ? cue.line >= 0 && cue.line < 4 : cue.line < 50);
      lines.push(make("p", {}, make("span", {}, cue.getCueAsHTML())));
    }
    this.ui.cues.toggleAttribute("data-top", top);
    this.ui.cues.replaceChildren(...lines);
  }

  /* ---------- panels ---------- */

  private showPanel(name: Panel, from: HTMLElement): void {
    if (this.open) this.ui[this.open].setAttribute("aria-expanded", "false");
    this.open = name;
    this.opener = from;
    this.ui[name].setAttribute("aria-expanded", "true");
    this.draw(name);
    this.ui.panel.hidden = false;
    this.wake();
    (this.ui.panel.querySelector<HTMLElement>("input:checked, [aria-current], button:not(.pp-close)") ?? this.ui.panel.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
  }

  private closePanel(returnFocus: boolean): void {
    if (!this.open) return;
    this.ui[this.open].setAttribute("aria-expanded", "false");
    this.open = null;
    this.ui.panel.hidden = true;
    if (returnFocus) this.opener?.focus({ preventScroll: true });
    this.wake();
  }

  private draw(name: Panel): void {
    const { panel } = this.ui;
    const focused = (document.activeElement as HTMLInputElement | null)?.closest?.(".pp-panel") ? (document.activeElement as HTMLInputElement).id : "";
    const titles: Record<Panel, string> = { captions: "Subtitles", settings: (this.stream?.levels.length ?? 0) > 1 ? "Speed and quality" : "Playback speed", episodes: "Episodes", keys: "Keyboard shortcuts" };
    const close = make("button", { type: "button", class: "pp-close", "aria-label": "Close" }, icon("x", false));
    close.addEventListener("click", () => this.closePanel(true));
    panel.setAttribute("aria-label", titles[name]);
    panel.dataset.panel = name;
    const body: Node[] = [];

    if (name === "captions") {
      const tracks = this.options.tracks ?? [];
      const now = this.track ? this.track.id.slice("pp-track-".length) : "off";
      body.push(this.group("captions", null, [["off", "Off"], ...tracks.map((track) => [String(track.id), track.label] as [string, string])], now, (value) => this.choose(tracks.find((track) => String(track.id) === value) ?? null)));
      body.push(this.group("size", "Text size", SIZES, this.saved.size, (value) => this.look("size", value), true), this.group("back", "Behind the text", BACKS, this.saved.back, (value) => this.look("back", value), true));
    } else if (name === "settings") {
      const levels = this.stream?.levels ?? [];
      body.push(this.group("speed", levels.length > 1 ? "Speed" : null, SPEEDS.map((speed) => [String(speed), speed === 1 ? "Normal" : `${speed}×`] as [string, string]), String(this.video.playbackRate), (value) => { this.video.playbackRate = Number(value); }, true));
      if (levels.length > 1) {
        const choices = levels.map((level, n) => [String(n), level.height ? `${level.height}p` : `${Math.round(level.bitrate / 1000)} kbps`] as [string, string]).reverse();
        body.push(this.group("quality", "Quality", [["-1", "Automatic"], ...choices], this.stream!.autoLevelEnabled ? "-1" : String(this.stream!.currentLevel), (value) => { if (this.stream) this.stream.nextLevel = Number(value); }, true));
      }
    } else if (name === "episodes") {
      const list = make("ul", { class: "pp-list" });
      let group: string | undefined;
      for (const episode of this.options.episodes ?? []) {
        if (episode.group && episode.group !== group) list.append(make("li", { class: "pp-group" }, (group = episode.group)));
        const button = make("button", { type: "button", "aria-current": episode.current ? "true" : undefined }, make("span", {}, episode.title), episode.note && make("small", {}, episode.current ? "Playing now" : episode.note));
        button.addEventListener("click", () => (episode.current ? this.closePanel(true) : this.leave(() => this.options.onEpisode?.(episode.id))));
        list.append(make("li", {}, button));
      }
      body.push(list);
    } else {
      body.push(make("dl", { class: "pp-keys-list" }, ...KEYS.filter(([key]) => (key !== "N" || this.options.next) && (key !== "C" || this.options.tracks?.length)).map(([key, what]) => make("div", {}, make("dt", {}, key), make("dd", {}, what)))));
    }
    panel.replaceChildren(make("div", { class: "pp-panel-head" }, make("h2", {}, titles[name]), close), ...body);
    if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
  }

  /** A real set of radio buttons, so arrow keys and screen readers already know what to do. */
  private group(name: string, title: string | null, choices: readonly (readonly [string, string])[], now: string, pick: (value: string) => void, small = false): HTMLFieldSetElement {
    return make("fieldset", { class: small ? "pp-chips" : "pp-choices" }, title && make("legend", {}, title), make("div", {}, ...choices.map(([value, label]) => {
      const input = make("input", { type: "radio", name: `pp-${name}`, id: `pp-${name}-${value}`, value, checked: value === now });
      input.addEventListener("change", () => pick(value));
      return make("label", {}, input, make("span", {}, label));
    })));
  }

  private look(what: "size" | "back", value: string): void {
    this.saved[what] = value;
    this.keep();
    this.applyLook();
  }

  /* ---------- the end ---------- */

  private offerNext(): void {
    const { next } = this.options;
    if (!next) return;
    let left = 10;
    const count = make("span", {}, String(left));
    const now = make("button", { type: "button", class: "pp-paper-button" }, "Play now");
    const stay = make("button", { type: "button", class: "pp-quiet-button" }, "Not now");
    now.addEventListener("click", () => this.goNext());
    stay.addEventListener("click", () => {
      this.hideNext();
      this.ui.gate.hidden = false;
      this.ui.gate.focus();
    });
    this.ui.next.replaceChildren(make("p", {}, "Next episode in ", count), make("h2", {}, next.title), make("div", {}, now, stay));
    this.ui.next.hidden = false;
    now.focus({ preventScroll: true });
    const tick = () => {
      left--;
      count.textContent = String(left);
      if (left <= 0) this.goNext();
      else this.after("next", 1000, tick);
    };
    this.after("next", 1000, tick);
  }

  private goNext = () => this.leave(() => this.options.onNext?.());

  /** The page is about to put another episode here. */
  private leave(go: () => void): void {
    this.tell();
    this.hideNext();
    this.closePanel(false);
    this.pause();
    this.set("loading");
    go();
  }

  private hideNext(): void {
    clearTimeout(this.timers.next);
    this.ui.next.hidden = true;
  }

  /* ---------- small things ---------- */

  private length = () => (Number.isFinite(this.video.duration) ? this.video.duration : 0);

  private tell(): void {
    if (!this.started || !this.length()) return;
    this.toldAt = this.video.currentTime;
    this.options.onTime?.(this.video.currentTime, this.length());
  }

  private after(name: string, wait: number, what: () => void): void {
    clearTimeout(this.timers[name]);
    this.timers[name] = setTimeout(what, wait);
  }

  /** Lets headphones, keyboards and the lock screen control the film. */
  private session(): void {
    if (!("mediaSession" in navigator)) return;
    const { title, subtitle, poster, next } = this.options;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: subtitle ?? "PactCinema", artwork: poster ? [{ src: poster }] : [] });
    const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", () => this.play()], ["pause", () => this.pause()], ["seekbackward", () => this.jump(-STEP)], ["seekforward", () => this.jump(STEP)],
      ["seekto", (details) => { if (details.seekTime !== undefined) this.seek(details.seekTime); }], ["nexttrack", next ? () => this.goNext() : null],
    ];
    for (const [action, handler] of actions) try { navigator.mediaSession.setActionHandler(action, handler); } catch { /* not every browser knows every action */ }
  }

  private recall(): void {
    try {
      Object.assign(this.saved, JSON.parse(localStorage.getItem("pact-player") ?? "{}"));
    } catch { /* private windows keep nothing */ }
  }

  private keep(): void {
    try {
      localStorage.setItem("pact-player", JSON.stringify(this.saved));
    } catch { /* private windows keep nothing */ }
  }

  private applySaved(): void {
    this.video.volume = within(Number(this.saved.volume) || 1, 0, 1);
    this.video.muted = Boolean(this.saved.muted);
    this.paintSound();
    this.applyLook();
    const tracks = this.options.tracks ?? [];
    const choice = this.saved.caption === "off" ? null : (tracks.find((track) => this.captionKey(track) === this.saved.caption) ?? tracks.find((track) => track.default) ?? null);
    this.choose(choice, false);
  }

  private applyLook(): void {
    this.ui.cues.dataset.size = this.saved.size;
    this.ui.cues.dataset.back = this.saved.back;
  }
}

/** YouTube and Vimeo play in their own frame, with tracking turned down as far as they allow. */
export function embedAddress(kind: string, address: string): string | null {
  const id = kind === "youtube" ? /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(address)?.[1] : /vimeo\.com\/(?:video\/)?(\d+)/.exec(address)?.[1];
  if (!id) return null;
  return kind === "youtube" ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&autoplay=1` : `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1`;
}
