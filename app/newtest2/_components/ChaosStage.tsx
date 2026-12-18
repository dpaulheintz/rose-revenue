"use client";

import { useEffect, useRef, useState } from "react";

// name, example monthly price, the module it folds into
const TILES = [
  ["CRM", 50, 0], ["Invoicing", 35, 2], ["Scheduling", 20, 1], ["Project Boards", 30, 1],
  ["Reporting", 60, 2], ["Email", 40, 0], ["Chat", 25, 3], ["Forms", 25, 3],
  ["Files", 20, 2], ["E-Sign", 25, 0], ["Web", 30, 3], ["Time", 25, 1],
] as const;
const MODULES = [
  ["Revenue", "Quotes · CRM · Follow-up"],
  ["Floor & Jobs", "Schedule · Travelers · Time"],
  ["Cash & Inventory", "Invoices · Stock · QuickBooks"],
  ["AI Agents", "Drafts · Alerts · Human-approved"],
] as const;
const HEADS = ["12 Logins. Zero Connection.", "One System. Zero Double-Entry.", "Yours Forever."];
const SECONDS_PER_MONTH = 2629800;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/**
 * Pinned scroll stage. Scroll progress drives everything:
 *   0 to 35%    twelve rented apps drift in a cluttered orbit
 *   35 to 75%   they pull inward and fold into four modules
 *   75 to 100%  the modules lock into one company OS
 * Positions are written straight to transforms from one rAF loop.
 */
