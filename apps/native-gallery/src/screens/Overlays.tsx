import {
  Button,
  Cluster,
  Dialog,
  FormField,
  Input,
  Text,
} from "@prism-system/ui-system-plr-native";
import { useState } from "react";

import { Example } from "../Example";
import { useToast } from "../ScreenFrame";

export function OverlaysScreen() {
  const toast = useToast();
  const [name, setName] = useState("Reading");
  return (
    <>
      <Example shows={["Dialog"]} title="Dialog in the center">
        <Dialog>
          <Dialog.Trigger asChild>
            <Button variant="destructive" testID="open-dialog">
              Delete day
            </Button>
          </Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Delete this day?</Dialog.Title>
              <Dialog.Description>
                The plan and the diary entry will be removed. This cannot be undone.
              </Dialog.Description>
            </Dialog.Header>
            <Dialog.Footer>
              <Dialog.Close>Keep</Dialog.Close>
              <Dialog.Close asChild>
                <Button variant="destructive" onPress={() => toast({ title: "Day deleted" })}>
                  Delete
                </Button>
              </Dialog.Close>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog>
      </Example>

      <Example
        shows={["Dialog"]}
        title="Bottom sheet"
        note="The keyboard moves it up, and dragging it down closes it"
      >
        <Dialog>
          <Dialog.Trigger testID="open-sheet">Rename habit</Dialog.Trigger>
          <Dialog.Content presentation="sheet">
            <Dialog.Header>
              <Dialog.Title>Rename habit</Dialog.Title>
            </Dialog.Header>
            <FormField>
              <FormField.Label>Name</FormField.Label>
              <Input testID="habit-name" value={name} onChangeText={setName} />
            </FormField>
            <Dialog.Footer>
              <Dialog.Close asChild>
                <Button testID="sheet-done">Done</Button>
              </Dialog.Close>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog>
        <Text testID="habit">{`Habit: ${name}`}</Text>
      </Example>

      <Example shows={["Toast"]} note="Leaves by itself, or swipe it sideways">
        <Cluster>
          <Button variant="secondary" onPress={() => toast({ title: "Copied" })}>
            Show a toast
          </Button>
          <Button
            variant="secondary"
            testID="toast-action"
            onPress={() =>
              toast({
                title: "Habit archived",
                action: { label: "Undo", run: () => toast({ title: "Restored" }) },
              })
            }
          >
            With an action
          </Button>
        </Cluster>
      </Example>
    </>
  );
}
