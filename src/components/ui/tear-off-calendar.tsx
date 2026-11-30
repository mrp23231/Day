"use client";
import * as React from "react";
import type { HTMLAttributes } from "react";
import { Check, ChevronLeft, ChevronRight, ChevronsDown, Pin, Plus, Trash2, X } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { intlLocales } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import styles from "./tear-off-calendar.module.css";

// Paper tearing adapted from the MIT 21st.dev component by Emir Albayrak.
// Decorative frames run only during direct interaction and stop at rest.
const STRIP = 30;
const TEAR_Y = STRIP + 6;
const STUB_H = TEAR_Y - STRIP + 8;
const NOTE_MAX = 84;
const pad2 = (n: number) => String(n).padStart(2, "0");
const keyOfDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fromKey = (key: string) => new Date(`${key}T12:00:00`);
const monthAt = (base: Date, index: number) => new Date(base.getFullYear(), base.getMonth() + index, 1);
const monthOffset = (from: Date, to: Date) => (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
const isDateKey = (key: string) => /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(fromKey(key).getTime()) && keyOfDate(fromKey(key)) === key;
export type NoteColor = "yellow" | "pink" | "mint" | "sky";
export interface CalendarNote { text: string; color?: NoteColor }
export type CalendarNotes = Record<string, CalendarNote>;
export interface TearOffCalendarHandle { cancelEdit: () => boolean }
export interface TearOffCalendarProps extends HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<TearOffCalendarHandle>;
  defaultMonth?: Date; today?: Date; notes?: CalendarNotes; defaultNotes?: CalendarNotes;
  onNotesChange?: (notes: CalendarNotes) => void;
  onNoteChange?: (date: string, note: CalendarNote | null) => boolean | void;
  onMonthChange?: (month: Date) => void; onTear?: (month: Date) => void;
  selectedDate?: string; onSelectDate?: (date: string) => void;
  onEditingChange?: (editing: boolean) => void;
  accent?: string; locale?: string; weekStartsOn?: 0 | 1;
  fontFamily?: string; noteFontFamily?: string; loadNoteFont?: boolean;
}

type Side = "r" | "l";
type Pt = [number, number];
type Role = "top" | "under" | "falling";

/** Outline of one sheet: a ragged top edge (where it was ripped off) and straight sides */
function sheetOutline(w: number, h: number, seed: number) {
  let r = Math.abs(seed * 9301 + 49297) % 233280;
  const rand = () => {
    r = (r * 9301 + 49297) % 233280;
    return r / 233280;
  };
  const pts: Pt[] = [];
  for (let x = 0; x < w; x += 3 + rand() * 5) pts.push([x, TEAR_Y + rand() * 4.6]);
  pts.push([w, TEAR_Y + rand() * 4], [w, h], [0, h]);
  return pts;
}

/** The part of an outline to the right (or left) of a vertical line, as a clip-path */
function slab(outline: Pt[], x: number, right: boolean) {
  const out: Pt[] = [];
  const inside = (p: Pt) => (right ? p[0] >= x : p[0] <= x);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) out.push([x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])]);
  }
  return out.length > 2 ? `polygon(${out.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})` : "polygon(0 0,0 0,0 0)";
}

interface LayerHandle {
  /** Rips the sheet off by itself */
  tear: (fast?: boolean) => void;
}

interface LayerProps {
  idx: number;
  role: Role;
  /** Drop back onto the pad (the sheet was put back) */
  enter: boolean;
  /** Tug the sheet once to show it can be torn */
  hint: boolean;
  /** No tearing while a day is open */
  locked: boolean;
  /** A still copy of the sheet: it becomes the part that hangs loose and falls */
  loose: React.ReactNode;
  /** Shape of the paper that stays under the strip when this sheet goes */
  stubShape: string;
  onTorn: (idx: number) => void;
  onFallen: (idx: number) => void;
  children: React.ReactNode;
}

