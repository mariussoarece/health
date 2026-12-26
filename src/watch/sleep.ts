/** Hours covered by the intervals. Overlaps (a phone and a watch, say) count once. */
export function unionHours(intervals: [Date, Date][]): number {
  const sorted = intervals.map(([a, b]) => [+a, +b]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  let total = 0, end = -Infinity;
  for (const [a, b] of sorted) {
    if (b <= end) continue;
    total += b - Math.max(a, end);
    end = b;
  }
  return Math.round((total / 3_600_000) * 10) / 10;
}
