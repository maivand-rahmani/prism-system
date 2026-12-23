/**
 * The Plan Like Rahmani character: a letter R with eyes, a scarf, and a pencil
 * for a leg. This file is the one place that holds the drawing. The rig is drawn
 * in a 240 by 240 box with the feet on y = 226, and every paint is a CSS variable
 * from `product.css`, so one drawing serves light pages, dark pages, and night skies.
 * To change the character, change it here; `Mascot` and `BrandMark` follow.
 */
const v = (name: string) => `var(--maivand-plr-mascot-${name})`;
const PAINT = {
  body: v("body"),
  scarf: v("scarf"),
  tail: v("scarf-tail"),
  pencil: v("pencil"),
  shade: v("pencil-shade"),
  wood: v("wood"),
  eye: v("eye"),
  pupil: v("pupil"),
  paper: v("paper"),
  edge: v("paper-edge"),
  line: v("line"),
  moon: v("moon"),
  dash: v("dash"),
};
const HOURS = [PAINT.scarf, PAINT.pencil, v("blue"), v("green"), v("plum")];

const EX = 117,
  EX2 = 170,
  EY = 75,
  ER = 27.5;
const BODY =
  "M50 70C50 34 77 12 113 12C166 12 204 38 204 79C204 117 172 138 129 138C121 138 113 138 107 137.500V199C107 205 110 208 118 209C130 211 130 226 118 226H66C56 226 50 220 50 210Z";
const BAND =
  "M45 131C63 143 87 146 110 140C114 148 113.500 156 109 162C86 167 62 164 46 154C42 146.500 42 138.500 45 131Z";
const TAIL = "M54 141C38 131 22 132 1 145L17.500 151.500L9 167C27 157 41 157 56 163Z";
const PEN = { x: 150, y: 118, a: -32 };
const pencil = (o: { w?: number; len?: number; flat?: boolean; snapped?: boolean } = {}) => {
  const w = o.w || 35,
    l = o.len || 124,
    h = w / 2,
    s = w / 3;
  const sc = `q${-s / 2} 9 ${-s} 0`;
  const wood = `<path d="M${-h} ${l - 42}H${h}L5.500 ${l - 6}a6.200 6.200 0 0 1-11 0z" fill="${PAINT.wood}"/><path d="M-9.300 ${l - 17.5}Q0 ${l - 12} 9.300 ${l - 17.5}L5.500 ${l - 6}a6.200 6.200 0 0 1-11 0z" fill="${PAINT.scarf}"/>`;
  return (
    (o.snapped
      ? `<path d="M${-h} ${l - 42}H${h}L10 ${l - 18}l-5.500 5-4-6-5 6-5.500-5z" fill="${PAINT.wood}"/>`
      : wood) +
    `<path d="M${-h}-8H${h}V${l - 40}${sc}${sc}${sc}z" fill="${PAINT.pencil}"/>` +
    (o.flat ? "" : `<path d="M${h - s}-8H${h}V${l - 40}${sc}z" fill="${PAINT.shade}"/>`)
  );
};
const crescent = (x: number, y: number, r: number, f: string, a = 0) =>
  `<path transform="translate(${x} ${y}) rotate(${a})" d="M${r * 0.3} ${-r * 0.954}A${r} ${r} 0 1 0 ${r * 0.954} ${r * 0.3}A${r * 0.78} ${r * 0.78} 0 0 1 ${r * 0.3} ${-r * 0.954}z" fill="${f}" stroke="${f}" stroke-width="${r * 0.08}" stroke-linejoin="round"/>`;
/** How the character stands. `look` moves the pupils, `lid` is 0 to 1, angles are degrees. */
interface Pose {
  look?: [number, number];
  lid?: number;
  eyes?: "open" | "happy" | "closed";
  brows?: "worry" | "focus" | "lift";
  mouth?: "smile" | "open" | "oh" | "flat" | "wobble" | "side";
  pen?: number;
  penX?: number;
  penY?: number;
  lean?: number;
  tail?: number;
  snapped?: boolean;
}
const drawCharacter = (id: string, o: Pose = {}) => {
  const [dx, dy] = o.look || [5, 4];
  const st = (d: string, w: number, c: string) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye = o.eyes || "open";
  let E = "";
  if (eye === "open") {
    E = `<defs><clipPath id="${id}e"><circle cx="${EX}" cy="${EY}" r="${ER + 0.6}"/><circle cx="${EX2}" cy="${EY}" r="${ER + 0.6}"/></clipPath><clipPath id="${id}l"><circle cx="${EX}" cy="${EY}" r="${ER + 1.8}"/><circle cx="${EX2}" cy="${EY}" r="${ER + 1.8}"/></clipPath></defs><g class="lidless"><circle cx="${EX}" cy="${EY}" r="${ER}" fill="${PAINT.eye}"/><circle cx="${EX2}" cy="${EY}" r="${ER}" fill="${PAINT.eye}"/></g><g clip-path="url(#${id}e)"><g class="pupils"><g class="gaze"><g transform="translate(${dx} ${dy})">${[EX, EX2].map((x) => `<circle cx="${x}" cy="${EY}" r="13.500" fill="${PAINT.pupil}"/><circle cx="${x + 4.5}" cy="${EY - 5}" r="4.300" fill="#fff"/>`).join("")}</g></g></g></g><g clip-path="url(#${id}l)">${(o.lid || 0) === 0 ? "" : `<rect class="lid" x="80" y="${EY - ER - 60}" width="130" height="${60 + (o.lid || 0) * ER * 2}" fill="${PAINT.body}"/>`}</g>`;
  } else if (eye === "happy")
    E = [EX, EX2]
      .map((x) =>
        st(
          `M${x - 19} ${EY + 9}C${x - 14} ${EY - 17} ${x + 14} ${EY - 17} ${x + 19} ${EY + 9}`,
          9,
          PAINT.eye,
        ),
      )
      .join("");
  else
    E = [EX, EX2]
      .map((x) =>
        st(
          `M${x - 19} ${EY - 2}C${x - 12} ${EY + 13} ${x + 12} ${EY + 13} ${x + 19} ${EY - 2}`,
          8,
          PAINT.eye,
        ),
      )
      .join("");
  const B = (
    {
      worry: ["M96 42c8-1 16-5 22-12", "M154 28c4 6 11 10 19 11"],
      focus: ["M97 33c9 0 17 3 24 8", "M153 39c6-5 13-7 21-7"],
      lift: ["M97 41c8-4 18-5 26-3", "M150 28c9-3 18-1 25 5"],
    } as Record<string, string[]>
  )[o.brows ?? ""];
  const mo =
    (
      {
        smile: st("M133 114c6 7 18 7 24 0", 6.5, PAINT.eye),
        open: `<path d="M127 109h36c0 12-7 20-18 20s-18-8-18-20z" fill="${PAINT.eye}"/><path d="M135 125c5-7 15-7 20 0-6 5-14 5-20 0z" fill="${PAINT.scarf}"/>`,
        oh: `<ellipse cx="146" cy="117" rx="7" ry="8.500" fill="${PAINT.eye}"/>`,
        flat: st("M136 117h18", 6.5, PAINT.eye),
        wobble: st("M130 119c4-6 8-6 12-1s8 5 14-1", 6, PAINT.eye),
        side: st("M138 118c7 2 14 0 18-6", 6.5, PAINT.eye),
      } as Record<string, string>
    )[o.mouth ?? ""] || "";
  const T = o.tail || 0;
  return `<g class="all"><g transform="${o.lean ? `rotate(${o.lean} 84 226)` : ""}"><g class="tail"><path d="${TAIL}" fill="${PAINT.tail}" transform="rotate(${T} 54 150)"/></g><g transform="translate(${PEN.x + (o.penX || 0)} ${PEN.y + (o.penY || 0)}) rotate(${o.pen ?? PEN.a})"><g class="pen">${pencil(o)}</g></g><path d="${BODY}" fill="${PAINT.body}"/><g class="face"><g class="eyes">${E}</g><g class="brows">${B ? B.map((d) => st(d, 7, PAINT.eye)).join("") : ""}</g><g class="mouth">${mo}</g></g><path class="band" d="${BAND}" fill="${PAINT.scarf}"/></g></g>`;
};
/** The mark for small sizes: bigger eyes, a fatter pencil, no scarf tail. Drawn in 232 by 232 from 20, 4. */
export const MARK = `<g transform="translate(150 112) rotate(-34)">${pencil({ w: 50, len: 138, flat: true })}</g><path d="M36 74C36 32 66 6 108 6C166 6 212 34 212 80C212 124 176 146 130 146H104V200C104 206 108 209 114 210C126 212 126 230 114 230H56C44 230 36 222 36 210Z" fill="${PAINT.body}"/><path d="M28 140C52 152 82 154 110 147C115 157 114 168 109 176C82 182 50 178 30 167C25 157 25 149 28 140Z" fill="${PAINT.scarf}"/><circle cx="106" cy="76" r="35" fill="${PAINT.eye}"/><circle cx="172" cy="76" r="35" fill="${PAINT.eye}"/><circle cx="113" cy="82" r="19" fill="${PAINT.pupil}"/><circle cx="179" cy="82" r="19" fill="${PAINT.pupil}"/>`;
const O = "84px 226px";
const blink = (n: string, d: number, at = 0.9) =>
  `@keyframes ${n}-blink{0%,${(at * 100 - 3).toFixed(1)}%,${(at * 100 + 3).toFixed(1)}%,100%{transform:scaleY(1)}${at * 100}%{transform:scaleY(.06)}}.${n} .eyes{transform-origin:143px 76px;animation:${n}-blink ${d}s infinite}`;
