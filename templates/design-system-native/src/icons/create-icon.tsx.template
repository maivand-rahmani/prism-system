import {
  useContentColor,
  usePrismTheme,
  type NativeIconComponent,
  type NativeIconProps,
} from "@prism-system/native-core";
import type { LucideIcon } from "lucide-react-native";
import { useWindowDimensions, View } from "react-native";

const DEFAULT_SIZE = 20;

/**
 * Create one public icon. The glyph is an implementation detail: a drawing can
 * be replaced without changing the export or its props.
 */
export function createIcon(displayName: string, Glyph: LucideIcon): NativeIconComponent {
  function Icon({ size = DEFAULT_SIZE, label, decorative, style, ...props }: NativeIconProps) {
    const { colors } = usePrismTheme();
    const ink = useContentColor() ?? colors.text.primary;
    // An icon sits next to text, so it grows with the user's text size too.
    const { fontScale } = useWindowDimensions();
    const name = decorative ? undefined : label?.trim() || undefined;
    return (
      <View
        {...(name
          ? { accessible: true, accessibilityRole: "image", accessibilityLabel: name }
          : { "aria-hidden": true })}
        {...props}
        style={style}
      >
        <Glyph size={size * fontScale} color={ink} strokeWidth={1.75} />
      </View>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}
