/**
 * CSS color parsing for the subset a cross-platform token may use: hex,
 * `rgb()`, `hsl()`, `hwb()`, `oklab()`, `oklch()`, `white`, `black`, and
 * `transparent`. Anything else is valid on the web only and is reported when a
 * native output is requested.
 */

/** @typedef {{ r: number, g: number, b: number, a: number }} Rgba sRGB channels `0..255`, alpha `0..1`. */

/** @type {Readonly<Record<string, Rgba>>} */
const KEYWORDS = Object.freeze({
  white: { r: 255, g: 255, b: 255, a: 1 },
  black: { r: 0, g: 0, b: 0, a: 1 },
  transparent: { r: 0, g: 0, b: 0, a: 0 },
});

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * @param {string} hex
 * @returns {Rgba | null}
 */
function parseHex(hex) {
  if (!/^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(hex)) return null;
  const full = hex.length <= 4 ? [...hex].map((char) => char + char).join("") : hex;
  /** @param {number} at */
  const channel = (at) => Number.parseInt(full.slice(at, at + 2), 16);
  return {
    r: channel(0),
    g: channel(2),
    b: channel(4),
    a: full.length === 8 ? channel(6) / 255 : 1,
  };
}

/**
 * A number or percentage; a percentage is scaled so that `100%` is `full`.
 *
 * @param {string | undefined} text
 * @param {number} full
 * @returns {number | null}
 */
function parseAmount(text, full) {
  const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(%?)$/.exec(text ?? "");
  if (!match) return null;
  return match[2] === "%" ? (Number(match[1]) / 100) * full : Number(match[1]);
}

/**
 * @param {string | undefined} text
 * @returns {number | null} Degrees in `0..360`.
 */
function parseHue(text) {
  const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(deg|turn|rad)?$/.exec(text ?? "");
  if (!match) return null;
  const scale = match[2] === "turn" ? 360 : match[2] === "rad" ? 180 / Math.PI : 1;
  return (((Number(match[1]) * scale) % 360) + 360) % 360;
}

/**
 * @param {number} h
 * @param {number} s
 * @param {number} l
 */
function hslToRgb(h, s, l) {
  const chroma = s * Math.min(l, 1 - l);
  /** @param {number} n */
  const channel = (n) => {
    const k = (n + h / 30) % 12;
    return (l - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return { r: channel(0), g: channel(8), b: channel(4) };
}

/**
 * @param {number} l
 * @param {number} a
 * @param {number} b
 */
function oklabToRgb(l, a, b) {
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  /** @param {number} linear */
  const encode = (linear) => {
    const value = clamp(linear, 0, 1);
    return (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055) * 255;
  };
  return {
    r: encode(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
    g: encode(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
    b: encode(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
  };
}

/**
 * @param {string} name
 * @param {string[]} parts
 * @returns {{ r: number, g: number, b: number } | null}
 */
function parseFunction(name, parts) {
  if (name === "rgb") {
    const [r, g, b] = [0, 1, 2].map((index) => parseAmount(parts[index], 255));
    return r == null || g == null || b == null ? null : { r, g, b };
  }
  if (name === "hsl" || name === "hwb") {
    const hue = parseHue(parts[0]);
    const second = parseAmount(parts[1], 1);
    const third = parseAmount(parts[2], 1);
    if (hue === null || second === null || third === null) return null;
    if (!parts[1]?.endsWith("%") || !parts[2]?.endsWith("%")) return null;
    if (name === "hsl") return hslToRgb(hue, clamp(second, 0, 1), clamp(third, 0, 1));
    const sum = second + third;
    const white = sum > 1 ? second / sum : second;
    const black = sum > 1 ? third / sum : third;
    const pure = hslToRgb(hue, 1, 0.5);
    /** @param {number} channel */
    const mix = (channel) => channel * (1 - white - black) + white * 255;
    return { r: mix(pure.r), g: mix(pure.g), b: mix(pure.b) };
  }
  if (name === "oklab" || name === "oklch") {
    const lightness = parseAmount(parts[0], 1);
    const second = parseAmount(parts[1], 0.4);
    if (lightness === null || second === null) return null;
    if (name === "oklab") {
      const third = parseAmount(parts[2], 0.4);
      return third === null ? null : oklabToRgb(lightness, second, third);
    }
    const hue = parseHue(parts[2]);
    if (hue === null) return null;
    const radians = (hue * Math.PI) / 180;
    return oklabToRgb(lightness, second * Math.cos(radians), second * Math.sin(radians));
  }
  return null;
}

/**
 * Parse a color literal, or return `null` when it is outside the portable
 * subset. Out-of-gamut `oklab`/`oklch` values clamp to sRGB.
 *
 * @param {string} literal
 * @returns {Rgba | null}
 */
export function parseColor(literal) {
  const text = literal.trim().toLowerCase();
  if (Object.hasOwn(KEYWORDS, text)) return { .../** @type {Rgba} */ (KEYWORDS[text]) };
  if (text.startsWith("#")) return parseHex(text.slice(1));
  const call = /^(rgb|hsl|hwb|oklab|oklch)a?\(([^()]*)\)$/.exec(text);
  if (!call) return null;
  const [channels = "", slashAlpha, extra] = (call[2] ?? "").split("/");
  if (extra !== undefined) return null;
  const parts = channels
    .split(channels.includes(",") ? "," : /\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const legacyAlpha = parts.length === 4 && slashAlpha === undefined ? parts.pop() : undefined;
  if (parts.length !== 3) return null;
  const alphaText = slashAlpha?.trim() ?? legacyAlpha;
  const alpha = alphaText === undefined ? 1 : parseAmount(alphaText, 1);
  const channelsRgb = parseFunction(/** @type {string} */ (call[1]), parts);
  if (channelsRgb === null || alpha === null) return null;
  /** @param {number} value */
  const byte = (value) => Math.round(clamp(value, 0, 255));
  return {
    r: byte(channelsRgb.r),
    g: byte(channelsRgb.g),
    b: byte(channelsRgb.b),
    a: clamp(alpha, 0, 1),
  };
}

/**
 * Format a color in the form both React Native and every browser parse:
 * `#rrggbb` when opaque, otherwise legacy comma-separated `rgba()`.
 *
 * @param {Rgba} color
 * @returns {string}
 */
export function formatPortableColor(color) {
  if (color.a >= 1) {
    return `#${[color.r, color.g, color.b]
      .map((channel) => channel.toString(16).padStart(2, "0"))
      .join("")}`;
  }
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${Number(color.a.toFixed(4))})`;
}

/**
 * Composite a translucent color over an opaque backdrop.
 *
 * @param {Rgba} color
 * @param {Rgba} backdrop
 * @returns {Rgba}
 */
export function compositeOver(color, backdrop) {
  /** @param {"r" | "g" | "b"} key */
  const mix = (key) => Math.round(color[key] * color.a + backdrop[key] * (1 - color.a));
  return { r: mix("r"), g: mix("g"), b: mix("b"), a: 1 };
}

/** @param {Rgba} color */
function relativeLuminance(color) {
  /** @param {number} channel */
  const linear = (channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(color.r) + 0.7152 * linear(color.g) + 0.0722 * linear(color.b);
}

/**
 * WCAG 2 contrast ratio. A translucent foreground is composited first; the
 * background must be opaque.
 *
 * @param {Rgba} foreground
 * @param {Rgba} background
 * @returns {number}
 */
export function contrastRatio(foreground, background) {
  const front = relativeLuminance(
    foreground.a < 1 ? compositeOver(foreground, background) : foreground,
  );
  const back = relativeLuminance(background);
  return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05);
}
