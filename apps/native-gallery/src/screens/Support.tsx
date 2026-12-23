import kit from "@prism-examples/habit-kit/prism.components.json";
import { COMPONENT_NAMES, NATIVE_EXPECTATIONS } from "@prism-system/contract";
import { parseNativeManifest } from "@prism-system/contract/catalog";
import { parseComponentKit } from "@prism-system/contract/kit";
import manifestJson from "@prism-system/ui-system-plr-native/manifest";
import { Badge, Card, Cluster, Heading, Stack, Text } from "@prism-system/ui-system-plr-native";

const manifest = parseNativeManifest(manifestJson);
const habitKit = parseComponentKit(kit);

const VERIFIED_LABEL: Record<string, string> = {
  types: "Types",
  render: "Behavior tests",
  "ios-simulator": "iOS Simulator",
  "android-emulator": "Android Emulator",
  "ios-device": "iPhone",
  "android-device": "Android phone",
};

function Verified({ by }: { by: readonly string[] }) {
  return (
    <Cluster>
      {by.map((name) => (
        <Badge key={name} size="sm" variant="success" dot>
          {VERIFIED_LABEL[name] ?? name}
        </Badge>
      ))}
    </Cluster>
  );
}

export function SupportScreen() {
  return (
    <>
      <Text>
        Read from the manifest inside the installed package. A check is listed only when it really
        ran.
      </Text>
      <Stack>
        {COMPONENT_NAMES.map((name) => {
          const { level, parity, note } = NATIVE_EXPECTATIONS[name];
          const component = manifest.components[name];
          return (
            <Card key={name} padding="sm" variant={component ? "default" : "outline"}>
              <Cluster>
                <Heading level={5}>{name}</Heading>
                {component ? null : (
                  <Badge size="sm" variant={level === "none" ? "outline" : "warning"}>
                    {level === "none" ? "Not on phones" : "Not implemented"}
                  </Badge>
                )}
                {component && parity === "adapted" ? (
                  <Badge size="sm" variant="info">
                    Adapted
                  </Badge>
                ) : null}
              </Cluster>
              {note ? (
                <Text size="sm" tone="secondary">
                  {note}
                </Text>
              ) : null}
              {component ? <Verified by={component.verified} /> : null}
            </Card>
          );
        })}
      </Stack>
      <Stack>
        <Heading level={3}>{habitKit.name}</Heading>
        {Object.entries(habitKit.components).map(([name, component]) => (
          <Card key={name} padding="sm">
            <Heading level={5}>{name}</Heading>
            <Text size="sm" tone="secondary">
              {component.summary}
            </Text>
            <Verified by={component.platforms.native?.verified ?? []} />
          </Card>
        ))}
      </Stack>
    </>
  );
}
