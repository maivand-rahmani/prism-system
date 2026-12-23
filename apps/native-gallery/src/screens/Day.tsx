import {
  Alert,
  Button,
  Card,
  Checkbox,
  FormField,
  NumberField,
  Progress,
  Select,
  Slider,
  Stack,
  Text,
  Textarea,
} from "prism:system";
import { useState } from "react";

import { useToast } from "../ScreenFrame";

const TASKS = ["Morning walk", "Read ten pages", "Call home"];
// An empty string is "nothing chosen"; `undefined` would let the list keep its own value.
const EMPTY = { mood: "", energy: 5, sleep: 8 as number | null };

/** A vertical slice of a planner's evening: the kind of screen the system is for. */
export function DayScreen() {
  const toast = useToast();
  const [done, setDone] = useState<readonly string[]>([]);
  const [entry, setEntry] = useState(EMPTY);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"editing" | "invalid" | "saving" | "saved">("editing");

  const toggle = (task: string) =>
    setDone((current) =>
      current.includes(task) ? current.filter((item) => item !== task) : [...current, task],
    );
  const reset = () => {
    setEntry(EMPTY);
    setNote("");
    setDone([]);
    setStatus("editing");
  };
  const save = () => {
    if (!entry.mood) {
      setStatus("invalid");
      return;
    }
    setStatus("saving");
    // Stands in for a request, so that the busy state is visible.
    setTimeout(() => {
      setStatus("saved");
      toast({ title: "Day saved", action: { label: "Undo", run: reset } });
    }, 900);
  };

  return (
    <>
      <Card>
        <Card.Header>
          <Card.Title>Plan of the day</Card.Title>
          <Card.Description>{`${done.length} of ${TASKS.length} done`}</Card.Description>
        </Card.Header>
        <Progress accessibilityLabel="Tasks done" value={done.length} max={TASKS.length} />
        <Card.Content>
          {TASKS.map((task) => (
            <Checkbox key={task} checked={done.includes(task)} onCheckedChange={() => toggle(task)}>
              {task}
            </Checkbox>
          ))}
        </Card.Content>
      </Card>

      <Stack>
        <FormField required invalid={status === "invalid"}>
          <FormField.Label>Mood</FormField.Label>
          <Select
            value={entry.mood}
            placeholder="How was it?"
            onValueChange={(mood) => {
              setEntry({ ...entry, mood });
              setStatus("editing");
            }}
          >
            <Select.Trigger testID="mood" />
            <Select.Content title="How was the day?">
              <Select.Item value="calm">Calm</Select.Item>
              <Select.Item value="glad">Glad</Select.Item>
              <Select.Item value="tired">Tired</Select.Item>
              <Select.Item value="sad">Sad</Select.Item>
            </Select.Content>
          </Select>
          <FormField.Error>Choose a mood to save the day.</FormField.Error>
        </FormField>

        <FormField>
          <FormField.Label>Energy</FormField.Label>
          <Slider
            testID="energy"
            min={1}
            max={10}
            value={entry.energy}
            onValueChange={(energy) => setEntry({ ...entry, energy })}
            formatValue={(value) => `${value} of 10`}
          />
          <FormField.Description>{`${entry.energy} of 10`}</FormField.Description>
        </FormField>

        <FormField>
          <FormField.Label>Hours of sleep</FormField.Label>
          <NumberField
            testID="sleep"
            min={0}
            max={24}
            step={0.5}
            value={entry.sleep}
            onValueChange={(sleep) => setEntry({ ...entry, sleep })}
          />
        </FormField>

        <FormField>
          <FormField.Label>Diary</FormField.Label>
          <Textarea
            testID="diary"
            autoResize
            placeholder="A few words about today"
            value={note}
            onChangeText={setNote}
          />
        </FormField>
        {note ? (
          <Text variant="handwriting" testID="diary-preview">
            {note}
          </Text>
        ) : null}
      </Stack>

      {status === "saved" ? (
        <Alert variant="success">
          <Alert.Title>The day is saved</Alert.Title>
          <Alert.Description>You can still change it until midnight.</Alert.Description>
        </Alert>
      ) : null}
      <Button testID="save" fullWidth size="lg" loading={status === "saving"} onPress={save}>
        Save day
      </Button>
    </>
  );
}
