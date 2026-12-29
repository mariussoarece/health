import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import { ORGANS } from '../lib/patterns';
import type { OrganId } from '../lib/types';
import { C, F } from './ui';

const CX = 190;
/** Half of the outline, from the crown down and back up to the crotch: [distance from the midline, height]. */
const HALF: [number, number][] = [
  [0, 10], [17, 14], [27, 30], [27, 50], [20, 68], [13, 78], [13, 90], [32, 100], [56, 107], [69, 122],
  [74, 150], [79, 185], [87, 220], [93, 252], [99, 272], [97, 291], [88, 297], [82, 282], [80, 256],
  [71, 222], [62, 188], [55, 152], [52, 146], [49, 175], [44, 210], [46, 238], [53, 268], [56, 305], [51, 350],
  [43, 392], [43, 425], [35, 470], [33, 492], [38, 508], [24, 512], [16, 502], [18, 470], [18, 425], [17, 390],
  [11, 345], [3, 300], [0, 296],
];
/** Smooth curve through the points (Catmull–Rom turned into Béziers). */
function smooth(points: [number, number][]) {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  let d = `M${points[0]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}`;
  }
  return d;
}
const OUTLINE = smooth([
  ...HALF.map(([x, y]): [number, number] => [CX + x, y]),
  ...[...HALF].reverse().slice(1).map(([x, y]): [number, number] => [CX - x, y]),
]) + 'Z';

/**
 * Original, simplified shapes drawn around x = 0. As in any front view, the
 * person's right side (liver) is on the left. `from` is where the label line starts.
 */
const SHAPES: Record<OrganId, { d: string; from: [number, number]; side: -1 | 1; stroke?: number }> = {
  brain: { d: 'M0 20C-7 14-20 19-20 31C-25 40-17 50-9 48C-5 53 5 53 9 48C17 50 25 40 20 31C20 19 7 14 0 20Z', from: [18, 36], side: 1 },
  lungs: { d: 'M-6 112C-16 108-32 122-37 146C-41 164-40 178-36 180C-28 176-14 176-7 170ZM8 112C18 108 33 122 38 146C42 164 41 178 37 180C31 177 26 176 24 168C22 158 14 156 8 154Z', from: [-34, 146], side: -1 },
  heart: { d: 'M4 152C-4 144-14 152-10 163C-7 173 4 178 15 184C22 174 26 162 20 154C15 147 8 148 4 152Z', from: [20, 160], side: 1 },
  liver: { d: 'M-39 188C-30 180-8 182 7 186C8 194-4 198-12 204C-20 212-32 218-37 214C-41 206-42 196-39 188Z', from: [-34, 200], side: -1 },
  stomach: { d: 'M11 184C20 180 31 186 31 198C31 212 16 218 2 214C-3 212-2 206 3 206C12 207 14 200 11 194Z', from: [28, 204], side: 1 },
  spleen: { d: 'M35 184C42 185 45 194 42 203C39 209 34 206 34 199C34 193 32 187 35 184Z', from: [42, 194], side: 1 },
  pancreas: { d: 'M-16 222C-11 217-3 222 5 220C11 218 16 215 19 218C20 223 14 226 7 228C-2 230-14 232-16 227Z', from: [-14, 225], side: -1 },
  kidneys: { d: 'M-27 215C-34 213-39 220-37 229C-35 237-28 239-25 234C-23 230-28 228-28 225C-27 221-23 219-27 215ZM27 215C34 213 39 220 37 229C35 237 28 239 25 234C23 230 28 228 28 225C27 221 23 219 27 215Z', from: [36, 227], side: 1 },
  largeIntestine: { d: 'M-29 278C-34 270-33 258-32 246C-24 241-12 247 0 247C12 247 24 241 32 246C33 258 34 268 28 275C20 280 10 275 3 282', from: [-32, 260], side: -1, stroke: 8 },
  smallIntestine: { d: 'M-18 257C-10 253 8 253 17 257M17 257C23 263-21 259-19 265M-19 265C-14 271 12 264 16 269', from: [17, 262], side: 1, stroke: 6 },
  bladder: { d: 'M0 281C10 280 14 287 10 293C6 299-6 299-10 293C-14 287-10 280 0 281Z', from: [-9, 289], side: -1 },
};
/** Back to front. */
const ORDER: OrganId[] = ['brain', 'lungs', 'kidneys', 'pancreas', 'heart', 'spleen', 'liver', 'stomach', 'smallIntestine', 'largeIntestine', 'bladder'];

/** Label heights on one side, pushed apart so they never touch. */
function spread(ids: OrganId[]) {
  let last = -Infinity;
  return [...ids].sort((a, b) => SHAPES[a].from[1] - SHAPES[b].from[1]).map((id) => {
    const y = Math.max(SHAPES[id].from[1], last + 21);
    last = ORGANS[id].includes(' ') ? y + 15 : y; // two-word names take two lines
    return { id, y };
  });
}

export function BodyMap({ organs }: { organs: OrganId[] }) {
  const labels = [-1, 1].flatMap((side) => spread(organs.filter((o) => SHAPES[o].side === side)));
  return (
    <Svg viewBox="0 0 380 524" style={{ width: '100%', aspectRatio: 380 / 524 }} accessibilityRole="image"
      accessibilityLabel={organs.length ? `Body outline with these areas highlighted: ${organs.map((o) => ORGANS[o]).join(', ')}` : 'Body outline with nothing highlighted'}>
      <Path d={OUTLINE} fill={C.bg} stroke={C.indigo} strokeWidth={2} strokeLinejoin="round" />
      <G transform={`translate(${CX} 0)`}>
        {ORDER.filter((o) => organs.includes(o)).map((o) => {
          const { d, stroke } = SHAPES[o];
          // A thin light edge keeps neighbouring areas apart.
          return stroke
            ? <G key={o}>
                <Path d={d} fill="none" stroke={C.bg} strokeWidth={stroke + 3} strokeLinecap="round" strokeLinejoin="round" />
                <Path d={d} fill="none" stroke={C.area} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
              </G>
            : <Path key={o} d={d} fill={C.area} stroke={C.bg} strokeWidth={1.5} strokeLinejoin="round" />;
        })}
      </G>
      {labels.map(({ id, y }) => {
        const { from, side } = SHAPES[id], edge = CX + side * 104;
        const [first, second] = ORGANS[id].split(' ');
        return (
          <G key={id}>
            <Path d={`M${CX + from[0]} ${from[1]}L${CX + side * 60} ${y}L${edge} ${y}`} stroke={C.ink} strokeWidth={1} fill="none" />
            <SvgText x={edge + side * 5} y={y + 5} textAnchor={side < 0 ? 'end' : 'start'} fontFamily={F.bold} fontSize={16} fill={C.ink}>{first}</SvgText>
            {second && <SvgText x={edge + side * 5} y={y + 20} textAnchor={side < 0 ? 'end' : 'start'} fontFamily={F.bold} fontSize={16} fill={C.ink}>{second}</SvgText>}
          </G>
        );
      })}
    </Svg>
  );
}