const sway = (n: string, d: number, a = 5) =>
  `@keyframes ${n}-tail{0%,100%{transform:rotate(${-a}deg) skewY(0deg)}50%{transform:rotate(${a}deg) skewY(4deg)}}.${n} .tail{transform-origin:54px 150px;animation:${n}-tail ${d}s ease-in-out infinite}`;
const breathe = (n: string, d: number, s = 0.982) =>
  `@keyframes ${n}-br{0%,100%{transform:scale(1,1)}50%{transform:scale(${(2 - s).toFixed(3)},${s})}}.${n} .all{transform-origin:${O};animation:${n}-br ${d}s ease-in-out infinite}`;
const cell = (x: number, y: number, s: number, f: string, c = "", r = 0) =>
  `<g class="${c}"><rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="${s * 0.26}" fill="${f}" ${r ? `transform="rotate(${r} ${x} ${y})"` : ""}/></g>`;
interface Mood {
  /** Seconds in one loop. */ d: number;
  /** Loops before the character comes to rest; endless when left out. */ loops?: number;
  pose: Pose;
  at: [number, number];
  css: (n: string) => string;
  under?: () => string;
  extra?: () => string;
}
export const MASCOT_MOODS = [
  "idle",
  "hello",
  "think",
  "write",
  "review",
  "happy",
  "sleep",
  "load",
  "point",
  "empty",
  "oops",
] as const;
export type MascotMood = (typeof MASCOT_MOODS)[number];
export const MOODS: Record<MascotMood, Mood> = {
  idle: {
    d: 4.8,
    pose: {},
    at: [42, 100],
    css: (n) =>
      blink(n, 4.8, 0.62) +
      sway(n, 2.4, 4) +
      breathe(n, 2.4) +
      `@keyframes ${n}-look{0%,22%,78%,100%{transform:translate(0,0)}30%,48%{transform:translate(-9px,-2px)}}.${n} .pupils{animation:${n}-look 4.8s ease-in-out infinite}`,
  },
  hello: {
    d: 1.6,
    loops: 3,
    pose: { pen: -126, penX: 22, penY: -14, mouth: "open", look: [5, 1], tail: 6 },
    at: [34, 100],
    css: (n) =>
      sway(n, 0.8, 8) +
      breathe(n, 0.8, 0.97) +
      `@keyframes ${n}-pen{0%,100%{transform:rotate(-15deg)}50%{transform:rotate(15deg)}}.${n} .pen{animation:${n}-pen .8s ease-in-out infinite}`,
  },
  think: {
    d: 4,
    pose: { look: [8, -11], brows: "lift", mouth: "side" },
    at: [34, 104],
    extra: () =>
      cell(272, 96, 14, PAINT.pencil, "q1", -8) +
      cell(296, 66, 22, PAINT.scarf, "q2", 6) +
      cell(322, 28, 34, HOURS[2], "q3", -5),
    css: (n) =>
      blink(n, 4, 0.5) +
      sway(n, 2, 4) +
      `@keyframes ${n}-tap{0%,40%,60%,100%{transform:rotate(0)}45%,55%{transform:rotate(-9deg)}50%{transform:rotate(0)}}.${n} .pen{animation:${n}-tap 2s infinite}@keyframes ${n}-pop{0%{transform:scale(0)}8%{transform:scale(1.18)}13%,84%{transform:scale(1)}92%,100%{transform:scale(0)}}` +
      [
        [1, 272, 96, 0],
        [2, 296, 66, 0.35],
        [3, 322, 28, 0.7],
      ]
        .map(
          ([i, x, y, t]) =>
            `.${n} .q${i}{transform-origin:${x}px ${y}px;animation:${n}-pop 4s ${t}s infinite backwards}`,
        )
        .join("") +
      `@keyframes ${n}-lk{0%,100%{transform:translate(0,0)}50%{transform:translate(3px,2px)}}.${n} .pupils{animation:${n}-lk 4s ease-in-out infinite}`,
  },
  write: {
    d: 1.8,
    pose: { look: [8, 11], brows: "focus", mouth: "side" },
    at: [64, 86],
    under: () =>
      `<defs><clipPath id="wr"><rect x="22" y="290" width="258" height="50"/></clipPath></defs><path d="M22 336H338" stroke="${PAINT.line}" stroke-width="4" stroke-linecap="round"/><g clip-path="url(#wr)"><g class="inkline"><path d="M-68 322${"c8-20 16-20 18-4s12 12 18-4 16-10 18 2 14 8 18-2 10-4 18 8".repeat(5)}" fill="none" stroke="${PAINT.scarf}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g></g>`,
    css: (n) =>
      sway(n, 1.2, 5) +
      blink(n, 3.6, 0.7) +
      `@keyframes ${n}-ink{to{transform:translateX(-90px)}}.${n} .inkline{animation:${n}-ink 1.8s linear infinite}@keyframes ${n}-pen{0%,100%{transform:rotate(-2.500deg)}50%{transform:rotate(3deg)}}.${n} .pen{animation:${n}-pen .3s ease-in-out infinite}@keyframes ${n}-bob{0%,100%{transform:rotate(-1.200deg)}50%{transform:rotate(1.200deg)}}.${n} .all{transform-origin:${O};animation:${n}-bob .6s ease-in-out infinite}`,
  },
  review: {
    d: 4.8,
    pose: { pen: -88, look: [13, 3], mouth: "smile" },
    at: [4, 104],
    under: () =>
      `<g transform="rotate(4 300 220)"><rect x="262" y="118" width="90" height="196" rx="14" fill="${PAINT.paper}" stroke="${PAINT.edge}" stroke-width="5"/>${[
        0, 1, 2, 3,
      ]
        .map((i) => {
          const y = 150 + i * 44;
          return `<rect x="274" y="${y - 11}" width="22" height="22" rx="6" fill="none" stroke="${PAINT.line}" stroke-width="4"/><path d="M306 ${y}h${[32, 24, 30, 20][i]}" stroke="${PAINT.line}" stroke-width="6" stroke-linecap="round"/><g class="k${i}"><rect x="272" y="${y - 13}" width="26" height="26" rx="7" fill="${HOURS[[3, 2, 0, 1][i]]}"/><path d="m279 ${y} 4.500 5 8.500-10" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        })
        .join("")}</g>`,
    css: (n) =>
      sway(n, 2.4, 4) +
      blink(n, 4.8, 0.93) +
      [0, 1, 2, 3]
        .map((i) => {
          const t = 8 + i * 20;
          return `@keyframes ${n}-k${i}{0%,${t}%{transform:scale(0)}${t + 4}%{transform:scale(1.25)}${t + 7}%,95%{transform:scale(1)}100%{transform:scale(0)}}.${n} .k${i}{transform-origin:285px ${150 + i * 44}px;animation:${n}-k${i} 4.8s infinite}`;
        })
        .join("") +
      `@keyframes ${n}-pen{0%,2%,96%,100%{transform:rotate(-14deg)}8%,18%{transform:rotate(-22deg)}28%,38%{transform:rotate(0)}48%,58%{transform:rotate(22deg)}68%,82%{transform:rotate(42deg)}}.${n} .pen{animation:${n}-pen 4.8s ease-in-out infinite}@keyframes ${n}-lk{0%,18%,100%{transform:translateY(-9px)}28%,38%{transform:translateY(-2px)}48%,58%{transform:translateY(4px)}68%,84%{transform:translateY(9px)}}.${n} .pupils{animation:${n}-lk 4.8s ease-in-out infinite}`,
  },
  happy: {
    d: 1.8,
    loops: 2,
    pose: { eyes: "happy", mouth: "open", tail: 16 },
    at: [42, 112],
    under: () =>
      [
        [52, 86, 20, 0],
        [96, 40, 16, 1],
        [160, 18, 22, 2],
        [236, 34, 17, 3],
        [296, 74, 21, 4],
        [322, 140, 15, 0],
        [24, 150, 15, 3],
      ]
        .map(([x, y, s, c], i) => cell(x, y, s, HOURS[c], "f" + i, i * 17 - 40))
        .join(""),
    css: (n) =>
      `@keyframes ${n}-j{0%,60%,100%{transform:translateY(0) scale(1,1)}8%{transform:translateY(0) scale(1.07,.9)}28%{transform:translateY(-42px) scale(.97,1.04)}46%{transform:translateY(0) scale(1.06,.92)}54%{transform:translateY(0) scale(.99,1.02)}}.${n} .all{transform-origin:${O};animation:${n}-j 1.8s ease-in-out infinite}@keyframes ${n}-tl{0%,60%,100%{transform:rotate(0)}14%{transform:rotate(-22deg)}30%{transform:rotate(26deg)}46%{transform:rotate(-14deg)}}.${n} .tail{transform-origin:54px 150px;animation:${n}-tl 1.8s infinite}@keyframes ${n}-pn{0%,55%,100%{transform:rotate(0)}28%{transform:rotate(-26deg)}}.${n} .pen{animation:${n}-pn 1.8s ease-in-out infinite}` +
      [
        [52, 86],
        [96, 40],
        [160, 18],
        [236, 34],
        [296, 74],
        [322, 140],
        [24, 150],
      ]
        .map(
          ([x, y], i) =>
            `@keyframes ${n}-f${i}{0%,12%{transform:translate(${((180 - x) * 0.55).toFixed(0)}px,${((170 - y) * 0.6).toFixed(0)}px) scale(0) rotate(0)}38%{transform:translate(0,0) scale(1.1) rotate(${i % 2 ? 90 : -90}deg)}74%{transform:translate(0,6px) scale(1) rotate(${i % 2 ? 90 : -90}deg)}100%{transform:translate(0,26px) scale(0) rotate(${i % 2 ? 180 : -180}deg)}}.${n} .f${i}{transform-origin:${x}px ${y}px;animation:${n}-f${i} 1.8s infinite}`,
        )
        .join(""),
  },
  sleep: {
    d: 5,
    pose: { eyes: "closed", tail: -30, lean: -2, mouth: "flat" },
    at: [38, 108],
    extra: () =>
      `<g class="moon">${crescent(300, 62, 30, PAINT.moon, 12)}</g>` +
      [
        [222, 96, 14],
        [238, 64, 19],
      ]
        .map(
          ([x, y, s], i) =>
            `<g class="z${i}"><path d="M${x} ${y}h${s}l${-s} ${s}h${s}" fill="none" stroke="${PAINT.moon}" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/></g>`,
        )
        .join(""),
    css: (n) =>
      breathe(n, 5, 0.955) +
      `@keyframes ${n}-tl{0%,100%{transform:rotate(0)}50%{transform:rotate(6deg)}}.${n} .tail{transform-origin:54px 150px;animation:${n}-tl 5s ease-in-out infinite}@keyframes ${n}-m{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}.${n} .moon{transform-origin:300px 62px;animation:${n}-m 5s ease-in-out infinite}` +
      [0, 1]
        .map(
          (i) =>
            `@keyframes ${n}-z${i}{0%{opacity:0;transform:translate(-14px,20px)}30%,60%{opacity:1}100%{opacity:0;transform:translate(10px,-18px)}}.${n} .z${i}{animation:${n}-z${i} 2.5s ${i * 0.9}s ease-in-out infinite backwards}`,
        )
        .join(""),
  },
  load: {
    d: 2.4,
    pose: { look: [9, 2], mouth: "smile", tail: 14 },
    at: [52, 84],
    under: () =>
      `<defs><clipPath id="ld"><rect x="20" y="300" width="320" height="50" rx="8"/></clipPath></defs><g clip-path="url(#ld)"><g class="road">${[...Array(16)].map((_, i) => cell(8 + i * 30, 328, 24, HOURS[i % 5])).join("")}</g></g>`,
    css: (n) =>
      sway(n, 0.6, 8) +
      `@keyframes ${n}-rd{to{transform:translateX(-150px)}}.${n} .road{animation:${n}-rd 2.4s linear infinite}@keyframes ${n}-wk{0%,50%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-7px) rotate(3.500deg)}75%{transform:translateY(-7px) rotate(-3.500deg)}}.${n} .all{transform-origin:${O};animation:${n}-wk 1.2s ease-in-out infinite}@keyframes ${n}-pn{0%,100%{transform:rotate(10deg)}50%{transform:rotate(-16deg)}}.${n} .pen{animation:${n}-pn 1.2s ease-in-out infinite}`,
  },
  point: {
    d: 2.4,
    loops: 2,
    pose: { pen: -98, penX: 14, penY: -6, look: [13, 1], mouth: "open", brows: "lift" },
    at: [30, 104],
    css: (n) =>
      blink(n, 4.8, 0.55) +
      sway(n, 1.2, 5) +
      `@keyframes ${n}-pt{0%,40%,100%{transform:translateX(0)}15%{transform:translateX(12px)}25%{transform:translateX(3px)}32%{transform:translateX(12px)}}.${n} .pen{animation:${n}-pt 2.4s ease-in-out infinite}`,
  },
  empty: {
    d: 5,
    pose: { lid: 0.22, look: [11, -3], mouth: "side" },
    at: [24, 104],
    extra: () =>
      [0, 1, 2, 3]
        .map(
          (i) =>
            `<rect x="${266 + (i % 2) * 40}" y="${70 + (i >> 1) * 40}" width="31" height="31" rx="8" fill="none" stroke="${PAINT.dash}" stroke-width="4" stroke-dasharray="7 7" stroke-linecap="round"/>`,
        )
        .join("") + `<g class="one">${cell(281.5, 85.5, 35.5, PAINT.pencil)}</g>`,
    css: (n) =>
      sway(n, 2.5, 3) +
      blink(n, 5, 0.44) +
      `@keyframes ${n}-lk{0%,34%{transform:translate(0,0)}48%,62%{transform:translate(-20px,4px)}74%,100%{transform:translate(0,0)}}.${n} .pupils{animation:${n}-lk 5s ease-in-out infinite}@keyframes ${n}-one{0%,70%{transform:scale(0)}76%{transform:scale(1.2)}80%,95%{transform:scale(1)}100%{transform:scale(0)}}.${n} .one{transform-origin:281.500px 85.500px;animation:${n}-one 5s infinite}`,
  },
  oops: {
    d: 3,
    loops: 1,
    pose: { snapped: true, brows: "worry", mouth: "wobble", look: [9, 12], tail: -22 },
    at: [36, 104],
    extra: () =>
      `<g class="tip"><path d="M0-9h18L11 7a3 3 0 0 1-5 0z" fill="${PAINT.scarf}" transform="translate(276 322) rotate(-70)"/></g>`,
    css: (n) =>
      blink(n, 3, 0.8) +
      `@keyframes ${n}-sh{0%,14%,100%{transform:rotate(0)}3%,9%{transform:rotate(-2.500deg)}6%,12%{transform:rotate(2.500deg)}}.${n} .all{transform-origin:${O};animation:${n}-sh 3s infinite}@keyframes ${n}-tp{0%{transform:translate(-14px,-6px) rotate(0)}8%{transform:translate(-2px,-36px) rotate(120deg)}16%{transform:translate(8px,0) rotate(280deg)}21%{transform:translate(11px,-9px) rotate(330deg)}26%,100%{transform:translate(14px,0) rotate(360deg)}}.${n} .tip{transform-origin:276px 322px;animation:${n}-tp 3s infinite}@keyframes ${n}-tl{0%,100%{transform:rotate(0)}50%{transform:rotate(-5deg)}}.${n} .tail{transform-origin:54px 150px;animation:${n}-tl 3s ease-in-out infinite}`,
  },
};

/** The inside of one mood's 360 by 360 SVG. `id` keeps clip paths apart when two copies share a page. */
export function moodMarkup(mood: MascotMood, id: string): string {
  const m = MOODS[mood];
  const n = `rm-${mood}`;
  const own = (s = "") => s.replace(/"(wr|ld)"/g, `"${id}$1"`).replace(/#(wr|ld)\)/g, `#${id}$1)`);
  return `<style>.${n} *{transform-box:view-box}${m.css(n)}.${n}[data-rest] *{animation:none!important}@media (prefers-reduced-motion:reduce){.${n} *{animation:none!important}}</style>${own(m.under?.())}<g transform="translate(${m.at})">${drawCharacter(id, m.pose)}</g>${own(m.extra?.())}`;
}

