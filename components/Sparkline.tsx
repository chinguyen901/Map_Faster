// Tiny smooth line that draws itself in.
export default function Sparkline({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(...values, 1);
  const step = 100 / Math.max(values.length - 1, 1);
  const points = values.map((v, i) => [i * step, 22 - (v / max) * 18]);
  const path = points.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    return `${d} C${mid} ${py}, ${mid} ${y}, ${x} ${y}`;
  }, "");

  return (
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="w-full h-6 mt-1 overflow-visible" aria-hidden>
      <path d={path} pathLength={1} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" className="draw" />
    </svg>
  );
}