const SheetLayer = React.forwardRef<LayerHandle, LayerProps>(function SheetLayer({ idx, role, enter, hint, locked, loose, stubShape, onTorn, onFallen, children }, ref) {
  const wrap = React.useRef<HTMLDivElement>(null);
  const sheet = React.useRef<HTMLDivElement>(null);
  const flapWrap = React.useRef<HTMLDivElement>(null);
  const flap = React.useRef<HTMLDivElement>(null);
  const crease = React.useRef<HTMLSpanElement>(null);
  const tint = React.useRef<HTMLSpanElement>(null);
  const stub = React.useRef<HTMLDivElement>(null);
  const stubPaper = React.useRef<HTMLSpanElement>(null);
  const bits = React.useRef<HTMLDivElement>(null);
  const [enterOnce] = React.useState(enter);

  const live = React.useRef({ role, locked, stubShape, onTorn, onFallen });
  React.useLayoutEffect(() => { live.current = { role, locked, stubShape, onTorn, onFallen }; }, [role, locked, stubShape, onTorn, onFallen]);

  const createEngine = React.useCallback(() => {
    const s = {
      w: 0,
      h: 0,
      mode: "idle" as "idle" | "drag" | "back" | "finish" | "script" | "nudge" | "fall",
      side: "r" as Side,
      t: 0, // how much of the top edge is ripped, 0..1
      th: 0, // swing of the sheet in degrees
      tt: 0,
      hover: 0, // -1 left, 1 right
      hv: 0,
      gx: 0,
      gy: 0,
      px: 0,
      py: 0,
      decided: false,
      crumbAt: 0,
      raf: 0,
      last: 0,
      t0: 0,
      dur: 0,
      calm: false,
      outline: [] as Pt[],
      t0g: 0,
      d1: 30,
      track: [] as Array<[number, number, number]>,
      downX: 0,
      downY: 0,
      fx: 0,
      fy: 0,
      fvx: 0,
      fvy: 0,
      fth: 0,
      fom: 0,
      ft: 0,
    };
    const sign = () => (s.side === "r" ? 1 : -1);
    const pivotX = (t: number) => (s.side === "r" ? s.w * (1 - t) : s.w * t);
    const reach = () => Math.max(150, Math.min(260, Math.hypot(s.w, s.h) * 0.36));

    const begin = (side: Side) => {
      s.side = side;
      s.crumbAt = pivotX(0);
      if (stubPaper.current) stubPaper.current.style.clipPath = live.current.stubShape;
    };
    const crumbs = () => {
      const x = pivotX(s.t);
      const host = bits.current;
      if (Math.abs(x - s.crumbAt) < 24 || !host || s.calm) return;
      s.crumbAt = x;
      for (let i = 0; i < 2; i++) {
        const bit = document.createElement("span");
        bit.className = "toc-crumb bg-card";
        bit.style.cssText = `--s:${(1.6 + Math.random() * 2.8).toFixed(1)}px;--x0:${x.toFixed(1)}px;--y0:${TEAR_Y + 1}px;--x1:${(x + (Math.random() - 0.5) * 54).toFixed(1)}px;--y1:${(TEAR_Y + 34 + Math.random() * 70).toFixed(1)}px;--r:${((Math.random() - 0.5) * 620).toFixed(0)}deg;--d:${(0.5 + Math.random() * 0.5).toFixed(2)}s`;
        bit.addEventListener("animationend", () => bit.remove());
        host.appendChild(bit);
      }
    };
    const apply = () => {
      const fixed = sheet.current;
      const fw = flapWrap.current;
      const fl = flap.current;
      const cr = crease.current;
      const st = stub.current;
      if (!fixed || !fw || !fl || !cr || !st || !s.w || s.mode === "fall") return;
      const ripped = s.t > 0.0005;
      const side: Side = ripped ? s.side : s.hv >= 0 ? "r" : "l";
      const t = Math.max(s.t, Math.abs(s.hv) * 0.05);
      if (t < 0.0005) {
        fixed.style.clipPath = "";
        fw.style.visibility = "hidden";
        st.style.display = "none";
        return;
      }
      const right = side === "r";
      const x = right ? s.w * (1 - t) : s.w * t;
      const angle = ripped ? s.th : s.hv * 3.2;
      const lift = Math.min(1, 0.25 + t * 1.2);
      // the part that is still attached stays where it is
      fixed.style.clipPath = right ? `inset(0 ${(s.w - x).toFixed(1)}px 0 0)` : `inset(0 0 0 ${x.toFixed(1)}px)`;
      // the loose part hangs from the point where the tear has got to
      fw.style.visibility = "visible";
      fw.style.filter = `drop-shadow(${(right ? -5 : 5) * lift}px ${(4 + 9 * lift).toFixed(1)}px ${(5 + 15 * lift).toFixed(1)}px rgba(0,0,0,${(0.14 + 0.2 * lift).toFixed(2)}))`;
      fl.style.clipPath = slab(s.outline, x, right);
      fl.style.transformOrigin = `${x.toFixed(1)}px ${TEAR_Y}px`;
      fl.style.transform = `perspective(1500px) rotate(${angle.toFixed(3)}deg) rotateY(${((right ? -1 : 1) * 9 * lift).toFixed(2)}deg)`;
      if (tint.current) tint.current.style.opacity = (0.05 * lift).toFixed(3);
      cr.style.left = `${(right ? x : x - 54).toFixed(1)}px`;
      cr.style.background = `linear-gradient(to ${right ? "right" : "left"}, rgba(0,0,0,${(0.2 * lift).toFixed(2)}), rgba(0,0,0,0))`;
      if (ripped) {
        st.style.display = "block";
        st.style.clipPath = right ? `inset(-2px 0 -8px ${x.toFixed(1)}px)` : `inset(-2px ${(s.w - x).toFixed(1)}px -8px 0)`;
      } else {
        st.style.display = "none";
      }
    };
    const detach = () => {
      s.t = 1;
      apply();
      // same pose, now turning around the middle of the sheet
      const a = (s.th * Math.PI) / 180;
      const dx = pivotX(1) - s.w / 2;
      const dy = TEAR_Y - s.h / 2;
      s.fx = dx - (dx * Math.cos(a) - dy * Math.sin(a));
      s.fy = dy - (dx * Math.sin(a) + dy * Math.cos(a));
      s.fth = s.th;
      const first = s.track[0];
      const lastSample = s.track[s.track.length - 1];
      const span = first && lastSample ? Math.max(16, lastSample[0] - first[0]) : 0;
      const vx = span ? ((lastSample[1] - first[1]) / span) * 1000 : 0;
      const vy = span ? ((lastSample[2] - first[2]) / span) * 1000 : 0;
      s.fvx = -sign() * 80 + Math.max(-280, Math.min(280, vx * 0.3));
      s.fvy = 30 + Math.max(-120, Math.min(320, vy * 0.3));
      s.fom = sign() * 55;
      s.ft = 0;
      s.mode = "fall";
      if (sheet.current) sheet.current.style.visibility = "hidden";
      if (flap.current) flap.current.style.transformOrigin = "50% 50%";
      if (crease.current) crease.current.style.background = "none";
      live.current.onTorn(idx);
    };
    const frame = (now: number) => {
      const dt = Math.min(0.034, Math.max(0.001, (now - s.last) / 1000));
      s.last = now;
      let again = true;
      if (s.mode === "drag") {
        const d = Math.hypot(s.px - s.gx, s.py - s.gy);
        if (!s.decided && d > 8) {
          s.decided = true;
          begin(s.gx > s.w / 2 ? "r" : "l");
          // the tear first runs up to the hand, then follows it
          const share = Math.min(0.62, (s.side === "r" ? s.w - s.gx : s.gx) / s.w);
          s.t0g = share + 0.06;
          s.d1 = 26 + 70 * share;
        }
        const pull = Math.max(0, d - 8);
        s.tt = s.decided ? Math.min(1, s.t0g * Math.min(1, pull / s.d1) + Math.max(0, pull - s.d1) / reach()) : 0;
        const ox = pivotX(s.tt);
        let dir = ((Math.atan2(s.py - TEAR_Y, s.px - ox) - Math.atan2(s.gy - TEAR_Y, s.gx - ox)) * 180) / Math.PI;
        if (dir > 180) dir -= 360;
        if (dir < -180) dir += 360;
        const want = sign() * Math.min(38, Math.max(4 + 10 * s.tt, sign() * dir * 0.9 + 9 * s.tt));
        const k = Math.min(1, dt * 24);
        s.t += (s.tt - s.t) * k;
        s.th += (want - s.th) * k;
        s.hv += (0 - s.hv) * k;
        crumbs();
        if (s.t > 0.985) detach();
      } else if (s.mode === "back") {
        const k = Math.min(1, dt * 13);
        s.t += (0 - s.t) * k;
        s.th += (0 - s.th) * k;
        s.hv += (s.hover - s.hv) * Math.min(1, dt * 10);
        if (s.t < 0.002 && Math.abs(s.th) < 0.05) {
          s.t = 0;
          s.th = 0;
          s.mode = "idle";
        }
      } else if (s.mode === "finish") {
        s.t = Math.min(1, s.t + dt * (2 + 5.5 * s.t));
        s.th += (sign() * (14 + 12 * s.t) - s.th) * Math.min(1, dt * 12);
        s.hv += (0 - s.hv) * Math.min(1, dt * 20);
        crumbs();
        if (s.t >= 1) detach();
      } else if (s.mode === "script") {
        const p = Math.min(1, (now - s.t0) / s.dur);
        const e = p * p * (3 - 2 * p);
        s.t = e;
        s.th = sign() * (6 + 18 * e) * Math.min(1, p * 4);
        s.hv = 0;
        crumbs();
        if (p >= 1) detach();
      } else if (s.mode === "nudge") {
        const p = Math.min(1, (now - s.t0) / s.dur);
        const e = Math.pow(Math.sin(p * Math.PI), 2);
        s.t = 0.2 * e;
        s.th = sign() * 9 * e;
        if (p >= 1) {
          s.t = 0;
          s.th = 0;
          s.mode = "idle";
        }
      } else if (s.mode === "idle") {
        s.hv += (s.hover - s.hv) * Math.min(1, dt * 10);
        if (Math.abs(s.hover - s.hv) < 0.004) {
          s.hv = s.hover;
          again = false;
        }
      }
      if (s.mode === "fall") {
        s.ft += dt;
        s.fvy += 2500 * dt;
        s.fx += s.fvx * dt;
        s.fy += s.fvy * dt;
        s.fth += s.fom * dt;
        const flutter = Math.sin(s.ft * 11) * 14 * Math.min(1, s.ft * 2.4);
        const el = flap.current;
        if (el) {
          el.style.transform = `perspective(1100px) translate(${s.fx.toFixed(1)}px,${s.fy.toFixed(1)}px) rotate(${s.fth.toFixed(2)}deg) rotateX(${flutter.toFixed(2)}deg)`;
          el.style.opacity = s.ft < 0.44 ? "1" : String(Math.max(0, 1 - (s.ft - 0.44) / 0.4));
        }
        if (s.ft > 0.86) {
          s.raf = 0;
          live.current.onFallen(idx);
          return;
        }
      } else {
        apply();
      }
      s.raf = again ? requestAnimationFrame(frame) : 0;
    };
    const run = () => {
      if (s.raf) return;
      s.last = performance.now();
      s.raf = requestAnimationFrame(frame);
    };
    const reset = () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.mode = "idle";
      s.t = 0;
      s.th = 0;
      s.hv = 0;
      s.hover = 0;
      if (sheet.current) {
        sheet.current.style.visibility = "";
        sheet.current.style.clipPath = "";
      }
      if (flap.current) {
        flap.current.style.opacity = "";
        flap.current.style.transform = "";
      }
      if (flapWrap.current) flapWrap.current.style.visibility = "hidden";
      if (stub.current) stub.current.style.display = "none";
    };
    return { s, begin, apply, run, reset, reach };
  }, [idx]);

  const engine = React.useRef<ReturnType<typeof createEngine> | null>(null);
  React.useLayoutEffect(() => {
    engine.current = createEngine();
    return () => { engine.current?.reset(); engine.current = null; };
  }, [createEngine]);

  // size
  React.useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const { s } = engine.current!;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.calm = media.matches;
    const onMotionChange = () => {
      s.calm = media.matches;
      if (!s.calm) return;
      const finishing = s.mode === "script" || s.mode === "finish";
      const falling = s.mode === "fall";
      engine.current!.reset();
      if (finishing && live.current.role === "top") live.current.onTorn(idx);
      if (falling) live.current.onFallen(idx);
    };
    media.addEventListener("change", onMotionChange);
    const measure = () => {
      s.w = el.clientWidth;
      s.h = el.clientHeight;
      s.outline = sheetOutline(s.w, s.h, idx);
      engine.current!.apply();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      ro.disconnect();
      media.removeEventListener("change", onMotionChange);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [engine, idx]);

  // role changes
  React.useEffect(() => {
    const { s } = engine.current!;
    if (role === "falling") {
      // the engine starts the fall itself; this only covers a tear without animation
      if (s.mode !== "fall") onFallen(idx);
      return;
    }
    if (s.mode === "fall") engine.current!.reset();
    if (role === "under" || locked) {
      s.hover = 0;
      if (s.mode === "drag" || s.mode === "nudge") s.mode = "back";
      if (s.mode !== "idle" || s.hv !== 0) engine.current!.run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, locked, engine]);

  // one-time hint
  React.useEffect(() => {
    if (!hint) return;
    const { s } = engine.current!;
    const id = window.setTimeout(() => {
      if (live.current.role !== "top" || live.current.locked || s.mode !== "idle" || s.calm || !s.w) return;
      engine.current!.begin("r");
      s.t0 = performance.now();
      s.dur = 1150;
      s.mode = "nudge";
      engine.current!.run();
    }, 1100);
    return () => window.clearTimeout(id);
  }, [hint, engine]);

  React.useImperativeHandle(
    ref,
    () => ({
      tear(fast) {
        const { s } = engine.current!;
        if (live.current.role !== "top" || s.mode === "finish" || s.mode === "script" || s.mode === "fall") return;
        if (s.calm || !s.w) {
          live.current.onTorn(idx);
          return;
        }
        if (s.t < 0.01) engine.current!.begin("r");
        s.track = [];
        s.t0 = performance.now() - (fast ? 0 : s.t * 560);
        s.dur = fast ? 170 : 560;
        s.mode = "script";
        engine.current!.run();
      },
    }),
    [engine, idx],
  );

  const local = (e: React.PointerEvent): [number, number] => {
    const r = wrap.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const press = React.useRef({ id: -1, x: 0, y: 0, lx: 0, ly: 0, dragged: false });
  const onHover = (e: React.PointerEvent<HTMLDivElement>) => {
    const { s } = engine.current!;
    if (s.calm || live.current.role !== "top" || live.current.locked || s.mode !== "idle" || press.current.id !== -1 || e.pointerType === "touch") return;
    s.hover = local(e)[0] > s.w / 2 ? 1 : -1;
    engine.current!.run();
  };
  const onLeave = () => {
    if (engine.current!.s.calm) return;
    engine.current!.s.hover = 0;
    engine.current!.run();
  };
  // the sheet can be grabbed anywhere; a plain click still reaches the day under it
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const mode = engine.current!.s.mode;
    if (engine.current!.s.calm || (e.pointerType === "touch" && !(e.target as HTMLElement).closest(".toc-zone"))) return;
    press.current.dragged = false;
    if (role !== "top" || locked || mode === "finish" || mode === "script" || mode === "fall" || e.button > 0) return;
    const [lx, ly] = local(e);
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, lx, ly, dragged: false };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { s } = engine.current!;
    const p = press.current;
    if (p.id !== e.pointerId) return;
    if (s.mode !== "drag") {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6 || s.mode === "finish" || s.mode === "script" || s.mode === "fall") return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // scripted pointers cannot be captured; the drag still works
      }
      e.currentTarget.style.cursor = "grabbing";
      p.dragged = true;
      s.gx = p.lx;
      s.gy = p.ly;
      s.track = [[performance.now(), p.lx, p.ly]];
      s.decided = false;
      s.hover = 0;
      s.tt = 0;
      s.mode = "drag";
    }
    [s.px, s.py] = local(e);
    s.track.push([performance.now(), s.px, s.py]);
    if (s.track.length > 6) s.track.shift();
    engine.current!.run();
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const { s } = engine.current!;
    const p = press.current;
    if (p.id !== e.pointerId) return;
    p.id = -1;
    e.currentTarget.style.cursor = "";
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (s.mode !== "drag") {
      // a plain click on a grab zone: hand it to the day underneath
      const target = e.target as HTMLElement;
      if (e.type === "pointerup" && target.classList.contains("toc-zone")) {
        const below = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n instanceof HTMLElement && n.dataset.tocDay && wrap.current?.contains(n));
        if (below instanceof HTMLElement) below.click();
      }
      return;
    }
    const first = s.track[0];
    const lastSample = s.track[s.track.length - 1];
    const speed = first && lastSample && lastSample[0] > first[0] ? Math.hypot(lastSample[1] - first[1], lastSample[2] - first[2]) / (lastSample[0] - first[0]) : 0;
    const pulled = Math.hypot(s.px - s.gx, s.py - s.gy);
    const enough = s.decided && e.type === "pointerup" && (pulled > Math.min(74, s.d1 + 34) || (speed > 0.7 && pulled > 34));
    s.mode = enough ? "finish" : "back";
    engine.current!.run();
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (!press.current.dragged) return;
    press.current.dragged = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const zone = (className: string, style: React.CSSProperties) => <div aria-hidden="true" className={cn("toc-zone", className)} style={style} onPointerEnter={onHover} onPointerMove={onHover} onPointerLeave={onLeave} />;

  return (
    <div
      ref={wrap}
      className="absolute inset-0"
      style={{ zIndex: role === "falling" ? 40 : role === "top" ? 20 : 10, pointerEvents: role === "top" ? undefined : "none", touchAction: "pan-y" }}
      aria-hidden={role !== "top"}
      inert={role !== "top"}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClickCapture={onClickCapture}
    >
      <div ref={sheet} className={cn("toc-paper absolute inset-0 bg-card text-card-foreground", enterOnce && "toc-enter")}>
        {children}
        <span aria-hidden className="toc-perf" style={{ top: TEAR_Y - 1 }} />
      </div>
      <div ref={flapWrap} aria-hidden className="pointer-events-none absolute inset-0" style={{ visibility: "hidden" }}>
        <div ref={flap} className="toc-paper absolute inset-0 bg-card text-card-foreground">
          {loose}
          <span className="toc-perf" style={{ top: TEAR_Y - 1 }} />
          <span ref={tint} className="pointer-events-none absolute inset-0" style={{ background: "currentColor", opacity: 0, zIndex: 9 }} />
          <span ref={crease} className="pointer-events-none absolute inset-y-0" style={{ width: 54, zIndex: 9 }} />
        </div>
      </div>
      <div ref={stub} aria-hidden className="pointer-events-none absolute inset-x-0" style={{ top: STRIP - 2, height: STUB_H, display: "none", filter: "drop-shadow(0 1px 1px rgba(0,0,0,.3))" }}>
        <span ref={stubPaper} className="absolute inset-0 bg-card" />
      </div>
      <div ref={bits} aria-hidden className="pointer-events-none absolute inset-0" />
      {role === "top" && !locked && (
        <>
          {zone("toc-handle", { left: "38%", right: "38%", bottom: 0, height: 30 })}
        </>
      )}
    </div>
  );
});

