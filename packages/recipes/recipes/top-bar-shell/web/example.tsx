"use client";

import * as React from "react";
import { Heading } from "prism:system";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  TopBarShell,
  topBarShellLabels,
  type NavigationItem,
  type TopBarShellLabels,
} from "./top-bar-shell";

type Content = {
  labels: TopBarShellLabels;
  product: string;
  items: NavigationItem[];
  secondary: NavigationItem[];
};

const content: Record<RecipeLocale, Content> = {
  en: {
    labels: topBarShellLabels,
    product: "Northstar",
    items: [
      { href: "#today", label: "Today", icon: "home" },
      { href: "#week", label: "Week", icon: "calendar" },
      { href: "#habits", label: "Habits", icon: "check" },
    ],
    secondary: [
      { href: "#history", label: "History", icon: "clock" },
      { href: "#settings", label: "Settings", icon: "settings" },
      { href: "#account", label: "Account", icon: "user" },
    ],
  },
  fa: {
    labels: { navigation: "ناوبری اصلی", more: "بیشتر" },
    product: "ستارهٔ شمال",
    items: [
      { href: "#today", label: "امروز", icon: "home" },
      { href: "#week", label: "هفته", icon: "calendar" },
      { href: "#habits", label: "عادت‌ها", icon: "check" },
    ],
    secondary: [
      { href: "#history", label: "گذشته", icon: "clock" },
      { href: "#settings", label: "تنظیمات", icon: "settings" },
      { href: "#account", label: "حساب", icon: "user" },
    ],
  },
};

export function Example({ locale }: RecipeExampleProps) {
  const { labels, product, items, secondary } = content[locale];
  const [current, setCurrent] = React.useState("#today");
  const page = [...items, ...secondary].find(({ href }) => href === current);
  return (
    // A router replaces this handler: it moves the current link without a page load.
    <div
      onClick={(event) => {
        const href = (event.target as Element).closest("a")?.getAttribute("href");
        if (href) setCurrent(href);
      }}
    >
      <TopBarShell
        product={product}
        items={items}
        secondary={secondary}
        currentHref={current}
        onNavigate={setCurrent}
        labels={labels}
      >
        <Heading level={1}>{page?.label}</Heading>
      </TopBarShell>
    </div>
  );
}
