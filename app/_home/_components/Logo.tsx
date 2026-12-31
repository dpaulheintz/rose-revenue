/** The pixel sun setting over the pale road from the hero art, on a 16 x 14 grid. */
const SUN = [[6, 0, 4], [4, 1, 8], [3, 2, 10], [2, 3, 12], [2, 4, 12]] as const;
const ROAD = [[10, 6, 1], [9, 7, 2], [7, 8, 3], [5, 9, 4], [3, 10, 5], [2, 11, 7], [3, 12, 9], [5, 13, 11]] as const;

export default function Logo() {
  return (
    <span className="n2-logo">
      <svg viewBox="0 0 16 14" shapeRendering="crispEdges" aria-hidden="true">
        {SUN.map(([x, y, w]) => <rect key={"s" + y} x={x} y={y} width={w} height={1} fill="#fc5f60" />)}
        {ROAD.map(([x, y, w]) => <rect key={"r" + y} x={x} y={y} width={w} height={1} fill="#f2e4dd" />)}
      </svg>
      <span>Rose <i>Revenue</i></span>
    </span>
  );
}
