import { JOBS, SLOTS } from "./jobs";
import { createSky, type RGB, type SkyName, type SkyState } from "./sky";
import { story } from "./store";

/**
 * The whole page runs from here: one loop, driven by native scroll position.
 * Nothing touches the scroll itself. Every frame is a pure function of where
 * you are (plus a clock for the night's flicker), so scrolling up plays it all
 * backward. The loop sleeps when nothing is moving.
 */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const outBack = (t: number, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
const noise = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const px = (n: number) => n.toFixed(1) + "px";
const move = (x: number, y: number, rest = "") => `translate3d(${px(x)},${px(y)},0)${rest}`;

type Pt = [number, number];

/** Centre of the road in the hero artwork (1456 x 816), far end first. */
const ART = { w: 1456, h: 816 };
const ART_ROAD: Pt[] = [[701, 599], [668, 609], [622, 624], [578, 645], [566, 668], [594, 692], [668, 720], [776, 746], [900, 776], [1040, 816]];

/** Scene 2 window homes as shares of the screen: phone, then desktop. */
const HOMES_S: Pt[] = [[.22, .36], [.72, .39], [.48, .5], [.16, .56], [.83, .56], [.3, .7], [.7, .69], [.13, .82], [.52, .82], [.87, .83], [.32, .93], [.72, .95]];
const HOMES_L: Pt[] = [[.1, .42], [.27, .56], [.4, .36], [.61, .4], [.76, .54], [.91, .38], [.13, .76], [.31, .86], [.42, .66], [.6, .72], [.74, .86], [.9, .72]];
/** When each window gets pulled in: a few stragglers, then the lot. */
const PULL_AT = [.3, .0, .5, .52, .17, .56, .42, .6, .54, .47, .62, .58];

/** Scene 3 beats, in screens scrolled past the start of the night. */
const HIT = 2.72;

const ROAD_COLORS: Record<SkyName, RGB> = {
  night: [255, 106, 98], first: [255, 226, 196], sunrise: [226, 44, 70],
  morning: [246, 74, 80], late: [255, 244, 226], bold: [255, 244, 226],
};

/** A smooth curve through the points. */
const curve = (p: Pt[]) => {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    const nums = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]];
    d += "C" + nums.map((n) => n.toFixed(1)).join(" ");
  }
  return d;
};