/** The product name, outlined, on a baseline of 0. The two i-dots are hour cells. */
export const WORDMARK =
  "M19 0.5Q14.6 0.5 11.45 -2.7Q8.3 -5.9 8.3 -13.5Q8.3 -20 7.75 -24.6Q7.2 -29.2 6.45 -32.65Q5.7 -36.1 5.1 -39.3Q4.5 -42.5 4.5 -46.4Q4.5 -53.5 7.35 -58.85Q10.2 -64.2 16.55 -67.2Q22.9 -70.2 33.4 -70.2Q40.8 -70.2 46.85 -67.5Q52.9 -64.8 56.55 -59.8Q60.2 -54.8 60.2 -47.5Q60.2 -41.6 57.7 -36.3Q55.2 -31 50.9 -26.95Q46.6 -22.9 40.95 -20.6Q35.3 -18.3 28.9 -18.3Q24.2 -18.3 20.5 -20Q16.8 -21.7 14.65 -24.45Q12.5 -27.2 12.5 -30.3Q12.5 -33.4 14.35 -35Q16.2 -36.6 18.8 -36.6Q20.1 -36.6 21.15 -36.15Q22.2 -35.7 23.8 -35.25Q25.4 -34.8 28.2 -34.8Q32.2 -34.8 35.45 -36.65Q38.7 -38.5 40.7 -41.4Q42.7 -44.3 42.7 -47.4Q42.7 -49.2 41.4 -50.4Q40.1 -51.6 38 -52.2Q35.9 -52.8 33.5 -52.8Q27.7 -52.8 24.75 -51Q21.8 -49.2 21.8 -46Q21.8 -42.3 22.45 -38.55Q23.1 -34.8 24 -30.6Q24.9 -26.4 25.5 -21.4Q26.1 -16.4 26.1 -10.1Q26.1 -5.3 24.8 -2.4Q23.5 0.5 19 0.5ZM86.1 1.1Q84 1.1 81.55 0.45Q79.1 -0.2 76.7 -2.1Q74.3 -4 72.25 -7.75Q70.2 -11.5 69 -17.6Q67.8 -23.7 67.8 -33Q67.8 -40 68.15 -46.25Q68.5 -52.5 69.2 -58.3Q69.9 -64.1 70.9 -69.6Q71.5 -73 73.3 -74.5Q75.1 -76 78.3 -76Q82.8 -76 85.25 -72.8Q87.7 -69.6 87.7 -62.5Q87.7 -59.5 87.35 -56.2Q87 -52.9 86.6 -49.1Q86.2 -45.3 85.85 -40.8Q85.5 -36.3 85.5 -31Q85.5 -25.6 85.8 -22.55Q86.1 -19.5 86.55 -18.1Q87 -16.7 87.6 -16.35Q88.2 -16 88.9 -16Q89.9 -16 90.75 -16.25Q91.6 -16.5 92.3 -16.7Q93 -16.9 93.7 -16.9Q96.8 -16.9 97.9 -14.95Q99 -13 99 -10.1Q99 -6.6 97.3 -4.1Q95.6 -1.6 92.7 -0.25Q89.8 1.1 86.1 1.1ZM120 0.9Q114.6 0.9 110.5 -1Q106.4 -2.9 104.1 -6.35Q101.8 -9.8 101.8 -14.4Q101.8 -19.6 103.55 -25Q105.3 -30.4 108.4 -35.35Q111.5 -40.3 115.5 -44.2Q119.5 -48.1 123.95 -50.3Q128.4 -52.5 132.9 -52.5Q137.2 -52.5 140.05 -49.8Q142.9 -47.1 142.9 -41.9Q142.9 -40.2 141.95 -39.25Q141 -38.3 139.7 -38Q133.6 -36.9 128.8 -33.05Q124 -29.2 121.25 -23.9Q118.5 -18.6 118.5 -12.8Q118.5 -11.4 118.7 -10.25Q118.9 -9.1 119.4 -7.4L112 -18.8Q114.5 -17.1 116.4 -16.5Q118.3 -15.9 120.7 -15.9Q125.4 -15.9 129.6 -21.85Q133.8 -27.8 135.5 -39.2Q135.9 -41.8 137.95 -43.2Q140 -44.6 142.5 -44.6Q146.8 -44.6 149.9 -42.45Q153 -40.3 154.3 -37.2Q156.3 -32.9 157.85 -29.2Q159.4 -25.5 161.45 -22Q163.5 -18.5 167 -14.6Q168.5 -13 168.55 -10.45Q168.6 -7.9 167.55 -5.3Q166.5 -2.7 164.45 -0.95Q162.4 0.8 159.5 0.8Q157.6 0.8 156.4 0.1Q155.2 -0.6 154.4 -1.5Q152.2 -4.2 150.5 -6.7Q148.8 -9.2 147.3 -11.85Q145.8 -14.5 144.45 -17.7Q143.1 -20.9 141.6 -24.9L147.6 -25.5Q144.6 -15.5 140.2 -9.7Q135.8 -3.9 130.6 -1.5Q125.4 0.9 120 0.9ZM226.7 1.4Q222 1.4 218.7 -2.15Q215.4 -5.7 213.6 -12.7Q211.8 -19.7 211.8 -30.1Q211.8 -31.8 211.7 -33Q211.6 -34.2 211.3 -35.15Q211 -36.1 210.3 -36.85Q209.6 -37.6 208.4 -38.2Q211.1 -38.1 212.95 -37.75Q214.8 -37.4 215.7 -36.15Q216.6 -34.9 216.3 -32Q214.4 -34.3 213.15 -35.15Q211.9 -36 210.5 -36Q208.6 -36 206.2 -33.85Q203.8 -31.7 201.15 -27.65Q198.5 -23.6 195.95 -18.05Q193.4 -12.5 191.1 -5.7Q189.9 -1.8 188.15 -0.4Q186.4 1 183.2 1Q178.1 1 175.8 -3.55Q173.5 -8.1 173.5 -15.1Q173.5 -19.9 173.95 -23.45Q174.4 -27 174.9 -30.05Q175.4 -33.1 175.85 -36.25Q176.3 -39.4 176.3 -43.3Q176.3 -47.1 178.1 -49Q179.9 -50.9 183.4 -50.9Q187.2 -50.9 189.35 -48.55Q191.5 -46.2 191.5 -41.2Q191.5 -38.6 191.15 -36.55Q190.8 -34.5 190.35 -32.3Q189.9 -30.1 189.5 -26.9Q189.1 -23.7 189.1 -18.6L184.7 -24.4Q188.1 -34 192.75 -40.25Q197.4 -46.5 202.55 -49.6Q207.7 -52.7 212.6 -52.7Q220.1 -52.7 223.85 -48.45Q227.6 -44.2 227.6 -37.2Q227.6 -30.3 228 -25.55Q228.4 -20.8 229.45 -17.95Q230.5 -15.1 232.2 -13.3Q233.7 -11.9 234.45 -10.35Q235.2 -8.8 235.2 -6.4Q235.2 -3.3 232.9 -0.95Q230.6 1.4 226.7 1.4ZM297.6 0Q285.4 0 279.2 -6.4Q273 -12.8 273 -25.5Q273 -32.7 274.15 -39.15Q275.3 -45.6 276.45 -51.4Q277.6 -57.2 277.6 -62.1Q277.6 -65.6 279.4 -67.85Q281.2 -70.1 285.5 -70.1Q289 -70.1 291.3 -68.3Q293.6 -66.5 294.7 -63.75Q295.8 -61 295.8 -58.3Q295.8 -53.4 295 -48.35Q294.2 -43.3 293.15 -38.65Q292.1 -34 291.3 -30.25Q290.5 -26.5 290.5 -24.3Q290.5 -20.6 292.3 -18.95Q294.1 -17.3 298.4 -17.3Q302 -17.3 304.2 -18.2Q306.4 -19.1 308 -20.2Q309.6 -21.3 311.1 -22.15Q312.6 -23 314.9 -23Q317.3 -23 318.8 -20.9Q320.3 -18.8 320.3 -16.2Q320.3 -13 319.2 -10.15Q318.1 -7.3 315.5 -5Q312.3 -2.4 307.25 -1.2Q302.2 0 297.6 0ZM337.4 1Q334 1 331.85 -0.45Q329.7 -1.9 328.55 -4.4Q327.4 -6.9 327.4 -9.8Q327.4 -15.1 327.3 -18.8Q327.2 -22.5 327.15 -25.2Q327.1 -27.9 327 -30.25Q326.9 -32.6 326.9 -35.3Q326.9 -38.8 328.2 -41.75Q329.5 -44.7 332.1 -46.45Q334.7 -48.2 338.4 -48.2Q342.3 -48.2 344.55 -45.75Q346.8 -43.3 346.9 -38.2Q346.9 -36.5 346.8 -33.45Q346.7 -30.4 346.55 -26.7Q346.4 -23 346.25 -19.3Q346.1 -15.6 346 -12.5Q345.9 -9.4 345.9 -7.5Q345.9 -3.8 343.8 -1.4Q341.7 1 337.4 1ZM405 0.7Q401.1 0.7 396.35 -0.85Q391.6 -2.4 386.85 -5Q382.1 -7.6 378.2 -10.7Q374.3 -13.8 371.9 -17Q369.5 -20.2 369.5 -22.9Q369.5 -27.3 371.95 -31.6Q374.4 -35.9 378.4 -39.7Q382.4 -43.5 387 -46.45Q391.6 -49.4 396 -51.05Q400.4 -52.7 403.5 -52.7Q407.9 -52.7 410.5 -50.45Q413.1 -48.2 413.1 -44.1Q413.1 -41 411.45 -39Q409.8 -37 404.7 -35.5Q401 -34.4 398 -33.05Q395 -31.7 392.9 -30.35Q390.8 -29 389.7 -27.8Q388.6 -26.6 388.6 -25.9Q388.6 -24.8 390.2 -23.15Q391.8 -21.5 395.6 -19.75Q399.4 -18 406.1 -16.4Q410 -15.5 411.6 -12.9Q413.2 -10.3 413.2 -7.5Q413.2 -3.8 411.15 -1.55Q409.1 0.7 405 0.7ZM366.2 1Q363.6 1 361.2 -0.2Q358.8 -1.4 357.3 -4.6Q355.8 -7.8 355.8 -13.7Q355.8 -17.5 356.5 -23.65Q357.2 -29.8 357.85 -37.5Q358.5 -45.2 358.5 -53.4Q358.5 -56.8 358.35 -59.15Q358.2 -61.5 358.05 -63.15Q357.9 -64.8 357.75 -65.95Q357.6 -67.1 357.6 -68.1Q357.6 -71.7 359.6 -73.85Q361.6 -76 365.1 -76Q368.8 -76 371.2 -73.9Q373.6 -71.8 374.8 -67.1Q376 -62.4 376 -54.6Q376 -50.9 375.65 -47.3Q375.3 -43.7 374.85 -40.25Q374.4 -36.8 373.9 -33.5Q373.4 -30.2 373.05 -27.05Q372.7 -23.9 372.7 -20.9Q372.7 -16.6 372.95 -13.35Q373.2 -10.1 373.2 -6.7Q373.2 -2.7 371.4 -0.85Q369.6 1 366.2 1ZM445.4 1.8Q436.1 1.8 430.15 -1.15Q424.2 -4.1 421.4 -9.25Q418.6 -14.4 418.6 -21Q418.6 -26.7 420.75 -32.35Q422.9 -38 426.85 -42.8Q430.8 -47.6 436.35 -50.45Q441.9 -53.3 448.8 -53.3Q454.9 -53.3 459.5 -51.25Q464.1 -49.2 466.75 -45.2Q469.4 -41.2 469.4 -35.3Q469.4 -29.4 465.8 -25.7Q462.2 -22 456.3 -20.2Q450.4 -18.4 443.5 -18.4Q438 -18.4 434.95 -20.6Q431.9 -22.8 431.9 -25.6Q431.9 -27.3 432.6 -28.1Q433.3 -28.9 434.9 -28.9Q436 -28.9 437.55 -28.65Q439.1 -28.4 441.6 -28.4Q444.4 -28.4 447.05 -29.15Q449.7 -29.9 451.5 -31.25Q453.3 -32.6 453.3 -34.2Q453.3 -36 452.35 -36.9Q451.4 -37.8 449.1 -37.8Q446.1 -37.8 443.65 -36.2Q441.2 -34.6 439.4 -31.95Q437.6 -29.3 436.6 -25.95Q435.6 -22.6 435.6 -19Q435.6 -16.9 436.4 -15.45Q437.2 -14 439 -13.4Q440.8 -12.8 444 -12.8Q450 -12.8 454.05 -13.8Q458.1 -14.8 460.85 -16.15Q463.6 -17.5 465.7 -18.55Q467.8 -19.6 469.9 -19.6Q472.1 -19.6 473.15 -18.25Q474.2 -16.9 474.2 -14.2Q474.2 -11.3 472.15 -8.4Q470.1 -5.5 466.35 -3.25Q462.6 -1 457.3 0.4Q452 1.8 445.4 1.8ZM524.3 1.3Q520 1.3 516.75 -2.2Q513.5 -5.7 513.5 -12.6Q513.5 -16.3 514.75 -21.1Q516 -25.9 518.6 -31.6Q518.8 -36.8 518.15 -41Q517.5 -45.2 516.35 -49.3Q515.2 -53.4 513.9 -58.1Q512.8 -62.1 514.4 -64.65Q516 -67.2 520.6 -67.2Q526.2 -67.2 529.2 -63.9Q532.2 -60.6 534 -52.4L531 -52.8Q534.6 -58.2 539.25 -62.3Q543.9 -66.4 549.4 -68.7Q554.9 -71 560.7 -71Q565.5 -71 568.9 -69.6Q572.3 -68.2 574.5 -65.75Q576.7 -63.3 577.7 -60Q578.7 -56.7 578.7 -52.9Q578.7 -48.1 576.6 -43.65Q574.5 -39.2 570.55 -35.35Q566.6 -31.5 561.25 -28.45Q555.9 -25.4 549.4 -23.4Q555.7 -20.4 562.1 -18.25Q568.5 -16.1 574.2 -14.7Q579.4 -13.5 581.25 -11.85Q583.1 -10.2 583.1 -7.6Q583.1 -3.6 580.15 -1.2Q577.2 1.2 571.5 1.2Q568.7 1.2 564.15 0Q559.6 -1.2 554.2 -3.35Q548.8 -5.5 543.5 -8.25Q538.2 -11 533.75 -14.15Q529.3 -17.3 526.8 -20.5Q525.6 -22.2 525.6 -24.8Q525.6 -27.4 526.7 -29.65Q527.8 -31.9 529.7 -32.3Q538.5 -34.1 544.55 -36.85Q550.6 -39.6 554.3 -42.55Q558 -45.5 559.65 -48.05Q561.3 -50.6 561.3 -52Q561.3 -53.1 560.85 -53.55Q560.4 -54 559.3 -54Q558.6 -54 556.35 -53.3Q554.1 -52.6 551 -50.75Q547.9 -48.9 544.6 -45.55Q541.3 -42.2 538.45 -36.95Q535.6 -31.7 533.8 -24.2Q532 -16.7 532 -6.5Q532 -4 531.15 -2.25Q530.3 -0.5 528.6 0.4Q526.9 1.3 524.3 1.3ZM603.3 -0.3Q597.9 -0.3 593.8 -2.2Q589.7 -4.1 587.4 -7.55Q585.1 -11 585.1 -15.6Q585.1 -20.5 586.8 -25.65Q588.5 -30.8 591.55 -35.5Q594.6 -40.2 598.5 -43.9Q602.4 -47.6 606.8 -49.75Q611.2 -51.9 615.6 -51.9Q620 -51.9 622.8 -49.2Q625.6 -46.5 625.6 -41.3Q625.6 -39.6 624.65 -38.65Q623.7 -37.7 622.4 -37.4Q616.4 -36.3 611.75 -32.7Q607.1 -29.1 604.45 -24.2Q601.8 -19.3 601.8 -14Q601.8 -12.6 602 -11.45Q602.2 -10.3 602.7 -8.6L595.3 -20Q597.8 -18.3 599.7 -17.7Q601.6 -17.1 604 -17.1Q608.6 -17.1 612.8 -22.7Q617 -28.3 618.6 -39.2Q619 -41.8 621.05 -43.2Q623.1 -44.6 625.6 -44.6Q629.9 -44.6 633 -42.45Q636.1 -40.3 637.4 -37.2Q639.4 -32.8 640.95 -29Q642.5 -25.2 644.55 -21.6Q646.6 -18 650.1 -14Q651.6 -12.4 651.65 -9.85Q651.7 -7.3 650.65 -4.7Q649.6 -2.1 647.55 -0.35Q645.5 1.4 642.6 1.4Q640.7 1.4 639.5 0.7Q638.3 0 637.5 -0.9Q635.2 -3.6 633.5 -6.1Q631.8 -8.6 630.3 -11.35Q628.8 -14.1 627.45 -17.4Q626.1 -20.7 624.7 -24.9L630.7 -25.5Q628.6 -18.2 625.55 -13.35Q622.5 -8.5 618.9 -5.6Q615.3 -2.7 611.35 -1.5Q607.4 -0.3 603.3 -0.3ZM667.8 0.6Q662.7 0.6 659.85 -3.4Q657 -7.4 657 -13.5Q657 -22.6 657.6 -29.85Q658.2 -37.1 658.75 -43Q659.3 -48.9 659.3 -53.9Q659.3 -58 658.95 -60.6Q658.6 -63.2 658.2 -65.2Q657.8 -67.2 657.8 -69.4Q657.8 -72 659.45 -74Q661.1 -76 665.1 -76Q668.6 -76 671.2 -74.15Q673.8 -72.3 675.25 -67.9Q676.7 -63.5 676.7 -55.8Q676.7 -52.4 676.35 -48.05Q676 -43.7 675.65 -37.35Q675.3 -31 675.3 -21.4L671.5 -29.1Q675 -37.2 678.75 -42.6Q682.5 -48 686.45 -50.65Q690.4 -53.3 694.4 -53.3Q700.5 -53.3 703.9 -50.15Q707.3 -47 709 -41.05Q710.7 -35.1 711.6 -26.7Q712.2 -21.8 713.05 -18.9Q713.9 -16 714.85 -14.3Q715.8 -12.6 716.6 -11.2Q717.2 -10.1 717.55 -8.85Q717.9 -7.6 717.9 -6.4Q717.9 -2.9 715.75 -0.8Q713.6 1.3 709.5 1.3Q705.1 1.3 702.4 -0.65Q699.7 -2.6 698.25 -6.15Q696.8 -9.7 696.1 -14.3Q695.3 -19.9 694.7 -23.35Q694.1 -26.8 693.5 -29.05Q692.9 -31.3 692.1 -33.3Q690.6 -32.3 687.95 -28.6Q685.3 -24.9 681.95 -18.75Q678.6 -12.6 674.8 -4.1Q673.5 -1.2 671.95 -0.3Q670.4 0.6 667.8 0.6ZM734.3 0.1Q730 0.1 727.65 -2.7Q725.3 -5.5 724.4 -9.85Q723.5 -14.2 723.5 -18.9Q723.5 -23.3 723.9 -27.55Q724.3 -31.8 724.3 -36.1Q724.3 -38.2 724.05 -40.1Q723.8 -42 723.8 -43.8Q723.8 -46.1 725.45 -47.9Q727.1 -49.7 730.3 -49.7Q733.7 -49.7 735.75 -48.2Q737.8 -46.7 738.85 -44.45Q739.9 -42.2 740.1 -39.9L736.5 -38.3Q737.7 -41.9 739.8 -45Q741.9 -48.1 745.05 -50Q748.2 -51.9 752 -51.9Q756 -51.9 758.35 -50.35Q760.7 -48.8 762.15 -45.95Q763.6 -43.1 764.7 -38.9Q765.8 -34.7 766.45 -31.05Q767.1 -27.4 767.3 -24.8L764.1 -25.8Q766.7 -34.3 770.3 -40.1Q773.9 -45.9 778 -48.9Q782.1 -51.9 786.3 -51.9Q794.4 -51.9 798.3 -45.85Q802.2 -39.8 803.8 -27.7Q804.5 -22 805.5 -18.65Q806.5 -15.3 807.45 -13.4Q808.4 -11.5 809 -10.15Q809.6 -8.8 809.6 -7.1Q809.6 -4 807.55 -1.95Q805.5 0.1 801.7 0.1Q798.4 0.1 795.75 -1.35Q793.1 -2.8 791.25 -6.25Q789.4 -9.7 788.4 -15.5Q787.6 -20.7 787 -24.05Q786.4 -27.4 785.9 -29.5Q785.4 -31.6 784.8 -33.2Q784.2 -34.8 783.4 -36.5L787.2 -35.4Q783.7 -32.1 781.2 -28.1Q778.7 -24.1 776.75 -18.75Q774.8 -13.4 772.8 -6.3Q772.1 -3 770.1 -1.45Q768.1 0.1 765.3 0.1Q761.5 0.1 759.2 -1.6Q756.9 -3.3 755.6 -6.75Q754.3 -10.2 753.4 -15.3Q752.3 -21.6 751.55 -25.5Q750.8 -29.4 750 -32.05Q749.2 -34.7 747.9 -37.3L750.4 -35.1Q748.1 -31.7 746.5 -28.5Q744.9 -25.3 743.9 -21.95Q742.9 -18.6 742.3 -14.85Q741.7 -11.1 741.3 -6.5Q741.1 -3.5 739.4 -1.7Q737.7 0.1 734.3 0.1ZM831.6 -0.3Q826.2 -0.3 822.1 -2.2Q818 -4.1 815.7 -7.55Q813.4 -11 813.4 -15.6Q813.4 -20.5 815.1 -25.65Q816.8 -30.8 819.85 -35.5Q822.9 -40.2 826.8 -43.9Q830.7 -47.6 835.1 -49.75Q839.5 -51.9 843.9 -51.9Q848.3 -51.9 851.1 -49.2Q853.9 -46.5 853.9 -41.3Q853.9 -39.6 852.95 -38.65Q852 -37.7 850.7 -37.4Q844.7 -36.3 840.05 -32.7Q835.4 -29.1 832.75 -24.2Q830.1 -19.3 830.1 -14Q830.1 -12.6 830.3 -11.45Q830.5 -10.3 831 -8.6L823.6 -20Q826.1 -18.3 828 -17.7Q829.9 -17.1 832.3 -17.1Q836.9 -17.1 841.1 -22.7Q845.3 -28.3 846.9 -39.2Q847.3 -41.8 849.35 -43.2Q851.4 -44.6 853.9 -44.6Q858.2 -44.6 861.3 -42.45Q864.4 -40.3 865.7 -37.2Q867.7 -32.8 869.25 -29Q870.8 -25.2 872.85 -21.6Q874.9 -18 878.4 -14Q879.9 -12.4 879.95 -9.85Q880 -7.3 878.95 -4.7Q877.9 -2.1 875.85 -0.35Q873.8 1.4 870.9 1.4Q869 1.4 867.8 0.7Q866.6 0 865.8 -0.9Q863.5 -3.6 861.8 -6.1Q860.1 -8.6 858.6 -11.35Q857.1 -14.1 855.75 -17.4Q854.4 -20.7 853 -24.9L859 -25.5Q856.9 -18.2 853.85 -13.35Q850.8 -8.5 847.2 -5.6Q843.6 -2.7 839.65 -1.5Q835.7 -0.3 831.6 -0.3ZM938.1 1.1Q933.5 1.1 930.2 -2.45Q926.9 -6 925.15 -12.85Q923.4 -19.7 923.4 -29.9Q923.4 -31.5 923.3 -32.75Q923.2 -34 922.85 -34.95Q922.5 -35.9 921.8 -36.65Q921.1 -37.4 920 -38Q922.7 -37.9 924.55 -37.55Q926.4 -37.2 927.3 -35.95Q928.2 -34.7 927.9 -31.8Q926 -34.1 924.75 -34.95Q923.5 -35.8 922.1 -35.8Q920.2 -35.8 917.8 -33.65Q915.4 -31.5 912.75 -27.55Q910.1 -23.6 907.55 -18.1Q905 -12.6 902.7 -5.9Q901.4 -1.9 899.7 -0.5Q898 0.9 894.9 0.9Q889.7 0.9 887.4 -3.6Q885.1 -8.1 885.1 -15.1Q885.1 -20 885.55 -23.6Q886 -27.2 886.55 -30.3Q887.1 -33.4 887.55 -36.55Q888 -39.7 888 -43.6Q888 -47.7 889.85 -49.6Q891.7 -51.5 895.4 -51.5Q899.1 -51.5 901.15 -49.3Q903.2 -47.1 903.2 -42.1Q903.2 -39.3 902.8 -37.25Q902.4 -35.2 901.9 -32.95Q901.4 -30.7 901 -27.35Q900.6 -24 900.6 -18.6L896.3 -24.2Q899.7 -33.7 904.35 -40Q909 -46.3 914.2 -49.4Q919.4 -52.5 924.3 -52.5Q931.8 -52.5 935.4 -48.25Q939 -44 939 -37Q939 -30.2 939.45 -25.6Q939.9 -21 940.95 -18.2Q942 -15.4 943.6 -13.7Q945.1 -12.2 945.9 -10.6Q946.7 -9 946.7 -6.5Q946.7 -3.6 944.45 -1.25Q942.2 1.1 938.1 1.1ZM962.7 1Q959.3 1 957.15 -0.45Q955 -1.9 953.95 -4.4Q952.9 -6.9 952.9 -9.8Q952.9 -15.4 952.8 -19.2Q952.7 -23 952.65 -25.85Q952.6 -28.7 952.5 -31.15Q952.4 -33.6 952.4 -36.4Q952.4 -40 953.65 -42.95Q954.9 -45.9 957.5 -47.65Q960.1 -49.4 963.9 -49.4Q967.8 -49.4 970.05 -46.95Q972.3 -44.5 972.4 -39.4Q972.4 -37.6 972.3 -34.4Q972.2 -31.2 972.05 -27.45Q971.9 -23.7 971.75 -19.85Q971.6 -16 971.5 -12.8Q971.4 -9.6 971.4 -7.6Q971.4 -3.9 969.3 -1.45Q967.2 1 962.7 1Z";
export const WORDMARK_DOTS: [number, number][] = [
  [336.9, -48.2],
  [962.4, -49.4],
];
