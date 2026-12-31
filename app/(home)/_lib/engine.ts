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

/** The tour starts this far into its scroll, and each screen takes this much of it. */
const LEAD = 0.02, STEP = 0.146;

export function startPage(root: HTMLElement): () => void {
  const one = (sel: string) => root.querySelector(sel) as HTMLElement;
  const all = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];

  const canvas = one("[data-sunset]") as HTMLCanvasElement;
  const sunset = createSunset(canvas);
  const lit = all("[data-glow]");
  const tour = one("[data-tour]"), panel = one("[data-panel]"), back = one("[data-back]");
  const strip = one("[data-strip]"), pill = one("[data-pill]"), tabs = all("[data-go]");
  const titles = all("[data-title]"), tiles = all("[data-tile]");
  const screens = all("[data-screen]").map((el) => ({
    el,
    at: NaN, // the moment it was last drawn for
    moves: [...el.querySelectorAll<HTMLElement>("[data-a]")].map((m) => {
      const [kind, start] = m.dataset.a!.split(",");
      return { m, kind, start: Number(start) };
    }),
  }));
  const END = screens.length - 1;
  const steps = one("[data-steps]"), stepLine = one("[data-step-line]"), stepItems = all("[data-step]");
  const coarse = matchMedia("(pointer: coarse)").matches;

  let W = 0, H = 0, wide = false;
  let tourTop = 0, tourRun = 1, stepTop = 0, stepRun = 1;
  let tabX: number[] = [], tabY: number[] = [], fold = { x: 0, y: 0, sx: 0.3, sy: 0.3 };

  const measure = () => {
    const y = scrollY;
    W = root.clientWidth;
    H = one("[data-stage]").offsetHeight; // 100svh, steady while the address bar moves
    wide = W >= 900;
    tourTop = tour.getBoundingClientRect().top + y;
    tourRun = tour.offsetHeight - H;
    const sr = steps.getBoundingClientRect();
    stepTop = sr.top + y;
    stepRun = sr.height;
    sunset.resize(W, Math.max(innerHeight, canvas.parentElement?.offsetHeight ?? 0));

    const room = strip.parentElement!.clientWidth;
    tabX = tabs.map((el) => clamp(room / 2 - el.offsetLeft - el.offsetWidth / 2, Math.min(0, room - strip.scrollWidth), 0));
    tabY = tabs.map((el) => el.offsetTop);

    // Where the last screen has to shrink to, to become its tile on the home screen.
    const tile = tiles[tiles.length - 1], screen = screens[END].el;
    let x = 0, top = 0;
    for (let el: HTMLElement | null = tile; el && el !== screen; el = el.offsetParent as HTMLElement | null) { x += el.offsetLeft; top += el.offsetTop; }
    fold = { x, y: top, sx: tile.offsetWidth / screen.offsetWidth, sy: tile.offsetHeight / screen.offsetHeight };
    screens.forEach((sc) => (sc.at = NaN));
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

  /** One moving piece inside a screen. t runs 0..1. */
  const move = (el: HTMLElement, kind: string, t: number) => {
    const e = outCubic(t);
    if (kind === "up") put(el, `translateY(${((1 - e) * 30).toFixed(1)}px)`, e);
    else if (kind === "gy") put(el, `scaleY(${e.toFixed(3)})`);
    else if (kind === "gx") put(el, `scaleX(${e.toFixed(3)})`);
    else if (kind === "pop") put(el, `scale(${lerp(0.5, 1, outBack(t, 2.2)).toFixed(3)})`, clamp(t * 3));
    else if (kind === "in") put(el, "none", t);
    else if (kind === "out") put(el, `scale(${(1 - t * 0.3).toFixed(3)})`, 1 - t);
    else if (kind === "drop") put(el, `translateY(${((1 - e) * -46).toFixed(1)}px)`, clamp(t * 2));
    else if (kind === "sheet") put(el, wide ? `translateX(${((1 - e) * 108).toFixed(1)}%)` : `translateY(${((1 - e) * 108).toFixed(1)}%)`);
    else if (kind === "shift") {
      // Picked up on Tuesday, put down on Thursday.
      const g = smooth(t), up = bump(t);
      put(el, `translate(calc(${(g * 200).toFixed(1)}% + ${(g * 12).toFixed(1)}px),${(-up * 26).toFixed(1)}px) rotate(${(up * 5).toFixed(2)}deg) scale(${(1 + up * 0.1).toFixed(3)})`);
    }
  };

  /** Section 2. f counts screens: 0 is the CRM, END is home, then a little calm. */
  const drawTour = (f: number) => {
    const i = Math.min(END, Math.floor(f)), m = i < END ? smooth(seg(f - i, 0.62, 1)) : 0;
    const home = i === END - 1 ? m : i === END ? 1 : 0;

    screens.forEach((sc, k) => {
      const t = clamp(f - k, -0.4, 1);
      if (sc.at === t) return;
      sc.at = t;
      const on = k === i || (k === i + 1 && m > 0);
      if (!on) put(sc.el, "none", 0);
      else if (k === END) put(sc.el, "none", 1);
      else if (k === i + 1) put(sc.el, `translate3d(0,${((1 - m) * 101).toFixed(2)}%,0)`);
      else if (k === END - 1) put(sc.el, `translate3d(${(fold.x * m).toFixed(1)}px,${(fold.y * m).toFixed(1)}px,0) scale(${lerp(1, fold.sx, m).toFixed(4)},${lerp(1, fold.sy, m).toFixed(4)})`, 1 - seg(m, 0.7, 0.92));
      else put(sc.el, `translate3d(0,${(-m * 3).toFixed(2)}%,0) scale(${(1 - m * 0.07).toFixed(4)})`, 1 - m * 0.75);
      for (const { m: el, kind, start } of sc.moves) move(el, kind, seg(f - k, start, start + 0.2));
    });

    // Home: the other five fly in and lock beside the one that just folded down.
    tiles.forEach((el, k) => {
      const last = k === tiles.length - 1;
      const t = last ? seg(home, 0.55, 0.75) : seg(f, END - 0.3 + k * 0.045, END + 0.02 + k * 0.045);
      const side = wide ? (k % 3) - 1 : k % 2 ? 1 : -1;
      if (last) put(el, "none", t);
      else put(el, `translate3d(${((1 - outBack(t, 1.3)) * side * 90).toFixed(1)}px,${((1 - outBack(t, 1.3)) * 120).toFixed(1)}px,0) scale(${lerp(1.35, 1, outCubic(t)).toFixed(3)})`, clamp(t * 2.5));
    });

    titles.forEach((el, k) => {
      const show = k === 0 ? 1 : seg(f, k - 0.24, k - 0.04), leave = k === END ? 0 : seg(f, k + 0.64, k + 0.8);
      put(el, `translateY(${((1 - outCubic(show)) * 34 - inCubic(leave) * 30).toFixed(1)}px)`, show * (1 - leave));
    });
    const near = m >= 0.5 ? i + 1 : i;
    tabs.forEach((el, k) => {
      if (el.hasAttribute("aria-current") !== (k === near)) el.toggleAttribute("aria-current", k === near);
    });
    const next = Math.min(END, i + 1);
    put(pill, `translateY(${lerp(tabY[i], tabY[next], m).toFixed(1)}px)`);
    put(strip, wide ? "none" : `translateX(${lerp(tabX[i], tabX[next], m).toFixed(1)}px)`);

    // Home lands: the sunset breaks across the screen, then settles warm.
    const go = seg(f, END - 0.06, END + 0.6);
    wave.r = (1 - (1 - go) ** 1.5) * Math.hypot(W, H) * 1.15;
    wave.amp = go > 0 ? lerp(1.1, 0.6, go) * seg(go, 0, 0.12) : 0;
    put(back, "none", 1 - 0.42 * seg(go, 0, 0.15) + 0.12 * smooth(seg(go, 0.5, 1)));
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
    // Fingers get the raw position. A mouse wheel moves in jumps, so the tour eases after it.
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

    const u = (s - tourTop) / tourRun;
    const inTour = s > tourTop - H * 1.3 && s < tourTop + tourRun + H * 1.1;
    wave.amp = 0;
    if (inTour) {
      drawTour(clamp((u - LEAD) / STEP, 0, END + 0.65));
      const pinned = tourTop - y > 0 ? tourTop - y : Math.min(0, tourTop + tourRun - y);
      // Gone by the time the next section's words arrive.
      wave.amp *= 1 - seg(y - tourTop - tourRun, 0, H * 0.3);
      wave.x = W / 2;
      wave.y = pinned + H * 0.55;
    }

    const sk = clamp((y + H * 0.72 - stepTop) / stepRun);
    put(stepLine, wide ? `scaleX(${sk.toFixed(4)})` : `scaleY(${sk.toFixed(4)})`);
    stepItems.forEach((el, k) => flag(el, "done", sk > (wide ? k / 3 + 0.04 : k / 3 + 0.03)));

    // Drifting colour needs no more than 30 frames a second.
    if (seen && (moving || awake > 0 || tock++ % 2 === 0)) sunset.draw(glows, wave, time);
    if (awake > 0) awake--;
    if (seen || moving) wake();
    else last = 0;
  }

  let awake = 4;
  const onGo = (e: Event) => {
    const tab = (e.target as Element).closest<HTMLElement>("[data-go]");
    if (tab) scrollTo({ top: tourTop + tourRun * (LEAD + STEP * (Number(tab.dataset.go) + 0.45)), behavior: "smooth" });
  };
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
  strip.addEventListener("click", onGo);
  addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisible);
  frame(performance.now());

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    rise.disconnect();
    loop.disconnect();
    strip.removeEventListener("click", onGo);
    removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisible);
    sunset.destroy();
  };
}