/** The saved color names remain compatible; Day renders a quiet paper palette. */
export const NOTE_COLORS: Record<NoteColor, [string, string]> = {
  yellow: ["#faf9f6", "#e8e6df"], pink: ["#f4f4f4", "#dcdcdc"],
  mint: ["#ededeb", "#d1d2cf"], sky: ["#e6e7e8", "#c8cace"],
};
const colorNames: Record<NoteColor, string> = {
  yellow: "Тёплая бумага", pink: "Светлая бумага", mint: "Серая бумага", sky: "Серебристая бумага",
};
const colors = Object.keys(NOTE_COLORS) as NoteColor[];
const stubShapes = [
  "polygon(0 0,100% 0,100% 62%,96% 38%,91% 78%,86% 44%,80% 92%,74% 50%,69% 70%,63% 36%,57% 88%,50% 46%,44% 76%,38% 40%,31% 96%,25% 52%,19% 72%,12% 38%,6% 84%,0 48%)",
  "polygon(4% 0,100% 0,100% 44%,93% 86%,88% 40%,81% 66%,75% 34%,68% 94%,61% 48%,55% 72%,47% 38%,40% 90%,33% 46%,27% 70%,20% 36%,13% 82%,8% 44%,4% 66%)",
];

function NotePaper({ note, miniature = false }: { note: CalendarNote; miniature?: boolean }) {
  const palette = NOTE_COLORS[note.color ?? "yellow"] ?? NOTE_COLORS.yellow;
  return <div className={cn("toc-sticky", miniature && "toc-mini-note")} style={{ background: `linear-gradient(155deg,${palette[0]},${palette[1]})` }}>
    <span className="toc-pin" aria-hidden="true"><Pin size={miniature ? 9 : 16} fill="currentColor" /></span>
    <p>{note.text}</p><span className="toc-curl" aria-hidden="true" />
  </div>;
}

