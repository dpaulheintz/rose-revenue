"use client";

import { useEffect, useRef } from "react";

const NODES = ["QuickBooks", "CRM", "Shop Floor", "Inventory", "Scheduling", "Quotes"];
const GRID = 44;
const ROSE = "229,72,59";
const AMBER = "245,158,11";

type Pt = [number, number];
type Path = { pts: Pt[]; cum: number[]; len: number };

const snap = (v: number) => Math.round(v / GRID) * GRID;

function makePath(pts: Pt[]): Path {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}

function pointAt(path: Path, d: number): Pt {
  const { pts, cum } = path;
  const dist = Math.max(0, Math.min(path.len, d));
  let i = 1;
  while (i < cum.length - 1 && cum[i] < dist) i++;
  const span = cum[i] - cum[i - 1] || 1;
  const k = (dist - cum[i - 1]) / span;
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
}

/** Trace the stretch of a path between two distances, corners included. */
function tracePart(ctx: CanvasRenderingContext2D, path: Path, from: number, to: number) {
  const a = Math.max(0, from);
  const b = Math.min(path.len, to);
  if (b <= a) return;
  const start = pointAt(path, a);
  ctx.beginPath();
  ctx.moveTo(start[0], start[1]);
  for (let i = 1; i < path.pts.length - 1; i++) if (path.cum[i] > a && path.cum[i] < b) ctx.lineTo(path.pts[i][0], path.pts[i][1]);
  const end = pointAt(path, b);
  ctx.lineTo(end[0], end[1]);
  ctx.stroke();
}

/**
 * The hero's atmospheric stage: an architectural dot grid that lights up under
 * the cursor, with data packets running along right-angled circuit traces from
 * six source systems into the core behind the product stage.
 */
export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fontFamily = getComputedStyle(canvas).fontFamily;
    const base = document.createElement("canvas");
    const mouse = { x: -9999, y: -9999 };
    const packets = NODES.flatMap((_, i) => [0, 1, 2].map((k) => ({ path: i, p: (k / 3 + i * 0.137) % 1, v: 0.085 + ((i * 7 + k * 3) % 5) * 0.011, hot: (i + k) % 3 === 0 })));
    let W = 0;
    let H = 0;
    let dpr = 1;
    let paths: Path[] = [];
    let raf = 0;
    let last = 0;
    let onScreen = true;

    const build = () => {
      const box = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(box.width));
      H = Math.max(1, Math.round(box.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [canvas, base]) {
        c.width = W * dpr;
        c.height = H * dpr;
      }
      // The core sits behind the product stage, wherever the layout put it.
      const stage = document.querySelector(".n2-stage")?.getBoundingClientRect();
      const core: Pt = stage ? [snap(stage.left - box.left + stage.width / 2), snap(stage.top - box.top + stage.height / 2)] : [snap(W * 0.72), snap(H * 0.54)];
      const wide = W >= 1024;
      const nodes: Pt[] = wide
        ? [[snap(W * 0.16), GRID * 2], [snap(W * 0.42), GRID * 2], [W - GRID, snap(H * 0.2)], [W - GRID, snap(H * 0.84)], [snap(W * 0.52), H - GRID], [snap(W * 0.24), H - GRID]]
        : [[GRID / 2, snap(H * 0.1)], [W - GRID / 2, snap(H * 0.24)], [GRID / 2, snap(H * 0.4)], [W - GRID / 2, snap(H * 0.52)], [GRID / 2, snap(H * 0.94)], [W - GRID / 2, snap(H * 0.9)]];
      paths = nodes.map(([nx, ny], i) => {
        const lane = (i - 2.5) * GRID * 0.5;
        const vertical = wide && i !== 2 && i !== 3;
        if (vertical) {
          const midY = snap((ny + core[1]) / 2);
          return makePath([[nx, ny], [nx, midY], [core[0] + lane, midY], [core[0] + lane, core[1]]]);
        }
        const midX = snap((nx + core[0]) / 2 + (wide ? lane : 0));
        return makePath([[nx, ny], [midX, ny], [midX, core[1] + lane], [core[0], core[1] + lane]]);
      });

      const b = base.getContext("2d");
      if (!b) return;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.clearRect(0, 0, W, H);
      b.fillStyle = "rgba(255,255,255,0.13)";
      for (let x = GRID; x < W; x += GRID) for (let y = GRID; y < H; y += GRID) b.fillRect(x - 0.5, y - 0.5, 1, 1);
      b.strokeStyle = "rgba(255,255,255,0.1)";
      b.lineWidth = 1;
      for (const path of paths) {
        b.beginPath();
        path.pts.forEach(([x, y], i) => (i ? b.lineTo(x + 0.5, y + 0.5) : b.moveTo(x + 0.5, y + 0.5)));
        b.stroke();
      }
      b.font = `500 10px ${fontFamily}`;
      b.textBaseline = "middle";
      nodes.forEach(([x, y], i) => {
        b.fillStyle = "#060708";
        b.fillRect(x - 4, y - 4, 8, 8);
        b.strokeStyle = `rgba(${AMBER},0.7)`;
        b.strokeRect(x - 3.5, y - 3.5, 7, 7);
        if (!wide) return;
        const label = NODES[i].toUpperCase();
        const right = x > W / 2;
                b.textAlign = right ? "right" : "left";
        b.fillStyle = "rgba(244,245,246,0.5)";
        b.fillText(label, x + (right ? -12 : 12), y + (right ? -14 : 0));
      });
    };

    const draw = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Grid points near the cursor warm up.
      const R = 170;
      if (mouse.x > -R && mouse.x < W + R && mouse.y > -R && mouse.y < H + R) {
        for (let gx = Math.max(GRID, snap(mouse.x - R)); gx <= mouse.x + R && gx < W; gx += GRID) {
          for (let gy = Math.max(GRID, snap(mouse.y - R)); gy <= mouse.y + R && gy < H; gy += GRID) {
            const d = Math.hypot(gx - mouse.x, gy - mouse.y);
            if (d > R) continue;
            const a = 1 - d / R;
            ctx.fillStyle = `rgba(${AMBER},${(a * 0.75).toFixed(3)})`;
            const s = 1 + a * 2;
            ctx.fillRect(gx - s / 2, gy - s / 2, s, s);
          }
        }
      }

      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (const pk of packets) {
        const path = paths[pk.path];
        if (!path) continue;
        pk.p = (pk.p + pk.v * dt) % 1;
        const head = pk.p * path.len;
        const fade = Math.min(1, head / 60, (path.len - head) / 60);
        const rgb = pk.hot ? ROSE : AMBER;
        ctx.strokeStyle = `rgba(${rgb},${(0.16 * fade).toFixed(3)})`;
        ctx.lineWidth = 5;
        tracePart(ctx, path, head - 64, head);
        ctx.strokeStyle = `rgba(${rgb},${(0.95 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        tracePart(ctx, path, head - 40, head);
        const [hx, hy] = pointAt(path, head);
        ctx.fillStyle = `rgba(255,240,225,${fade.toFixed(3)})`;
        ctx.fillRect(hx - 1.5, hy - 1.5, 3, 3);
      }
      ctx.globalCompositeOperation = "source-over";
    };

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (reduce) draw(0);
      else if (onScreen && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const rebuild = () => {
      build();
      play();
    };

    const onMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
    };
    const ro = new ResizeObserver(rebuild);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      play();
    });
    io.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", play);
    document.fonts?.ready.then(rebuild);
    rebuild();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", play);
    };
  }, []);

  return <canvas ref={ref} className="n2-hero-canvas" aria-hidden="true" />;
}
