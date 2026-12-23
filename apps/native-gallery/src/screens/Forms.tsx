import {
  Checkbox,
  FormField,
  Input,
  NumberField,
  RadioGroup,
  Select,
  Slider,
  Stack,
  Switch,
  Text,
  Textarea,
} from "@prism-system/ui-system-plr-native";
import { useState } from "react";

import { Example } from "../Example";

export function FormsScreen() {
  const [email, setEmail] = useState("");
  const [items, setItems] = useState([true, false]);
  const [volume, setVolume] = useState(40);
  const invalid = email !== "" && !/^\S+@\S+\.\S+$/.test(email);
  const all = items.every(Boolean) ? true : items.some(Boolean) ? "indeterminate" : false;

  return (
    <>
      <Example shows={["FormField", "Input"]}>
        <FormField required invalid={invalid}>
          <FormField.Label>Email</FormField.Label>
          <Input
            testID="email"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <FormField.Description>Used only to sign in.</FormField.Description>
          <FormField.Error>Enter an address like name@example.com.</FormField.Error>
        </FormField>
        <FormField disabled>
          <FormField.Label>Account</FormField.Label>
          <Input value="Cannot be changed" />
        </FormField>
        <Input
          accessibilityLabel="Price"
          size="sm"
          defaultValue="12"
          startAdornment={<Text tone="muted">€</Text>}
          endAdornment={<Text tone="muted">per month</Text>}
        />
      </Example>

      <Example shows={["Textarea"]}>
        <Textarea accessibilityLabel="Notes" placeholder="Three lines, scrolls inside" />
        <Textarea accessibilityLabel="Growing notes" autoResize placeholder="Grows with the text" />
      </Example>

      <Example shows={["NumberField"]} note="From 0 to 100, in steps of 5">
        <NumberField
          testID="amount"
          accessibilityLabel="Amount"
          defaultValue={20}
          min={0}
          max={100}
          step={5}
        />
      </Example>

      <Example shows={["Slider"]} note={`Volume ${volume}`}>
        <Slider
          testID="volume"
          accessibilityLabel="Volume"
          value={volume}
          onValueChange={setVolume}
          formatValue={(value) => `${value} percent`}
        />
        <Slider accessibilityLabel="Locked" defaultValue={70} disabled />
      </Example>

      <Example shows={["Checkbox"]}>
        <Stack>
          <Checkbox
            checked={all}
            onCheckedChange={(next) => setItems([next === true, next === true])}
          >
            All chores
          </Checkbox>
          <Checkbox
            checked={items[0]}
            onCheckedChange={(next) => setItems([next === true, items[1] ?? false])}
          >
            Water the plants
          </Checkbox>
          <Checkbox
            checked={items[1]}
            onCheckedChange={(next) => setItems([items[0] ?? false, next === true])}
          >
            Take out the trash
          </Checkbox>
        </Stack>
      </Example>

      <Example shows={["RadioGroup"]}>
        <RadioGroup defaultValue="week" accessibilityLabel="Range">
          <RadioGroup.Item value="day">Day</RadioGroup.Item>
          <RadioGroup.Item value="week">Week</RadioGroup.Item>
          <RadioGroup.Item value="year" disabled>
            Year is not available
          </RadioGroup.Item>
        </RadioGroup>
      </Example>

      <Example shows={["Switch"]}>
        <Switch defaultChecked>Evening reminder</Switch>
        <Switch size="lg">Large switch</Switch>
        <Switch disabled>Unavailable</Switch>
      </Example>

      <Example shows={["Select"]} note="Opens a sheet; drag it down or press outside to close">
        <FormField>
          <FormField.Label>First day of the week</FormField.Label>
          <Select defaultValue="monday">
            <Select.Trigger testID="weekday" />
            <Select.Content title="First day of the week">
              <Select.Group>
                <Select.Label>Common</Select.Label>
                <Select.Item value="monday">Monday</Select.Item>
                <Select.Item value="saturday">Saturday</Select.Item>
                <Select.Item value="sunday">Sunday</Select.Item>
              </Select.Group>
              <Select.Separator />
              <Select.Item value="wednesday" disabled>
                Wednesday
              </Select.Item>
            </Select.Content>
          </Select>
        </FormField>
      </Example>
    </>
  );
}
