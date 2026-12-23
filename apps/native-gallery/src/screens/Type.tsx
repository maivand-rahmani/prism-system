import type { HeadingLevel } from "@prism-system/contract";
import { PrismProvider, usePrismTheme } from "@prism-system/native-core";
import { Heading, Stack, Text } from "prism:system";

import { Example } from "../Example";

const LEVELS: readonly HeadingLevel[] = [1, 2, 3, 4, 5, 6];
const SCRIPTS = [
  { direction: "ltr", title: "Evening", text: "Write down what you want to remember." },
  { direction: "ltr", title: "Вечер", text: "Запишите то, что хочется запомнить." },
  { direction: "rtl", title: "شب", text: "آنچه می‌خواهید به یاد بماند را بنویسید." },
] as const;

export function TypeScreen() {
  const { tokens, scheme, fonts } = usePrismTheme();
  return (
    <>
      <Example shows={["Heading"]}>
        <Stack>
          {LEVELS.map((level) => (
            <Heading key={level} level={level}>{`Level ${level}`}</Heading>
          ))}
        </Stack>
      </Example>
      <Example shows={["Text"]} note="Text grows with the system setting; try the largest one">
        <Stack>
          <Text size="lg">Large text for an introduction.</Text>
          <Text>Regular text has a relaxed line height, because a diary is read slowly.</Text>
          <Text size="sm" tone="secondary">
            Small text explains a control.
          </Text>
          <Text size="xs" tone="muted">
            Extra small text is for a date or a source.
          </Text>
          {/* Only a system with a handwriting family has this variant. */}
          {tokens.typography.family.handwriting ? (
            <Text variant="handwriting">Handwriting is for personal notes.</Text>
          ) : null}
        </Stack>
      </Example>
      <Example shows={["Text"]} title="Scripts and direction">
        {SCRIPTS.map(({ direction, title, text }) => (
          // A nested provider shows another direction inside the current screen.
          <PrismProvider
            key={title}
            tokens={tokens}
            scheme={scheme}
            fonts={fonts}
            direction={direction}
          >
            <Stack>
              <Heading level={3}>{title}</Heading>
              <Text>{text}</Text>
            </Stack>
          </PrismProvider>
        ))}
      </Example>
    </>
  );
}
