/** The /newtest2 logo: the pixel sun setting over the road. Colours come from CSS. */
const SUN = [[6, 0, 4], [4, 1, 8], [3, 2, 10], [2, 3, 12], [2, 4, 12]] as const;
const ROAD = [[10, 6, 1], [9, 7, 2], [7, 8, 3], [5, 9, 4], [3, 10, 5], [2, 11, 7], [3, 12, 9], [5, 13, 11]] as const;

export default function Logo() {
  return (
    <span className="n3-logo">
      <svg viewBox="0 0 16 14" shapeRendering="crispEdges" aria-hidden="true">
        {SUN.map(([x, y, w]) => <rect key={"s" + y} x={x} y={y} width={w} height={1} className="n3-logo-sun" />)}
        {ROAD.map(([x, y, w]) => <rect key={"r" + y} x={x} y={y} width={w} height={1} className="n3-logo-road" />)}
      </svg>
      <span>Rose <i>Revenue</i></span>
    </span>
  );
}