export default function ChaosStage() {
  const [off, setOff] = useState<boolean[]>(() => TILES.map(() => false));
  const monthly = TILES.reduce((sum, [, price], i) => sum + (off[i] ? 0 : price), 0);
  const kept = off.filter((x) => !x).length;

  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const mods = useRef<(HTMLDivElement | null)[]>([]);
  const heads = useRef<(HTMLElement | null)[]>([]);
  const broken = useRef<(SVGLineElement | null)[]>([]);
  const pulls = useRef<(SVGLineElement | null)[]>([]);
  const core = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLParagraphElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const total = useRef<HTMLSpanElement>(null);
  const since = useRef<HTMLSpanElement>(null);
  const meter = useRef<HTMLSpanElement>(null);
  const phase = useRef<HTMLSpanElement>(null);
  const target = useRef(monthly);

  useEffect(() => {
    target.current = monthly;
  }, [monthly]);

  useEffect(() => {
    const wrapEl = wrap.current;
    const stageEl = stage.current;
    if (!wrapEl || !stageEl) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let W = 0, H = 0, cx = 0, cy = 0, tw = 0, th = 0, mw = 0, mh = 0;
    let p = 0, ps = -1, shown = target.current * 36, raf = 0, onScreen = false, lastPhase = "";

    const measure = () => {
      W = stageEl.clientWidth;
      H = stageEl.clientHeight;
      cx = W / 2;
      cy = W < 900 ? Math.max(H * 0.67, 480) : H * 0.6;
      tw = tiles.current[0]?.offsetWidth ?? 0;
      th = tiles.current[0]?.offsetHeight ?? 0;
      mw = mods.current[0]?.offsetWidth ?? 0;
      mh = mods.current[0]?.offsetHeight ?? 0;
      if (core.current) {
        core.current.style.width = `${mw * 2 + 36}px`;
        core.current.style.height = `${mh * 2 + 36}px`;
      }
    };

    const frame = (now: number) => {
      const box = wrapEl.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      p = travel > 0 ? clamp(-box.top / travel) : 0;
      // Reduced motion: three still frames, no travel in between.
      if (reduce) p = p < 0.3 ? 0 : p < 0.72 ? 0.7 : 1;
      ps = ps < 0 || reduce ? p : Math.abs(p - ps) < 0.0004 ? p : ps + (p - ps) * 0.13;
      const t = reduce ? 0 : (now - t0) / 1000;

      const rx = Math.min(W * 0.4, 500, W / 2 - tw / 2 - 10);
      const ry = Math.min(W < 900 ? H - cy - th / 2 - 56 : H * 0.25, 220);
      const gap = lerp(16, 0, ease(seg(ps, 0.76, 0.9)));
      const center = (j: number): [number, number] => [cx + (j % 2 ? 1 : -1) * (mw + gap) / 2, cy + (j < 2 ? -1 : 1) * (mh + gap) / 2];
      const pos: [number, number, number][] = [];

      TILES.forEach(([, , mod], i) => {
        const el = tiles.current[i];
        if (!el) return;
        const ang = (i / 12) * Math.PI * 2 + t * 0.07 + (i % 2 ? 0.26 : 0);
        const ring = i % 2 ? 0.62 : 1;
        const x0 = cx + Math.cos(ang) * rx * ring + Math.sin(t * 0.7 + i * 1.7) * 8;
        const y0 = cy + Math.sin(ang) * ry * ring + Math.cos(t * 0.6 + i * 2.3) * 8;
        const tilt = ((i * 37) % 29) - 14 + Math.sin(t * 0.5 + i) * 2;
        const q = ease(seg(ps, 0.35 + i * 0.01, 0.62 + i * 0.01));
        const [mx, my] = center(mod);
        const x = lerp(x0, mx, q);
        const y = lerp(y0, my, q);
        pos[i] = [x, y, q];
        el.style.transform = `translate3d(${(x - tw / 2).toFixed(1)}px, ${(y - th / 2).toFixed(1)}px, 0) rotate(${(tilt * (1 - q)).toFixed(2)}deg) scale(${lerp(1, 0.5, q).toFixed(3)})`;
        el.style.opacity = (1 - seg(q, 0.72, 1)).toFixed(3);
      });

      const chaos = (1 - seg(ps, 0.28, 0.4)) * 0.55;
      TILES.forEach(([, , mod], i) => {
        const a = pos[i];
        const b = pos[(i + 5) % 12];
        const line = broken.current[i];
        if (line && a && b) {
          line.setAttribute("x1", a[0].toFixed(1));
          line.setAttribute("y1", a[1].toFixed(1));
          line.setAttribute("x2", b[0].toFixed(1));
          line.setAttribute("y2", b[1].toFixed(1));
          line.style.opacity = chaos.toFixed(3);
        }
        const pull = pulls.current[i];
        if (pull && a) {
          const [mx, my] = center(mod);
          pull.setAttribute("x1", a[0].toFixed(1));
          pull.setAttribute("y1", a[1].toFixed(1));
          pull.setAttribute("x2", mx.toFixed(1));
          pull.setAttribute("y2", my.toFixed(1));
          pull.style.opacity = (Math.sin(Math.PI * a[2]) * 0.9).toFixed(3);
        }
      });

      const rise = seg(ps, 0.5, 0.66);
      mods.current.forEach((el, j) => {
        if (!el) return;
        const [mx, my] = center(j);
        el.style.transform = `translate3d(${(mx - mw / 2).toFixed(1)}px, ${(my - mh / 2).toFixed(1)}px, 0) scale(${lerp(0.9, 1, ease(rise)).toFixed(3)})`;
        el.style.opacity = rise.toFixed(3);
      });

      const lock = ease(seg(ps, 0.8, 0.94));
      if (core.current) {
        core.current.style.transform = `translate3d(${(cx - mw - 18).toFixed(1)}px, ${(cy - mh - 18).toFixed(1)}px, 0) scale(${lerp(1.08, 1, lock).toFixed(3)})`;
        core.current.style.opacity = lock.toFixed(3);
      }
      if (badge.current) {
        const k = seg(ps, 0.88, 0.98);
        badge.current.style.transform = `translate3d(-50%, ${(cy + mh + 44 + (1 - k) * 12).toFixed(1)}px, 0)`;
        badge.current.style.opacity = k.toFixed(3);
      }

      const fades = [1 - seg(ps, 0.27, 0.35), seg(ps, 0.36, 0.44) * (1 - seg(ps, 0.68, 0.76)), seg(ps, 0.78, 0.86)];
      heads.current.forEach((el, i) => {
        if (!el) return;
        el.style.opacity = fades[i].toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - fades[i]) * 14).toFixed(1)}px, 0)`;
      });

      if (counter.current) counter.current.style.opacity = (1 - seg(ps, 0.3, 0.4)).toFixed(3);
      const goal = target.current * 36;
      shown = Math.abs(goal - shown) < 1 || reduce ? goal : shown + (goal - shown) * 0.16;
      if (total.current) total.current.textContent = `$${Math.round(shown).toLocaleString("en-US")}`;
      if (since.current) since.current.textContent = `$${((target.current / SECONDS_PER_MONTH) * ((now - t0) / 1000)).toFixed(4)}`;
      if (meter.current) meter.current.style.transform = `scaleX(${ps.toFixed(4)})`;

      const ph = ps < 0.34 ? "1" : ps < 0.77 ? "2" : "3";
      if (ph !== lastPhase) {
        lastPhase = ph;
        stageEl.dataset.phase = ph;
        if (phase.current) phase.current.textContent = `0${ph} / 03`;
      }
    };

    const loop = (now: number) => {
      frame(now);
      raf = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      if (onScreen && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const resize = () => {
      measure();
      frame(performance.now());
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      play();
    }, { rootMargin: "200px 0px" });
    io.observe(wrapEl);
    const ro = new ResizeObserver(resize);
    ro.observe(stageEl);
    document.addEventListener("visibilitychange", play);
    resize();
    stageEl.dataset.ready = "true";
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", play);
    };
  }, []);

  return (
    <div ref={wrap} className="n2-shift" id="shift">
      <div ref={stage} className="n2-shift-stage" data-phase="1">
        <div className="n2-shift-glow" aria-hidden="true" />
        <div className="n2-shift-heads">
          <p className="n2-mono n2-tag">THE SHIFT</p>
          <div className="n2-shift-head-stack">
            <h2 ref={(el) => { heads.current[0] = el; }} className="n2-h2">{HEADS[0]}</h2>
            <p ref={(el) => { heads.current[1] = el; }} className="n2-h2">{HEADS[1]}</p>
            <p ref={(el) => { heads.current[2] = el; }} className="n2-h2">{HEADS[2]}</p>
          </div>
        </div>

        <svg className="n2-shift-lines" aria-hidden="true">
          {TILES.map(([name], i) => <line key={"b" + name} ref={(el) => { broken.current[i] = el; }} className="n2-line-broken" />)}
          {TILES.map(([name], i) => <line key={"p" + name} ref={(el) => { pulls.current[i] = el; }} className="n2-line-pull" />)}
        </svg>

        <div ref={counter} className="n2-bleed" aria-live="polite">
          <p className="n2-mono n2-bleed-label">RENTED SOFTWARE BLEED · 3 YEARS</p>
          <p className="n2-mono n2-bleed-total"><span ref={total}>${(monthly * 36).toLocaleString("en-US")}</span></p>
          <p className="n2-mono n2-bleed-sub">{kept} apps · ${monthly}/mo · <span ref={since}>$0.0000</span> since you landed</p>
          <p className="n2-bleed-hint">Tap a tile to cut it. Example prices.</p>
        </div>

        {TILES.map(([name, price], i) => (
          <button
            key={name}
            ref={(el) => { tiles.current[i] = el; }}
            type="button"
            className="n2-tile"
            aria-pressed={!off[i]}
            aria-label={`${name}, $${price} a month${off[i] ? ", cut" : ""}`}
            onClick={() => setOff((prev) => prev.map((v, k) => (k === i ? !v : v)))}
          >
            <span className="n2-tile-in"><span>{name}</span><span className="n2-mono">${price}</span></span>
          </button>
        ))}

        {MODULES.map(([name, sub], j) => (
          <div key={name} ref={(el) => { mods.current[j] = el; }} className="n2-module">
            <p className="n2-mono">M{j + 1}</p>
            <p className="n2-module-name">{name}</p>
            <p className="n2-module-sub">{sub}</p>
          </div>
        ))}

        <div ref={core} className="n2-core" aria-hidden="true"><span className="n2-mono">COMPANY OS</span></div>
        <p ref={badge} className="n2-mono n2-core-badge"><span className="n2-live" aria-hidden="true" />YOUR GITHUB · YOUR DATA · ZERO LOCK-IN</p>

        <p className="n2-mono n2-shift-hud" aria-hidden="true"><span ref={phase}>01 / 03</span><span className="n2-shift-meter"><span ref={meter} /></span>SCROLL</p>
      </div>
    </div>
  );
}
