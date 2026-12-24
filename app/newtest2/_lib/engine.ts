import { createSunset, type Glow, type Wave } from "./sunset";

/**
 * One loop for the whole page. Nothing here touches the scroll itself: every
 * frame is worked out from where the page is, so it all plays backward.
 */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const inCubic = (t: number) => t * t * t;
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const outBack = (t: number, k = 1.7) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2);
/** A bump: 0 at both ends, 1 in the middle. */
const bump = (t: number) => Math.sin(clamp(t) * Math.PI);

/** Where the name tag sits on each of the five things: x, y, tilt. */
export const TAGS = [[0, -14, 0], [20, -2, 0], [0, 22, -5], [0, -52, 0], [0, 36, 0]] as const;
const RAIL = 142; // the line runs this far below the middle of the object

export function startPage(root: HTMLElement): () => void {
  const one = (sel: string) => root.querySelector(sel) as HTMLElement;
  const all = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];

  const canvas = one("[data-sunset]") as HTMLCanvasElement;
  const sunset = createSunset(canvas);
  const lit = all("[data-glow]");
  const job = one("[data-job]"), panel = one("[data-panel]"), headEl = one("[data-job-head]");
  const world = one("[data-world]"), rig = one("[data-rig]");
  const svg = root.querySelector("[data-rail]") as SVGSVGElement;
  const drawn = [...root.querySelectorAll<SVGPathElement>("[data-drawn]")], ahead = root.querySelector("[data-ahead]") as SVGPathElement;
  const nodes = all("[data-node]"), caps = all("[data-cap]"), ticks = all("[data-tick]");
  const part = Object.fromEntries(all("[data-part]").map((el) => [el.dataset.part, el])) as Record<string, HTMLElement>;
  const bits = all("[data-bit]");
  const steps = one("[data-steps]"), stepLine = one("[data-step-line]"), stepItems = all("[data-step]");
  const coarse = matchMedia("(pointer: coarse)").matches;

  let W = 0, H = 0, wide = false;
  let jobTop = 0, jobRun = 1, stepTop = 0, stepRun = 1;
  let PW = 0, PH = 0, railY = 0, z = 1, gap = 300, x0 = 0, length = 1;

  const waveY = (x: number) => Math.sin((x / gap) * Math.PI) * (wide ? 9 : 13);

  const measure = () => {
    const y = scrollY;
    W = root.clientWidth;
    H = one("[data-stage]").offsetHeight; // 100svh, steady while the address bar moves
    wide = W >= 900;
    jobTop = job.getBoundingClientRect().top + y;
    jobRun = job.offsetHeight - H;
    const sr = steps.getBoundingClientRect();
    stepTop = sr.top + y;
    stepRun = sr.height;
    sunset.resize(W, Math.max(innerHeight, canvas.parentElement?.offsetHeight ?? 0));

    PW = panel.offsetWidth;
    PH = panel.offsetHeight;
    railY = Math.round(PH - (wide ? Math.max(120, PH * 0.21) : Math.max(116, PH * 0.17)));
    const room = railY - (headEl.offsetTop + headEl.offsetHeight) - 18;
    z = clamp(room / 284, 0.62, wide ? 1.55 : 1.26);
    gap = wide ? PW * 0.165 : PW * 0.86;
    x0 = wide ? PW * 0.123 : PW / 2;

    // The rail, long enough to run off both edges of the panel.
    const from = -gap, to = gap * 5.2;
    let d = "";
    for (let x = from; x <= to; x += 12) d += `${d ? "L" : "M"}${x.toFixed(0)} ${waveY(x).toFixed(1)}`;
    svg.style.transform = `translate(${x0}px,${railY}px)`;
    ahead.setAttribute("d", d);
    drawn.forEach((p) => p.setAttribute("d", d));
    length = drawn[0].getTotalLength();
    drawn.forEach((p) => (p.style.strokeDasharray = `${length}`));
    nodes.forEach((el, i) => (el.style.transform = `translate(${x0 + i * gap}px,${railY}px)`));
    caps.forEach((el, i) => {
      el.style.left = wide ? `${x0 + i * gap}px` : "50%";
      el.style.top = `${railY + (wide ? 30 : 30)}px`;
    });
  };

  const memo = new WeakMap<Element, string>();
  const put = (el: HTMLElement | undefined, transform: string, opacity = 1) => {
    if (!el) return;
    const key = transform + opacity.toFixed(3);
    if (memo.get(el) === key) return;
    memo.set(el, key);
    el.style.transform = transform;
    el.style.opacity = opacity.toFixed(3);
  };
  const flag = (el: HTMLElement, name: string, on: boolean) => {
    if ((el.dataset[name] === "true") !== on) el.dataset[name] = String(on);
  };

  const wave: Wave = { x: 0, y: 0, r: 0, amp: 0 };

  /** Section 2. f runs 0..4 through the stops, then a little past for the calm. */
  const drawJob = (f: number, time: number) => {
    const i = clamp(Math.floor(f), 0, 4), m = i < 4 ? seg(f - i, 0.36, 0.98) : 0; // m: progress of this change
    const at = (k: number) => (i === k ? m : f >= k + 1 ? 1 : 0);
    const a = at(0), b = at(1), c = at(2), d = at(3);

    const travel = i + smooth(m), wx = travel * gap;
    const cam = wide ? 0 : -wx;
    put(world, `translate3d(${cam.toFixed(1)}px,0,0)`);
    const run = bump(m);
    const slam = seg(d, 0.6, 0.72), after = d >= 1 ? seg(f, 4, 4.5) : 0;
    const hit = d > 0.6 ? Math.exp(-seg(d, 0.6, 1) * 5) * Math.sin(seg(d, 0.6, 1) * 22) : 0;
    const lift = run * (wide ? 16 : 22);
    put(rig, `translate3d(${(x0 + wx).toFixed(1)}px,${(railY + waveY(wx) - RAIL * z - lift + hit * 7).toFixed(1)}px,0) rotate(${(-run * 5).toFixed(2)}deg) scale(${z.toFixed(3)})`);

    // 1 → 2. The phone folds shut around the name; the day opens out of it.
    const ring = f < 0.36 ? Math.max(0, Math.sin(time * 4.2)) * Math.sin(time * 46) * 2.2 : 0;
    const fold = inCubic(seg(a, 0, 0.42)) * 92;
    put(part.phoneTop, `rotate(${ring.toFixed(2)}deg) rotateX(${(-fold).toFixed(1)}deg)`, a < 0.42 ? 1 : 0);
    put(part.phoneBot, `rotate(${ring.toFixed(2)}deg) rotateX(${fold.toFixed(1)}deg)`, a < 0.42 ? 1 : 0);
    const open = outBack(seg(a, 0.4, 0.92), 1.5);

    // 2 → 3. The day's dark header drops like a press, flattens the page and becomes the shelf.
    const press = inCubic(seg(b, 0.06, 0.42)), squash = bump(seg(b, 0.42, 0.62));
    const gridUp = open * (1 - press);
    put(part.grid, `scale(${lerp(0.75, 1, open).toFixed(3)},${Math.max(0.001, gridUp).toFixed(3)})`, a > 0.4 && b < 0.42 ? 1 : 0);
    const drop = seg(c, 0, 0.3);
    put(part.bar,
      `translateY(${(lerp(92 * (1 - open), 0, open > 0 ? 1 : 0) + press * 212 + inCubic(drop) * 90).toFixed(1)}px) scale(${(lerp(0.75, 1, open) * lerp(1, 1.14, press) + squash * 0.05).toFixed(3)},${(lerp(1, 0.52, press) * (1 - squash * 0.35)).toFixed(3)}) rotate(${(drop * 5).toFixed(2)}deg)`,
      a > 0.4 ? 1 - drop : 0);
    put(part.barInk, "none", 1 - seg(press, 0.1, 0.6));

    // The part springs up off the shelf.
    const up = outBack(seg(b, 0.44, 0.86), 2.1);
    const rise = seg(b, 0.44, 0.6);
    put(part.boxes, `translateY(${(lerp(26, 0, outBack(seg(b, 0.55, 0.95))) + drop * 40).toFixed(1)}px) scale(${outBack(seg(b, 0.52, 0.92)).toFixed(3)})`, b > 0.52 ? 1 - drop : 0);

    // 3 → 4. It tips on its side, shrinks to a paper roll, and the invoice runs out of it.
    const tip = smooth(seg(c, 0.04, 0.42));
    put(part.tank,
      `translateY(${lerp(0, -114, tip).toFixed(1)}px) rotate(${(tip * 90).toFixed(1)}deg) scale(${(lerp(1, 0.31, tip) * (1 + (1 - rise) * -0.25)).toFixed(3)},${(up * lerp(1, 1.24, tip)).toFixed(3)})`,
      b > 0.44 && c < 0.42 ? 1 : 0);
    put(part.tankPaper, "none", seg(c, 0.12, 0.38));
    const unroll = outCubic(seg(c, 0.4, 0.94));

    // 4 → 5. The paper pulls taut, spins, and snaps down as money.
    const taut = bump(seg(d, 0, 0.3)), spin = inCubic(seg(d, 0.16, 0.46));
    const paperT = `scale(${(1 - taut * 0.05).toFixed(3)},${(1 + taut * 0.09 - spin * 0.34).toFixed(3)}) rotateY(${(spin * 90).toFixed(1)}deg)`;
    const paperOn = c > 0.4 && d < 0.46 ? 1 : 0;
    put(part.paper, paperT, paperOn);
    put(part.paperIn, `translateY(${(-100 * (1 - unroll)).toFixed(2)}%)`);
    put(part.roll, `scale(${(1 + (1 - unroll) * 0.02).toFixed(3)},${(lerp(1, 0.55, unroll) * (1 - spin)).toFixed(3)})`, paperOn);
    const fall = seg(d, 0.46, 0.6);
    put(part.pay, `rotateY(${(-90 * (1 - outCubic(fall))).toFixed(1)}deg) scale(${(lerp(1.5, 1, inCubic(fall)) + hit * 0.05).toFixed(3)},${(lerp(1.5, 1, inCubic(fall)) - hit * 0.07).toFixed(3)})`, d > 0.46 ? 1 : 0);
    put(part.check, `scale(${outBack(seg(d, 0.68, 0.9), 2.6).toFixed(3)})`, d > 0.68 ? 1 : 0);
    const blast = outCubic(seg(d, 0.6, 1)), settle = after;
    bits.forEach((el, k) => {
      const ang = (k / bits.length) * Math.PI * 2 + k * 0.7, far = 120 + ((k * 53) % 90);
      put(el, `translate3d(${(Math.cos(ang) * far * blast * 1.25).toFixed(1)}px,${(Math.sin(ang) * far * blast * 0.9 + blast * blast * 40 + settle * 70).toFixed(1)}px,0) rotate(${(blast * (k % 2 ? 160 : -200)).toFixed(0)}deg) scale(${lerp(0.4, 1, blast).toFixed(2)})`, d > 0.6 ? (1 - settle) * (1 - seg(blast, 0.9, 1) * 0.25) : 0);
    });
    put(part.halo, `scale(${(1 + run * 0.12).toFixed(3)})`, 0.9 - run * 0.25);
    put(part.shadow, `scaleX(${(1 - run * 0.25).toFixed(3)})`, 0.55 - run * 0.3);

    // The name rides through every change.
    const [t0, t1] = [TAGS[i], TAGS[Math.min(4, i + 1)]];
    const tk = i === 3 ? seg(m, 0.3, 0.6) : i === 1 ? outBack(seg(m, 0.4, 0.86), 1.5) : i === 2 ? smooth(seg(m, 0.34, 0.8)) : outBack(seg(m, 0.36, 0.8), 1.4);
    const pressTag = i === 1 ? inCubic(seg(m, 0.12, 0.42)) * (1 - seg(m, 0.42, 0.56)) : 0;
    const pinch = i === 0 ? bump(seg(m, 0.28, 0.56)) : i === 3 ? bump(seg(m, 0.24, 0.6)) : 0;
    put(part.tag, `translate(${lerp(t0[0], t1[0], tk).toFixed(1)}px,${(lerp(t0[1], t1[1], tk) + pressTag * 84).toFixed(1)}px) rotate(${(lerp(t0[2], t1[2], tk) + ring).toFixed(2)}deg) scale(${(1 + pinch * 0.12 + pressTag * 0.08).toFixed(3)},${(1 - pinch * 0.08 - pressTag * 0.45 + hit * 0.06).toFixed(3)})`);

    const off = length * (1 - (wx + gap) / (gap * 6.2));
    drawn.forEach((p) => (p.style.strokeDashoffset = off.toFixed(1)));
    nodes.forEach((el, k) => flag(el, "done", f >= k - 0.06));
    ticks.forEach((el, k) => flag(el, "done", f >= k - 0.06));
    caps.forEach((el, k) => {
      const show = k === 0 ? 1 : seg(f, k - 0.22, k - 0.04);
      const leave = wide || k === 4 ? 0 : seg(f, k + 0.36, k + 0.52);
      const dim = wide && k < 4 ? 1 - 0.38 * seg(f, k + 0.5, k + 0.8) : 1;
      put(el, `translate(-50%,${((1 - outCubic(show)) * 16 - leave * 12).toFixed(1)}px)`, show * (1 - leave) * dim);
    });

    // Paid: the sunset breaks across the whole screen, then settles warm.
    const go = seg(d, 0.6, 1) * 0.55 + after * 0.45;
    wave.r = (1 - (1 - go) ** 1.5) * Math.hypot(W, H) * 1.15;
    wave.amp = d > 0.6 ? lerp(1.1, 0.62, after) * slam : 0;
    // The panel itself turns to glass so the real sky comes through it.
    put(part.back, "none", d > 0.6 ? lerp(1 - 0.94 * seg(go, 0, 0.1), 0.62, smooth(seg(go, 0.45, 1))) : 1);
    put(panel, `scale(${(1 + hit * 0.012).toFixed(4)})`);
  };

  let s = scrollY, last = 0, raf = 0, tock = 0, dead = false;
  const wake = () => {
    if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(frame);
  };

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const y = scrollY, away = y - s;
    // Fingers get the raw position. A mouse wheel moves in jumps, so the job eases after it.
    s = coarse || Math.abs(away) > H * 1.5 || Math.abs(away) < 0.4 ? y : s + away * (1 - Math.exp(-dt * 14));
    const time = now / 1000, moving = s !== y;

    const glows: Glow[] = [];
    let seen = false;
    for (const el of lit) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -H * 0.5 || r.top > H * 1.5) continue;
      if (r.bottom > 0 && r.top < H * 1.2) seen = true;
      for (const g of (wide && el.dataset.glowWide ? el.dataset.glowWide : el.dataset.glow ?? "").split(";")) {
        const [gx, gy, rx, ry, heat] = g.split(",").map(Number);
        glows.push({ x: r.left + gx * r.width, y: r.top + gy * r.height, rx: rx * W, ry: ry * H, heat });
      }
    }

    const u = (s - jobTop) / jobRun;
    const inJob = s > jobTop - H * 1.3 && s < jobTop + jobRun + H * 1.1;
    wave.amp = 0;
    if (inJob) {
      drawJob(clamp((u - 0.03) / 0.205, 0, 4.7), time);
      const pinned = clamp(jobTop - y, -1e9, 1e9) > 0 ? jobTop - y : Math.min(0, jobTop + jobRun - y);
      wave.x = W / 2 + (wide ? PW * 0.38 : 0);
      wave.y = pinned + H * 0.55;
    }

    const sk = clamp((y + H * 0.72 - stepTop) / stepRun);
    put(stepLine, wide ? `scaleX(${sk.toFixed(4)})` : `scaleY(${sk.toFixed(4)})`);
    stepItems.forEach((el, k) => flag(el, "done", sk > (wide ? k / 3 + 0.04 : k / 3 + 0.03)));

    // Drifting colour needs no more than 30 frames a second.
    if (seen && (moving || awake > 0 || tock++ % 2 === 0)) sunset.draw(glows, wave, time);
    if (awake > 0) awake--;
    if (seen || moving || inJob) wake();
    else last = 0;
  }

  let awake = 4;
  const onScroll = () => {
    awake = 4;
    wake();
  };
  const onVisible = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    onScroll();
  };
  const ro = new ResizeObserver(() => {
    measure();
    onScroll();
  });

  // Quick entrances, and loops that only run while you can see them.
  const rise = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      (e.target as HTMLElement).dataset.in = "true";
      rise.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -9% 0px" });
  const loop = new IntersectionObserver((es) => {
    for (const e of es) (e.target as HTMLElement).dataset.on = String(e.isIntersecting);
  });
  all("[data-rise]").forEach((el) => rise.observe(el));
  all("[data-loop]").forEach((el) => loop.observe(el));

  measure();
  ro.observe(root);
  ro.observe(panel);
  addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisible);
  frame(performance.now());

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    rise.disconnect();
    loop.disconnect();
    removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisible);
    sunset.destroy();
  };
}
