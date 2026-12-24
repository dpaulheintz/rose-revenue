/** Tiny pixel pictures, drawn from letters: each letter is a colour, a dot is empty. */
const INK: Record<string, string> = {
  c: "#fc5f60", d: "#c93a52", g: "#ffd27a", y: "#f2a53c", k: "#1b1226", w: "#fff6ea", e: "#2f6b48", l: "#7fbf8b", p: "#5a3a7a", s: "#a9d9ea",
};

const ART = {
  sun: ["....cccc....", "..cccccccc..", ".cccccccccc.", "cccccccccccc", "cccccccccccc", "............", "c.c.c..c.c.c"],
  coin: ["..gggg..", ".gyyyyg.", "gygggwyg", "gyggggyg", "gyggggyg", "gyggggyg", ".gyyyyg.", "..gggg.."],
  heart: [".cc..cc.", "cwcccccc", "cwcccccc", "cccccccc", ".cccccc.", "..cccc..", "...cc..."],
  hat: ["...gg...", "..gggg..", ".gwggyg.", ".gwggyg.", "gggggggg", "yyyyyyyy"],
  bill: ["eeeeeeeeee", "elllllllle", "ellleellle", "elleeeelle", "ellleellle", "elllllllle", "eeeeeeeeee"],
  mail: ["wwwwwwwwww", "wswwwwwwsw", "wwswwwwsww", "wwwswwswww", "wwwwccwwww", "wwwwccwwww", "wwwwwwwwww"],
  bell: ["...gg...", "..gggg..", ".gwgggy.", ".gwgggy.", ".gwgggy.", "gggggggy", "yyyyyyyy", "...yy..."],
  wrench: [".ww..ww.", ".ww..ww.", ".wwwwww.", "..wwww..", "...ss...", "...ss...", "...ss...", "...ww..."],
  van: ["wwwwwww...", "wwwwwwwss.", "wccwwwwsss", "wccwwwwwww", "wwwwwwwwwg", "wkkwwwwkkw", ".kk....kk."],
} as const;

export type PxName = keyof typeof ART;

export default function Px({ name, size = 4, className }: { name: PxName; size?: number; className?: string }) {
  const rows = ART[name];
  const w = rows[0].length;
  return (
    <svg className={className} width={w * size} height={rows.length * size} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) => [...row].map((ch, x) => (ch === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={INK[ch]} />)))}
    </svg>
  );
}
