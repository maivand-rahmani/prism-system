"use client";

import * as React from "react";
import {
  RadioGroup as RadioGroupPrimitive,
  RadioGroupIndicator as RadioGroupIndicatorPrimitive,
  RadioGroupItem as RadioGroupItemPrimitive,
  cn,
  type RadioGroupIndicatorProps as CoreRadioGroupIndicatorProps,
  type RadioGroupItemProps as CoreRadioGroupItemProps,
  type RadioGroupProps as CoreRadioGroupProps,
} from "@prism-system/ui-core";
import { useOwnDirection } from "../../direction/index.js";

export type RadioGroupProps = CoreRadioGroupProps;
export type RadioGroupItemProps = CoreRadioGroupItemProps;
export type RadioGroupIndicatorProps = CoreRadioGroupIndicatorProps;
function RadioGroupRoot({ className, dir, ...props }: RadioGroupProps) {
  const direction = useOwnDirection(dir);
  return (
    <RadioGroupPrimitive
      dir={direction}
      className={cn("maivand-plr-ui maivand-plr-radio-group", className)}
      {...props}
    />
  );
}
export const RadioGroupItem = React.forwardRef<HTMLButtonElement, RadioGroupItemProps>(
  function RadioGroupItem({ className, children, ...props }, ref) {
    const childArray = React.Children.toArray(children);
    const indicators = childArray.filter(
      (child) => React.isValidElement(child) && child.type === RadioGroupIndicator,
    );
    const content = childArray.filter(
      (child) => !(React.isValidElement(child) && child.type === RadioGroupIndicator),
    );
    return (
      <RadioGroupItemPrimitive
        ref={ref}
        className={cn("maivand-plr-radio-item", className)}
        {...props}
      >
        {indicators.length > 0 ? indicators : <RadioGroupIndicator />}
        <span className="maivand-plr-radio-copy">{content}</span>
      </RadioGroupItemPrimitive>
    );
  },
);
export const RadioGroupIndicator = React.forwardRef<HTMLSpanElement, RadioGroupIndicatorProps>(
  function RadioGroupIndicator({ className, forceMount, ...props }, ref) {
    return (
      <RadioGroupIndicatorPrimitive
        ref={ref}
        className={cn("maivand-plr-radio-indicator", className)}
        {...props}
        {...(forceMount ? { forceMount: true } : {})}
      />
    );
  },
);
export const RadioGroup = Object.assign(RadioGroupRoot, {
  Item: RadioGroupItem,
  Indicator: RadioGroupIndicator,
});
