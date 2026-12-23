import { View, type ViewStyle } from "react-native";

export type GlyphName = "check" | "minus" | "plus" | "close" | "chevron-down";

export interface GlyphProps {
  name: GlyphName;
  color: string;
  size?: number;
}

const STROKE = 2;

function bar(size: number, color: string, transform?: ViewStyle["transform"]): ViewStyle {
  return {
    position: "absolute",
    width: size,
    height: STROKE,
    borderRadius: STROKE,
    backgroundColor: color,
    ...(transform && { transform }),
  };
}

/** A rotated corner: two borders of a box. `ltr` keeps it from mirroring. */
function corner(width: number, height: number, color: string, lift: number): ViewStyle {
  return {
    width,
    height,
    borderColor: color,
    borderBottomWidth: STROKE,
    borderEndWidth: STROKE,
    transform: [{ translateY: -lift }, { rotate: "45deg" }],
  };
}

/**
 * The few marks that controls need to work, drawn with plain views so that no
 * component depends on an icon or SVG package. They carry no meaning alone and
 * are hidden from assistive technology.
 */
export function Glyph({ name, color, size = 16 }: GlyphProps) {
  const marks: Record<GlyphName, ViewStyle[]> = {
    check: [corner(size * 0.38, size * 0.68, color, size * 0.08)],
    "chevron-down": [corner(size * 0.5, size * 0.5, color, size * 0.14)],
    minus: [bar(size * 0.7, color)],
    plus: [bar(size * 0.7, color), bar(size * 0.7, color, [{ rotate: "90deg" }])],
    close: [
      bar(size * 0.85, color, [{ rotate: "45deg" }]),
      bar(size * 0.85, color, [{ rotate: "-45deg" }]),
    ],
  };
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        direction: "ltr",
      }}
    >
      {marks[name].map((style, index) => (
        <View key={index} style={style} />
      ))}
    </View>
  );
}