interface FaceProps {
  monthKey: string; locale: string; weekStartsOn: 0 | 1; todayKey: string; selected: string;
  focusDate: string; notes: CalendarNotes; interactive: boolean;
  onDay: (date: string) => void; onDayKey: (event: React.KeyboardEvent<HTMLButtonElement>, date: string) => void;
  onFocusDate: (date: string) => void; labelDate: (date: string) => string;
  noteLabel: string; hint: string;
}

const SheetFace = React.memo(function SheetFace({ monthKey, locale, weekStartsOn, todayKey, selected, focusDate, notes, interactive, onDay, onDayKey, onFocusDate, labelDate, noteLabel, hint }: FaceProps) {
  const month = fromKey(`${monthKey}-01`);
  const formats = React.useMemo(() => ({
    heading: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: "short" }),
    weekdayLong: new Intl.DateTimeFormat(locale, { weekday: "long" }),
    number: new Intl.NumberFormat(locale),
  }), [locale]);
  const lead = (month.getDay() - weekStartsOn + 7) % 7;
  const days = Array.from({ length: 42 }, (_, index) => keyOfDate(new Date(month.getFullYear(), month.getMonth(), 1 - lead + index, 12)));
  const heading = formats.heading.format(month);
  const weekdays = days.slice(0, 7).map(date => formats.weekday.format(fromKey(date)));
  return <div className="toc-face">
    <header className="toc-month-heading"><h3>{heading}</h3><span aria-hidden="true">{pad2(month.getMonth() + 1)} / 12</span></header>
    <div role={interactive ? "grid" : undefined} aria-label={interactive ? heading : undefined} className="toc-grid">
      <div className="toc-weekdays" role={interactive ? "row" : undefined}>{weekdays.map((weekday, index) => <span key={index} role={interactive ? "columnheader" : undefined} aria-label={formats.weekdayLong.format(fromKey(days[index]))}>{weekday}</span>)}</div>
      {Array.from({ length: 6 }, (_, week) => <div key={week} className="toc-week" role={interactive ? "row" : undefined}>
        {days.slice(week * 7, week * 7 + 7).map(date => {
          const inMonth = date.startsWith(monthKey);
          const note = inMonth ? notes[date] : undefined;
          const number = formats.number.format(fromKey(date).getDate());
          return <div key={date} role={interactive ? "gridcell" : undefined} aria-selected={interactive ? date === selected : undefined} className="toc-cell" data-out={!inMonth} data-note={!!note} data-today={date === todayKey} data-selected={date === selected}>
            {interactive ? <button type="button" className="toc-day" data-toc-day={date} tabIndex={date === focusDate ? 0 : -1} aria-label={`${labelDate(date)}${note ? `. ${noteLabel}: ${note.text}` : ""}`} aria-current={date === todayKey ? "date" : undefined} onClick={() => onDay(date)} onFocus={() => onFocusDate(date)} onKeyDown={event => onDayKey(event, date)}>
              <span className="toc-num">{number}</span>{note && <NotePaper note={note} miniature />}
            </button> : <div className="toc-day"><span className="toc-num">{number}</span>{note && <NotePaper note={note} miniature />}</div>}
          </div>;
        })}
      </div>)}
    </div>
    <p className="toc-pull"><ChevronsDown size={11} aria-hidden="true" />{hint}</p>
  </div>;
});