export function startStory(root: HTMLElement): () => void {
  const one = <T extends Element = HTMLElement>(sel: string) => root.querySelector(sel) as unknown as T;
  const all = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll(sel)] as unknown as T[];

  const canvas = one<HTMLCanvasElement>("[data-sky]");
  const art = one("[data-art]");
  const road = one<SVGSVGElement>("[data-road]");
  const track = one<SVGPathElement>("[data-track]");
  const lines = all<SVGPathElement>("[data-line]");
  const headDot = one<SVGGElement>("[data-head]");
  const fade = one<SVGLinearGradientElement>("[data-fade]");
  const s1 = one("[data-s='sunset']"), s2 = one("[data-s='night']"), s4 = one("[data-s='job']"), s5 = one("[data-s='money']");
  const s6 = one("[data-s='proof']"), s7 = one("[data-s='signs']"), faq = one("[data-s='faq']"), s8 = one("[data-s='form']");
  const heroCopy = one("[data-hero-copy]");
  const nightStage = one("[data-night-stage]"), nightHead = one("[data-night-head]");
  const pullHead = one("[data-pull-head]"), pullOne = one("[data-pull-one]");
  const wins = all("[data-win]"), badges = all("[data-badge]"), toasts = all("[data-toast]");
  const app = one("[data-app]"), appRows = all("[data-app-row]");
  const rig = one("[data-rig]"), token = one("[data-token]"), caps = all("[data-cap]"), faces = all("[data-face]");
  const bits = all("[data-bit]");
  const deals = all("[data-deal]"), totalEl = one("[data-total]");
  const towers = all("[data-tower]");
  const floors = towers.map((t) => [...t.querySelectorAll<HTMLElement>("[data-floor]")]);
  const signs = all("[data-sign]");
  const formTop = one("[data-form-top]");

  const sky = createSky(canvas);

  /*
   * The camera zooms the artwork 15x. Scale the <img> itself and Chrome redraws
   * it at 15x, runs out of graphics memory and leaves black holes on the way
   * back up. A canvas is one fixed texture, so zooming it costs nothing.
   */
  const artImg = art.querySelector("img") as HTMLImageElement;
  let film: HTMLCanvasElement | null = null;
  const placeFilm = () => {
    if (film) film.style.cssText = `position:absolute;left:${artBox.x}px;top:${artBox.y}px;width:${ART.w * artBox.k}px;height:${ART.h * artBox.k}px`;
  };
  const makeFilm = async () => {
    const copy = new Image();
    copy.src = artImg.currentSrc || artImg.src;
    await copy.decode();
    const bitmap = await createImageBitmap(copy);
    if (dead) return bitmap.close();
    const c = document.createElement("canvas");
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext("bitmaprenderer");
    if (!ctx) return;
    ctx.transferFromImageBitmap(bitmap);
    film = c;
    placeFilm();
    art.append(c);
    artImg.style.visibility = "hidden";
    onScroll();
  };
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  let W = 0, H = 0, L = 0, wide = false;
  let T = { s1: 0, s2: 0, s4: 0, s5: 0, s6: 0, s7: 0, faq: 0, s8: 0, form: 0 };
  let R4 = 1, R6 = 1, R7 = 1;
  let knots: Pt[] = [];
  let dealTops: number[] = [];
  let cardY = 0, winW = 0, winH = 0;
  let artBox = { k: 1, x: 0, y: 0 };

  const stopU = (i: number) => 0.06 + i * 0.2;

  const measure = () => {
    const y0 = window.scrollY;
    W = root.clientWidth;
    H = nightStage.offsetHeight; // 100svh: steady while the address bar moves
    L = art.offsetHeight; // 100lvh
    wide = W >= 900;
    const top = (el: Element) => el.getBoundingClientRect().top + y0;
    T = { s1: top(s1), s2: top(s2), s4: top(s4), s5: top(s5), s6: top(s6), s7: top(s7), faq: top(faq), s8: top(s8), form: top(formTop) };
    R4 = s4.offsetHeight - H;
    R6 = s6.offsetHeight - H;
    R7 = s7.offsetHeight - H;
    winW = wins[0].offsetWidth;
    winH = wins[0].offsetHeight;
    dealTops = deals.map((el) => top(el.parentElement as Element));
    cardY = H * (wide ? 0.56 : 0.665);

    const k = Math.max(W / ART.w, L / ART.h);
    artBox = { k, x: (W - ART.w * k) * (wide ? 0.5 : 0.4), y: (L - ART.h * k) * 0.5 };

    placeFilm();

    // The road, as [document y, x] knots with smooth bends between them.
    const mid = W / 2;
    const gutter = wide ? Math.max(40, (W - 1240) / 2 + 8) : 20;
    const jobX = wide ? W * 0.69 : mid;
    const swing = wide ? W * 0.13 : Math.min(60, W * 0.145);
    const fr = formTop.getBoundingClientRect();
    const formX = fr.left + fr.width / 2;
    const k2: Pt[] = [[T.s1, mid], [T.s2 - H * 0.2, mid]];
    for (let i = 1; i < 5; i++) k2.push([T.s2 + H * (0.1 + i * 0.42), mid + (i % 2 ? 1 : -1) * W * (wide ? 0.12 : 0.17)]);
    k2.push([T.s2 + H * 2.5, mid], [T.s4 - H * 0.35, mid]);
    for (let i = 0; i < 5; i++) {
      k2.push([T.s4 + stopU(i) * R4 + cardY, jobX]);
      if (i < 4) k2.push([T.s4 + (stopU(i) + 0.1) * R4 + cardY, jobX + (i % 2 ? -swing : swing)]);
    }
    k2.push([T.s5 - H + cardY + H * 0.08, jobX], [T.s5 + H * 0.04, gutter], [T.s6 - H * 0.1, gutter]);
    k2.push([T.s6 + H * 0.35, wide ? mid : gutter], [T.s7 - H * 0.2, wide ? mid : gutter]);
    k2.push([T.s7 + H * 0.45, mid], [T.s7 + H * 1.1, mid - W * 0.16], [T.s7 + H * 1.8, mid + W * 0.16], [T.faq - H * 0.35, mid]);
    k2.push([T.faq + 30, gutter], [T.form - (wide ? 250 : 150), gutter], [T.form - 16, formX], [T.form + 200, formX]);
    knots = [];
    for (const kn of k2) if (!knots.length || kn[0] > knots[knots.length - 1][0]) knots.push(kn);

    sky.resize(W, L);
    road.setAttribute("viewBox", `0 0 ${W} ${L}`);
    fade.setAttribute("y2", String(L));
  };

  const xAt = (y: number) => {
    if (y <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      if (y <= knots[i][0]) {
        const [y0, x0] = knots[i - 1], [y1, x1] = knots[i];
        return lerp(x0, x1, smooth((y - y0) / (y1 - y0)));
      }
    }
    return knots[knots.length - 1][1];
  };

  const memo = new WeakMap<Element, string>();
  /** Writes transform + opacity, only when they change, and hides what is invisible. */
  const put = (el: HTMLElement | undefined, transform: string, opacity = 1) => {
    if (!el) return;
    const key = transform + opacity.toFixed(3);
    if (memo.get(el) === key) return;
    memo.set(el, key);
    el.style.transform = transform;
    el.style.opacity = opacity.toFixed(3);
    el.style.visibility = opacity < 0.004 ? "hidden" : "";
  };
  const text = (el: HTMLElement, v: string) => {
    if (el.textContent !== v) el.textContent = v;
  };

  let s = window.scrollY, last = 0, raf = 0, shown = story.total, roadColor = "", dead = false;
  const slip = [1, 1, 1];
  const fadeMemo: string[] = [];

  const wake = () => {
    if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(frame);
  };

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const y = window.scrollY;
    // Fingers get the raw position. A mouse wheel moves in steps, so ease it.
    const gap = y - s;
    s = coarse || Math.abs(gap) > H * 2.5 || Math.abs(gap) < 0.4 ? y : s + gap * (1 - Math.exp(-dt * 13));
    const time = now / 1000;
    let awake = s !== y;

    const q = (s - T.s2) / H; // screens into the night
    const u4 = (s - T.s4) / R4;
    const f = (u4 - 0.06) / 0.2; // which stop of the job: 0..4
    const st: SkyState = { a: "night", b: "night", t: 0, radial: false, cover: 1, sun: [0.5, 0.72, 0], glow: 0, ring: -1, flash: 0, stars: 0, time };

    /* ---- which sky ---- */
    const turns: [number, number, SkyName, boolean][] = [
      [T.s2 + H * HIT, H * 0.4, "first", true],
      [T.s2 + H * 3.45, H * 0.75, "sunrise", false],
      [T.s4 + R4 * 0.93, H * 0.95, "morning", false],
      [T.s7 - H * 0.75, H * 0.8, "late", false],
      [T.faq + H * 0.1, H * 0.8, "bold", false],
    ];
    for (const [at, len, to, radial] of turns) {
      if (s < at) break;
      st.a = st.b;
      st.b = to;
      st.t = clamp((s - at) / len);
      st.radial = radial;
    }

    /* ---- 1. sunset ---- */
    const p1 = clamp((s - T.s1) / (T.s2 - T.s1));
    if (p1 < 1) {
      const z = Math.exp(Math.log(15) * Math.min(1, p1 / 0.62) ** 1.3);
      const crest: Pt = [artBox.x + ART_ROAD[0][0] * artBox.k, artBox.y + ART_ROAD[0][1] * artBox.k];
      const go = smooth(seg(p1, 0, 0.5));
      const chunky = z > 1.7 ? "pixelated" : "";
      if (film && film.style.imageRendering !== chunky) film.style.imageRendering = chunky;
      const fx = lerp(crest[0], W / 2, go), fy = lerp(crest[1], H * 0.45, go);
      put(art, move(fx - crest[0] * z, fy - crest[1] * z, ` scale(${z.toFixed(4)})`));
      put(heroCopy, move(0, -p1 * H * 0.55), 1 - seg(p1, 0.12, 0.27));
      st.cover = seg(p1, 0.3, 0.56);
      const project = (ax: number, ay: number): Pt => [fx + (artBox.x + ax * artBox.k - crest[0]) * z, fy + (artBox.y + ay * artBox.k - crest[1]) * z];
      drawRoad(q, u4, smooth(seg(p1, 0.28, 0.56)), project, seg(p1, 0.04, 0.26));
    } else {
      put(art, "none", 0);
      put(heroCopy, "none", 0);
      drawRoad(q, u4, 1, null, 1);
    }

    /* ---- 2 + 3. night, then the pull ---- */
    if (q > -1 && q < 5.3) {
      const live = q < HIT;
      const loud = smooth(seg(q, 0.05, 1.5));
      const pull = seg(q, 1.62, 2.62);
      const drainX = W / 2, drainY = H * 0.72;
      const homes = wide ? HOMES_L : HOMES_S;
      let fed = 0;
      wins.forEach((el, i) => {
        const on = smooth(seg(q, -0.72 + i * 0.055, -0.5 + i * 0.055));
        if (!live || on === 0) {
          put(el, "none", 0);
          return;
        }
        const k = seg(pull, PULL_AT[i], PULL_AT[i] + 0.36);
        const amp = 3 + loud * 9;
        const shake = loud * loud * 5 * (1 - k);
        const beat = Math.floor(time * (6 + loud * 16) + i * 3.3);
        let x = homes[i][0] * W + Math.sin(time * 0.7 + i * 1.9) * amp + (noise(beat) - 0.5) * shake;
        let yy = homes[i][1] * H + Math.cos(time * 0.9 + i * 2.3) * amp + (noise(beat + 50) - 0.5) * shake;
        // The noise closes in on the headline before the pull.
        x = lerp(x, W / 2, loud * (wide ? 0.13 : 0.07));
        yy = lerp(yy, H * 0.46, loud * 0.2);
        let rot = (noise(i + 9) - 0.5) * (5 + loud * 12), sx = 1 + loud * 0.16, sy = sx;
        if (k > 0) {
          const e = k * k * k;
          const dx = drainX - x, dy = drainY - yy, far = Math.hypot(dx, dy) || 1;
          const back = Math.sin(Math.min(1, k * 2.4) * Math.PI) * -16; // a wind-up before it goes
          const curl = Math.sin(e * Math.PI) * (i % 2 ? 1 : -1) * Math.min(90, far * 0.3);
          const ang = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
          x += dx * e + (dx / far) * back - (dy / far) * curl;
          yy += dy * e + (dy / far) * back + (dx / far) * curl;
          rot = lerp(rot, ang < -90 ? ang + 180 : ang > 90 ? ang - 180 : ang, smooth(seg(k, 0.15, 0.6)));
          sx = lerp(sx, 0.05, smooth(seg(k, 0.35, 1)));
          sy = lerp(sy, 1.9, smooth(seg(k, 0.3, 0.75))) * (1 - 0.8 * seg(k, 0.82, 1));
          fed += smooth(k);
        }
        const flick = noise(beat + i * 7) > 0.86 - loud * 0.12 ? 0.62 : 1;
        put(el, move(x - winW / 2, yy - winH / 2, ` rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`), on * (k > 0 ? 1 - seg(k, 0.95, 1) : flick));
        text(badges[i], String(Math.round(1 + (3 + noise(i) * 60) * loud ** 1.6)));
      });
      toasts.forEach((el, i) => {
        const at = 0.35 + i * 0.1;
        const k = outBack(seg(q, at, at + 0.1));
        const gone = seg(pull, 0.1 + i * 0.03, 0.34 + i * 0.03) ** 2;
        const tx = lerp((wide ? 0.16 + noise(i + 3) * 0.68 : 0.27 + noise(i + 3) * 0.46) * W, drainX, gone);
        const ty = lerp((0.24 + noise(i + 21) * 0.62) * H, drainY, gone);
        const spin = ((noise(i + 4) - 0.5) * 12).toFixed(1);
        put(el, move(tx, ty, ` translate(-50%,-50%) rotate(${spin}deg) scale(${Math.max(0, k * (1 - gone * 0.9)).toFixed(3)})`), k > 0.02 && gone < 1 && live ? 1 : 0);
      });

      const hush = seg(q, 2.56, 2.7); // the breath before impact
      const hit = seg(q, HIT, 3.1);
      if (live) {
        st.stars = 0.9 * (1 - loud * 0.5);
        st.sun = [0.5, drainY / L, 0];
        st.glow = Math.min(1.15, fed * 0.11) * (1 - hush * 0.82);
        if (q > -0.75) awake = true;
      } else {
        const up = smooth(seg(q, 2.95, 4));
        st.ring = hit < 1 ? outCubic(hit) * 1.5 : -1;
        st.flash = 0.95 * (1 - outCubic(seg(q, HIT, 2.86)));
        st.glow = lerp(1.3, 0.35, outCubic(hit));
        st.sun = [0.5, lerp(drainY / L, wide ? 0.55 : 0.42, up), outBack(seg(q, HIT, 2.95), 2.2) * (wide ? 0.3 : 0.23)];
      }
      const jolt = live ? 0 : (1 - seg(q, HIT, 3.02)) ** 2;
      put(nightStage, jolt ? move(Math.sin(q * 150) * 9 * jolt, Math.cos(q * 120) * 16 * jolt) : "none");

      put(nightHead, `scale(${(1 - 0.04 * loud).toFixed(3)})`, 1 - seg(q, 1.5, 1.68));
      const say = seg(q, 1.7, 1.86);
      put(pullHead, move(0, (1 - outCubic(say)) * 20), say);
      pullHead.dataset.day = String(q > 3.94 || (q >= HIT && q < 2.8));
      put(pullOne, `scale(${lerp(1.9, 1, outBack(seg(q, HIT, 2.88), 1.2)).toFixed(3)})`, live ? 0 : 1);

      const rise = seg(q, 2.84, 3.34), r = outBack(rise, 1.15);
      put(app, `translate3d(0,${px(lerp(drainY + H * 0.12, H * (wide ? 0.62 : 0.6), r))},0) translate(-50%,-50%) perspective(900px) rotateX(${((1 - r) * 62).toFixed(2)}deg) scale(${lerp(0.16, 1, r).toFixed(3)})`, Math.min(1, rise * 6));
      appRows.forEach((el, i) => {
        const k = seg(q, 2.88 + i * 0.06, 3.0 + i * 0.06);
        put(el, move(0, (1 - outBack(k)) * 26), k);
      });
    }

    /* ---- 4. follow one job ---- */
    if (u4 > -0.4 && u4 < 1.35) {
      const stops = JOBS[story.trade].stops;
      const docY = Math.min(s, T.s5 - H) + cardY;
      const lean = clamp((xAt(docY + 24) - xAt(docY - 24)) / 48, -1, 1);
      const enter = outBack(seg(f, -0.95, -0.45), 1.2);
      put(rig, move(xAt(docY), cardY - (1 - enter) * H * 0.3, ` rotate(${(-lean * 15).toFixed(2)}deg)`), seg(f, -0.95, -0.75));
      const at = clamp(Math.floor(f), 0, 3);
      const k = smooth(seg(f - at, 0.36, 0.66));
      const from = SLOTS[stops[at].kind], to = SLOTS[stops[at + 1].kind];
      put(token, move(lerp(from[0], to[0], k), lerp(from[1], to[1], k), ` scale(${(1 + Math.sin(k * Math.PI) * 0.12).toFixed(3)})`));
      faces.forEach((el, i) => {
        // Each object folds into the name tag, and the next unfolds out of it.
        const open = i === 0 ? 1 : seg(f, i - 0.5, i - 0.24);
        const shut = i === 4 ? 0 : seg(f, i + 0.32, i + 0.5);
        const [ox, oy] = SLOTS[stops[i].kind];
        const v = shut > 0 ? 1 - shut ** 3 : outBack(open, 1.9);
        el.style.transformOrigin = `${150 + ox}px ${125 + oy}px`;
        put(el, `scale(${lerp(0.62, 1, v).toFixed(3)},${Math.max(0.02, v).toFixed(3)})`, open > 0 && shut < 1 ? 1 : 0);
        put(caps[i], move(0, (1 - outCubic(open)) * 18 - shut * 18), Math.min(seg(open, 0.1, 0.7), 1 - seg(shut, 0, 0.6)));
      });
      const b = seg(f, 3.98, 4.7);
      bits.forEach((el, i) => {
        const a = (i / bits.length) * Math.PI * 2 + noise(i) * 0.5;
        const reach = (wide ? 250 : 205) * (0.55 + noise(i + 40) * 0.6);
        const e = outCubic(b);
        const bx = Math.cos(a) * reach * e, by = 40 + Math.sin(a) * reach * 0.8 * e - 90 * e + 210 * b * b;
        put(el, move(bx, by, ` rotate(${((noise(i + 7) - 0.5) * 360 * e).toFixed(1)}deg) scale(${(0.5 + 0.6 * Math.min(1, b * 5)).toFixed(3)})`), Math.min(seg(b, 0, 0.06), 1 - seg(b, 0.72, 1)));
      });
    }

    /* ---- the sun crosses the morning ---- */
    if (q >= 4) {
      const day = clamp((s - (T.s2 + H * 4)) / (T.s5 + H * 0.4 - (T.s2 + H * 4)));
      const grow = smooth(seg(day, 0, 0.16));
      st.sun = [
        lerp(0.5, wide ? 0.69 : 0.82, grow) + (wide ? 0.12 : 0) * day,
        lerp(wide ? 0.55 : 0.42, wide ? 0.3 : 0.4, grow) - day * 0.24,
        lerp(wide ? 0.3 : 0.23, wide ? 0.13 : 0.085, grow) * (1 - seg(day, 0.93, 1)),
      ];
      st.glow = lerp(0.35, 0.16, grow) * (1 - seg(day, 0.85, 1));
    }

    /* ---- 5. catch the money ---- */
    if (s > T.s5 - H * 1.2 && s < T.s6 + H * 0.2) {
      deals.forEach((el, i) => {
        const want = story.caught[i] ? 0 : 1;
        if (Math.abs(slip[i] - want) > 0.002) {
          slip[i] += (want - slip[i]) * (1 - Math.exp(-dt * 16));
          awake = true;
        } else slip[i] = want;
        const foot = s + H - dealTops[i]; // how far the card is up from the bottom edge
        const inn = outBack(seg(foot, H * 0.02, H * 0.34), 1);
        const drop = seg(foot, H * 0.36, H * 1.15) * slip[i];
        const side = i % 2 ? -1 : 1;
        put(el, move((1 - inn) * side * W * 0.7 + drop * side * 16, drop * drop * 10, ` rotate(${(side * drop * 6.5 + (1 - inn) * side * 14).toFixed(2)}deg)`));
      });
    }
    if (Math.abs(shown - story.total) > 0.5) {
      shown += (story.total - shown) * (1 - Math.exp(-dt * 7));
      awake = true;
    } else shown = story.total;
    text(totalEl, "$" + Math.round(shown).toLocaleString("en-US"));

    /* ---- 6. two businesses go up ---- */
    const u6 = (s - T.s6) / R6;
    if (u6 > -0.5 && u6 < 1.4) {
      towers.forEach((tower, j) => {
        if (wide) put(tower, "none");
        else {
          const out = j === 0 ? smooth(seg(u6, 0.39, 0.49)) : 0;
          put(tower, move(-out * W * 1.05, 0), out < 1 ? 1 : 0);
        }
        floors[j].forEach((el, i) => {
          const at = (j === 0 ? -0.1 : 0.45) + i * 0.072;
          const k = seg(u6, at, at + 0.075), fall = k * k;
          const land = seg(u6, at + 0.075, at + 0.125);
          const squash = Math.sin(land * Math.PI * 2) * (1 - land) * 0.13;
          put(el, move(0, -(1 - fall) * H * 0.75, ` rotate(${((1 - fall) * (i % 2 ? 7 : -7)).toFixed(2)}deg) scale(${(1 + squash * 0.5).toFixed(3)},${(1 - squash).toFixed(3)})`), seg(k, 0, 0.25));
        });
      });
    }

    /* ---- 7. three signs ---- */
    const u7 = (s - T.s7) / R7;
    if (u7 > -0.6 && u7 < 1.6) {
      signs.forEach((el, i) => {
        const c = 0.1 + i * 0.36; // fully arrived
        const k = seg(u7, c - (i ? 0.21 : 0.32), c);
        const by = i === 2 ? 0 : seg(u7, c + 0.13, c + 0.27);
        const side = i % 2 ? 1 : -1;
        const size = k < 1 ? 0.05 + 0.95 * k ** 2.6 : 1 + by * by * 2.4;
        const wob = seg(u7, c - 0.03, c + 0.1);
        put(el, move(side * by * by * W * 0.95, lerp(-H * 0.1, 0, k) + by * by * H * 0.25, ` scale(${size.toFixed(3)}) rotate(${(Math.sin(wob * Math.PI * 3) * (1 - wob) * 2.2).toFixed(2)}deg)`), Math.min(seg(k, 0, 0.12), 1 - seg(by, 0.7, 1)));
      });
    }

    sky.draw(st);
    const ct = smooth(seg(st.t, 0.3, 0.8)), ca = ROAD_COLORS[st.a], cb = ROAD_COLORS[st.b];
    const c = `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], ct))).join(" ")})`;
    if (c !== roadColor) road.style.color = roadColor = c;
    if (awake) wake();
  }

  function drawRoad(q: number, u4: number, m: number, project: ((x: number, y: number) => Pt) | null, alpha: number) {
    // The bright line runs to here; past it only the faint track shows.
    let head = L + 40;
    if (q > 1.9 && q < HIT) head = H * 0.72;
    else if (q >= HIT) {
      // Out of the light, the road runs on down the page, then the job picks it up.
      head = lerp(H * 0.72, L + 40, smooth(seg(q, 2.95, 3.4)));
      head = lerp(head, cardY, smooth(seg(s, T.s4 - H * 0.7, T.s4)));
      head = lerp(head, H * 0.62, seg(s, T.s4 + R4, T.s5));
      head = lerp(head, H * 0.5, seg(s, T.s6 - H * 0.6, T.s6));
    }
    const stop = T.form - s; // the road ends at the form
    head = Math.min(head, stop);
    const N = 26;
    const pts = (end: number) => {
      const out: Pt[] = [];
      for (let i = 0; i <= N; i++) {
        const yy = lerp(-30, end, i / N);
        let P: Pt = [xAt(yy + s), yy];
        if (project) {
          const a = (i / N) * (ART_ROAD.length - 1), j = Math.min(ART_ROAD.length - 2, Math.floor(a));
          const A = project(lerp(ART_ROAD[j][0], ART_ROAD[j + 1][0], a - j), lerp(ART_ROAD[j][1], ART_ROAD[j + 1][1], a - j));
          P = [lerp(A[0], P[0], m), lerp(A[1], P[1], m)];
        }
        out.push(P);
      }
      return out;
    };
    const d = curve(pts(Math.max(-20, head)));
    for (const l of lines) l.setAttribute("d", d);
    track.setAttribute("d", project ? "" : curve(pts(Math.min(L + 40, stop))));
    road.style.opacity = alpha.toFixed(3);
    headDot.setAttribute("transform", `translate(${xAt(head + s).toFixed(1)} ${head.toFixed(1)})`);
    headDot.style.opacity = project || q < 1.9 || head >= stop ? "0" : "1";
    // Rub the line out where words sit on top of it.
    const gaps: [number, number, number][] = []; // from, to, how much line stays
    const night = T.s2 - s, job = T.s4 - s;
    if (q < HIT) {
      if (night < H) gaps.push([night < H * 0.08 ? -99 : night + H * 0.06, Math.max(0, night) + H * 0.09 + (wide ? 120 : 116), 0]);
    } else if (job > 0) gaps.push([-99, Math.min(0, job - H) + H * 0.6, 0]);
    if (job < H && u4 < 1.3) {
      const pin = u4 > 1 ? T.s5 - H - s : Math.max(0, job); // where the pinned stage is
      if (!wide) gaps.push([pin < H * 0.08 ? -99 : pin + H * 0.05, pin + H * 0.07 + 175, 0]);
      const z = wide ? 1.5 : 1, f = (u4 - 0.06) / 0.2;
      // The caption fades while the card is changing, so the line fills back in.
      const talk = f < 0 || f > 4 ? 1 : 1 - seg(Math.sin((f % 1) * Math.PI), 0.9, 0.98);
      const capTop = pin + cardY - 212 * z;
      const above = gaps[gaps.length - 1]?.[1] ?? -99;
      gaps.push([capTop - above < 90 ? above : capTop, pin + cardY - 112 * z, 1 - talk]);
    }
    const built = T.s6 - s;
    if (wide && built < H && s < T.s7) gaps.push([built < H * 0.08 ? -99 : built + H * 0.05, Math.max(0, built) + H * 0.06 + W * 0.1 + 30, 0]);
    const stops: [number, number][] = [];
    let from = -100;
    for (const [a, b, o] of gaps.sort((m1, m2) => m1[0] - m2[0])) {
      if (b <= from) continue;
      if (a > from) stops.push([a - 48, 1]);
      stops.push([Math.max(a, from), o], [b, o], [b + 48, 1]);
      from = b + 48;
    }
    for (let i = 0; i < fade.children.length; i++) {
      const [at, o] = stops[i] ?? [L * 2, stops.length ? stops[stops.length - 1][1] : 1];
      const stopEl = fade.children[i];
      const v = clamp(at / L).toFixed(4) + "|" + o;
      if (fadeMemo[i] === v) continue;
      fadeMemo[i] = v;
      stopEl.setAttribute("offset", clamp(at / L).toFixed(4));
      stopEl.setAttribute("stop-opacity", String(o));
    }
  }

  const onScroll = () => {
    if (!raf) last = 0;
    wake();
  };
  const onVisible = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    onScroll();
  };
  // Watches width, 100svh and page height. The address bar changes none of them.
  const ro = new ResizeObserver(() => {
    measure();
    onScroll();
  });

  measure();
  story.kick = onScroll;
  ro.observe(root);
  ro.observe(nightStage);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisible);
  frame(performance.now());
  // If the copy fails, the plain image still zooms.
  makeFilm().catch(() => {});

  return () => {
    dead = true;
    film?.remove();
    artImg.style.visibility = "";
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisible);
    story.kick = () => {};
    sky.destroy();
  };
}