function useCalendarToday(override?: Date) {
  const [localToday, setLocalToday] = React.useState(() => keyOfDate(new Date()));
  React.useEffect(() => {
    if (override) return;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      setLocalToday(keyOfDate(new Date()));
      clearTimeout(timer);
      const next = new Date();
      next.setHours(24, 0, 0, 50);
      timer = setTimeout(refresh, next.getTime() - Date.now());
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [override]);
  return override ? keyOfDate(override) : localToday;
}

export function TearOffCalendar({ ref, defaultMonth, today, notes: controlledNotes, defaultNotes, onNotesChange, onNoteChange, onMonthChange, onTear, selectedDate, onSelectDate, onEditingChange, accent, locale: requestedLocale, weekStartsOn = 1, fontFamily, noteFontFamily, loadNoteFont: _loadNoteFont, className, style, onKeyDown, ...props }: TearOffCalendarProps) {
  // Preserve the supplied API while keeping Day's fonts local.
  void _loadNoteFont;
  const { t, locale: language } = useI18n();
  const locale = React.useMemo(() => {
    try { return new Intl.DateTimeFormat(requestedLocale ?? intlLocales[language]).resolvedOptions().locale; }
    catch { return intlLocales[language]; }
  }, [requestedLocale, language]);
  const todayKey = useCalendarToday(today);
  const [base] = React.useState(() => {
    const date = defaultMonth ?? (selectedDate && isDateKey(selectedDate) ? fromKey(selectedDate) : fromKey(todayKey));
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [index, setIndex] = React.useState(0);
  const [fallers, setFallers] = React.useState<number[]>([]);
  const [entering, setEntering] = React.useState<number | null>(null);
  const [innerNotes, setInnerNotes] = React.useState<CalendarNotes>(defaultNotes ?? {});
  const notes = controlledNotes ?? innerNotes;
  const [picked, setPicked] = React.useState(selectedDate ?? todayKey);
  const selection = selectedDate && isDateKey(selectedDate) ? selectedDate : picked;
  const [focusDate, setFocusDate] = React.useState(() => picked.startsWith(keyOfDate(base).slice(0, 7)) ? picked : keyOfDate(base));
  const [editor, setEditor] = React.useState<{ date: string; draft: CalendarNote | null } | null>(null);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLTextAreaElement>(null);
  const handles = React.useRef(new Map<number, LayerHandle>());
  const pendingFocus = React.useRef<string | null>(null);
  const motionQuery = React.useRef<MediaQueryList | null>(null);
  const state = React.useRef({ index, editor, notes, picked, selection });
  React.useLayoutEffect(() => { state.current = { index, editor, notes, picked, selection }; }, [index, editor, notes, picked, selection]);
  const callbacks = React.useRef({ onNotesChange, onNoteChange, onMonthChange, onTear, onSelectDate });
  React.useLayoutEffect(() => { callbacks.current = { onNotesChange, onNoteChange, onMonthChange, onTear, onSelectDate }; }, [onNotesChange, onNoteChange, onMonthChange, onTear, onSelectDate]);
  const view = monthAt(base, index);
  const monthKey = keyOfDate(view).slice(0, 7);
  const selected = selection;
  const monthNotes = Object.entries(notes).filter(([date]) => date.startsWith(monthKey)).sort(([a], [b]) => a.localeCompare(b));
  const dateFormat = React.useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), [locale]);
  const labelDate = React.useCallback((date: string) => dateFormat.format(fromKey(date)), [dateFormat]);
  const titleId = React.useId();
  const inputId = React.useId();
  React.useImperativeHandle(ref, () => ({ cancelEdit() {
    const current = state.current.editor;
    if (!current) return false;
    pendingFocus.current = current.date;
    setEditor(null);
    return true;
  } }), []);

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionQuery.current = query;
    const update = () => setReducedMotion(query.matches);
    update(); query.addEventListener("change", update);
    return () => { query.removeEventListener("change", update); motionQuery.current = null; };
  }, []);

  const observedMonth = React.useRef(index);
  React.useEffect(() => {
    if (observedMonth.current === index) return;
    observedMonth.current = index;
    callbacks.current.onMonthChange?.(monthAt(base, index));
  }, [index, base]);

  // External selection moves the pad only when its date actually changes.
  React.useEffect(() => {
    if (!selectedDate || !isDateKey(selectedDate)) return;
    // A date selected inside this editor is already applied. Its parent echo
    // must not close the new draft; genuine external date changes still do.
    if (state.current.picked === selectedDate) return;
    setPicked(selectedDate);
    setFocusDate(selectedDate);
    const target = monthOffset(base, fromKey(selectedDate));
    state.current.index = target;
    setIndex(target); setFallers([]); setEntering(null); setEditor(null);
  }, [selectedDate, base]);

  React.useLayoutEffect(() => {
    const date = pendingFocus.current;
    if (!date) return;
    const button = root.current?.querySelector<HTMLButtonElement>(`[data-toc-day="${date}"]`);
    if (button) { button.focus({ preventScroll: true }); pendingFocus.current = null; }
  }, [index, editor]);
  const hasDraft = !!editor?.draft;
  const editing = !!editor;
  React.useEffect(() => { if (hasDraft) input.current?.focus({ preventScroll: true }); }, [editor?.date, hasDraft]);
  React.useEffect(() => { onEditingChange?.(editing); }, [editing, onEditingChange]);

  const selectMonthDate = React.useCallback((month: Date) => {
    const prefix = keyOfDate(month).slice(0, 7);
    const current = state.current.selection;
    const next = current.startsWith(prefix) ? current : todayKey.startsWith(prefix) ? todayKey : keyOfDate(month);
    setPicked(next); setFocusDate(next); callbacks.current.onSelectDate?.(next);
  }, [todayKey]);

  const handleTorn = React.useCallback((idx: number) => {
    if (state.current.index !== idx || state.current.editor) return;
    state.current.index = idx + 1;
    setIndex(idx + 1); setEntering(null);
    selectMonthDate(monthAt(base, idx + 1));
    // At most one detached sheet; replacing it also cancels that layer's RAF.
    setFallers(motionQuery.current?.matches ? [] : [idx]);
    callbacks.current.onTear?.(monthAt(base, idx));
  }, [base, selectMonthDate]);
  const handleFallen = React.useCallback((idx: number) => setFallers(current => current.filter(value => value !== idx)), []);
  function travel(amount: number) {
    if (state.current.editor || !amount) return;
    if (amount === 1) { handles.current.get(state.current.index)?.tear(); return; }
    const target = state.current.index + amount;
    state.current.index = target;
    setIndex(target); setFallers([]); setEntering(amount < 0 && !reducedMotion ? target : null);
    selectMonthDate(monthAt(base, target));
  }
  const openDay = React.useCallback((date: string) => {
    if (state.current.editor) return;
    const target = monthOffset(base, fromKey(date));
    if (target !== state.current.index) { state.current.index = target; setIndex(target); setFallers([]); }
    setPicked(date); setFocusDate(date); callbacks.current.onSelectDate?.(date);
    setEditor({ date, draft: { ...(state.current.notes[date] ?? { text: "", color: "yellow" }) } });
  }, [base]);
  function finishEditor(save: boolean) {
    if (!editor) return;
    if (save) {
      const note = editor.draft?.text.trim() ? { text: editor.draft.text.trim().slice(0, NOTE_MAX), color: editor.draft.color ?? "yellow" as NoteColor } : null;
      const previous = state.current.notes[editor.date];
      if (JSON.stringify(previous ?? null) !== JSON.stringify(note)) {
        const next = { ...state.current.notes };
        if (note) next[editor.date] = note; else delete next[editor.date];
        if (callbacks.current.onNoteChange) {
          if (callbacks.current.onNoteChange(editor.date, note) === false) return;
        } else callbacks.current.onNotesChange?.(next);
        if (controlledNotes === undefined) setInnerNotes(next);
      }
    }
    pendingFocus.current = editor.date;
    setEditor(null);
  }
  const dayKeyDown = React.useCallback((event: React.KeyboardEvent<HTMLButtonElement>, date: string) => {
    const value = fromKey(date);
    const weekday = (value.getDay() - weekStartsOn + 7) % 7;
    const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : event.key === "ArrowDown" ? 7 : event.key === "ArrowUp" ? -7 : event.key === "Home" ? -weekday : event.key === "End" ? 6 - weekday : null;
    if (offset === null && event.key !== "PageUp" && event.key !== "PageDown") return;
    event.preventDefault();
    if (offset !== null) value.setDate(value.getDate() + offset);
    else {
      const original = value.getDate(); value.setDate(1); value.setMonth(value.getMonth() + (event.key === "PageUp" ? -1 : 1));
      const end = new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate(); value.setDate(Math.min(original, end));
    }
    const next = keyOfDate(value);
    setFocusDate(next);
    const target = monthOffset(base, value);
    if (target !== state.current.index) { pendingFocus.current = next; state.current.index = target; setIndex(target); setFallers([]); }
    else root.current?.querySelector<HTMLButtonElement>(`[data-toc-day="${next}"]`)?.focus({ preventScroll: true });
  }, [base, weekStartsOn]);
  const layers = [...fallers.filter(value => value < index), index, index + 1];
  const faceProps = { locale, weekStartsOn, todayKey, selected, focusDate, notes, onDay: openDay, onDayKey: dayKeyDown, onFocusDate: setFocusDate, labelDate, noteLabel: t("Заметка"), hint: t("Потяните за край листа") };
  const editorPalette = NOTE_COLORS[editor?.draft?.color ?? "yellow"] ?? NOTE_COLORS.yellow;

  return <div {...props} ref={root} className={cn(styles.root, "toc-root", className)} style={{ "--toc-accent": accent ?? "var(--primary)", "--toc-note-font": noteFontFamily ?? "var(--day-font)", fontFamily, ...style } as React.CSSProperties} onKeyDown={event => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Escape" && editor) { event.preventDefault(); event.stopPropagation(); finishEditor(false); }
  }}>
    <aside className="toc-sidebar">
      <div className="toc-side-top"><span>{new Intl.DateTimeFormat(locale, { month: "short", year: "numeric" }).format(view)}</span><button type="button" disabled={!!editor} onClick={() => {
        const target = monthOffset(base, fromKey(todayKey)); state.current.index = target; setIndex(target); setFallers([]); setFocusDate(todayKey); setPicked(todayKey); onSelectDate?.(todayKey);
      }}>{t("Сегодня")}</button></div>
      <div className="toc-date-identity"><strong key={selected}>{new Intl.NumberFormat(locale).format(fromKey(selected).getDate())}</strong><span>{new Intl.DateTimeFormat(locale, { weekday: "long" }).format(fromKey(selected))}</span></div>
      <div className="toc-pinned"><h4>{t("Заметки месяца")}</h4>{monthNotes.length ? <ul>{monthNotes.slice(0, 3).map(([date, note]) => <li key={date}><button type="button" disabled={!!editor} aria-label={`${labelDate(date)}. ${note.text}`} onClick={() => openDay(date)}><span>{new Intl.NumberFormat(locale).format(fromKey(date).getDate())}</span><span>{note.text}</span></button></li>)}</ul> : <p>{t("Выберите день и запишите важное.")}</p>}{monthNotes.length > 3 && <p>{t("Ещё заметок: {count}", { count: monthNotes.length - 3 })}</p>}</div>
      <button type="button" className="toc-pin-action" disabled={!!editor} onClick={() => openDay(selected)}><span>{notes[selected] ? t("Редактировать заметку") : t("Прикрепить заметку")}</span><Plus size={17} aria-hidden="true" /></button>
    </aside>
    <div className="toc-pad">
      <div className="toc-pad-inner">
        {[3, 2, 1].map(layer => <span key={layer} className="toc-stack" aria-hidden="true" style={{ transform: `translate(${layer * 1.5}px, ${layer * 3}px) rotate(${layer % 2 ? .18 : -.15}deg)` }} />)}
        {layers.map(idx => {
          const role: Role = idx < index ? "falling" : idx === index ? "top" : "under";
          const month = monthAt(base, idx);
          return <SheetLayer key={idx} ref={handle => { if (handle) handles.current.set(idx, handle); else handles.current.delete(idx); }} idx={idx} role={role} enter={entering === idx} hint={false} locked={!!editor} stubShape={stubShapes[Math.abs(idx) % stubShapes.length]} onTorn={handleTorn} onFallen={handleFallen} loose={<SheetFace {...faceProps} monthKey={keyOfDate(month).slice(0, 7)} interactive={false} />}>
            <div inert={!!editor} aria-hidden={!!editor || undefined} className="toc-face-wrap"><SheetFace {...faceProps} monthKey={keyOfDate(month).slice(0, 7)} interactive={role === "top" && !editor} /></div>
          </SheetLayer>;
        })}
        {index > 0 && <div className="toc-stubs" aria-hidden="true">{stubShapes.slice(0, Math.min(index, 2)).map((shape, idx) => <span key={shape} style={{ clipPath: shape, opacity: 1 - idx * .15 }} />)}</div>}
        <div className="toc-binding"><button type="button" aria-label={t("Предыдущий месяц")} title={t("Предыдущий месяц")} disabled={!!editor} onClick={() => travel(-1)}><ChevronLeft size={15} aria-hidden="true" /></button><span className="toc-rivets" aria-hidden="true"><i /><i /></span><button type="button" aria-label={t("Оторвать лист месяца")} title={t("Оторвать лист месяца")} disabled={!!editor} onClick={() => travel(1)}><ChevronRight size={15} aria-hidden="true" /></button></div>
        {editor && <section className="toc-editor" aria-labelledby={titleId}>
          <h4 id={titleId}>{labelDate(editor.date)}</h4>
          <div className="toc-editor-note" style={{ background: `linear-gradient(155deg,${editorPalette[0]},${editorPalette[1]})` }}>
            <span className="toc-pin" aria-hidden="true"><Pin size={19} fill="currentColor" /></span>
            {editor.draft ? <><label className="sr-only" htmlFor={inputId}>{t("Заметка")}</label><textarea ref={input} id={inputId} value={editor.draft.text} placeholder={t("Запишите пару слов…")} maxLength={NOTE_MAX} spellCheck onChange={event => setEditor({ ...editor, draft: { ...editor.draft!, text: event.target.value.slice(0, NOTE_MAX) } })} onKeyDown={event => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); finishEditor(true); } }} /><span className="toc-character-count">{new Intl.NumberFormat(locale).format(editor.draft.text.length)} / {NOTE_MAX}</span></> : <button type="button" className="toc-restore-note" onClick={() => setEditor({ ...editor, draft: { text: "", color: "yellow" } })}><Plus size={24} aria-hidden="true" />{t("Прикрепить заметку")}</button>}
            <span className="toc-curl" aria-hidden="true" />
          </div>
          <div className="toc-editor-tools">
            {editor.draft && <><div className="toc-swatches" role="group" aria-label={t("Цвет бумаги")}>{colors.map(color => <button type="button" key={color} aria-label={t(colorNames[color])} aria-pressed={(editor.draft?.color ?? "yellow") === color} onClick={() => setEditor({ ...editor, draft: { ...editor.draft!, color } })}><span style={{ background: NOTE_COLORS[color][1] }} /></button>)}</div><button type="button" aria-label={t("Удалить заметку")} title={t("Удалить заметку")} onClick={() => setEditor({ ...editor, draft: null })}><Trash2 size={16} aria-hidden="true" /></button></>}
            <button type="button" aria-label={t("Отмена")} title={t("Отмена")} onClick={() => finishEditor(false)}><X size={17} aria-hidden="true" /></button><button type="button" className="toc-save" onClick={() => finishEditor(true)}><Check size={16} aria-hidden="true" />{t("Сохранить заметку")}</button>
          </div>
        </section>}
      </div>
    </div>
  </div>;
}

export default TearOffCalendar;
