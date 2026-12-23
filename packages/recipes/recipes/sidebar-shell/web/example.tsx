"use client";

import * as React from "react";
import { Heading, Stack, Text } from "prism:system";
import type { RecipeExampleProps, RecipeLocale } from "@prism-system/recipes/live";
import {
  SidebarShell,
  sidebarShellLabels,
  type ShellGroup,
  type SidebarShellLabels,
} from "./sidebar-shell";

type Content = {
  labels: SidebarShellLabels;
  product: string;
  account: string;
  groups: ShellGroup[];
  page: { title: string; text: string };
};

const content: Record<RecipeLocale, Content> = {
  en: {
    labels: sidebarShellLabels,
    product: "Northstar",
    account: "Maya Chen",
    groups: [
      {
        id: "plan",
        label: "Plan",
        links: [
          { href: "#today", label: "Today" },
          { href: "#week", label: "Week" },
          { href: "#goals", label: "Goals" },
        ],
      },
      {
        id: "review",
        label: "Review",
        links: [
          { href: "#reports", label: "Reports" },
          { href: "#history", label: "History" },
        ],
      },
    ],
    page: {
      title: "Today",
      text: "The page content goes here. It keeps its own headings and its own width.",
    },
  },
  fa: {
    labels: {
      skip: "رفتن به محتوا",
      navigation: "ناوبری اصلی",
      menu: "فهرست",
      close: "بستن",
    },
    product: "ستارهٔ شمال",
    account: "مایا رحیمی",
    groups: [
      {
        id: "plan",
        label: "برنامه",
        links: [
          { href: "#today", label: "امروز" },
          { href: "#week", label: "هفته" },
          { href: "#goals", label: "هدف‌ها" },
        ],
      },
      {
        id: "review",
        label: "مرور",
        links: [
          { href: "#reports", label: "گزارش‌ها" },
          { href: "#history", label: "گذشته" },
        ],
      },
    ],
    page: {
      title: "امروز",
      text: "محتوای صفحه اینجا می‌آید. سرعنوان‌ها و پهنای خودش را نگه می‌دارد.",
    },
  },
};

export function Example({ locale }: RecipeExampleProps) {
  const { labels, product, account, groups, page } = content[locale];
  const [current, setCurrent] = React.useState("#today");
  const active = groups.flatMap(({ links }) => links).find(({ href }) => href === current);
  return (
    // A router replaces this handler: it moves the current link without a page load.
    <div
      onClick={(event) => {
        const href = (event.target as Element).closest("a")?.getAttribute("href") ?? "";
        if (groups.some(({ links }) => links.some((link) => link.href === href))) setCurrent(href);
      }}
    >
      <SidebarShell
        product={product}
        groups={groups}
        currentHref={current}
        account={{ href: "#account", label: account }}
        labels={labels}
      >
        <Stack>
          <Heading level={1}>{active?.label ?? page.title}</Heading>
          <Text>{page.text}</Text>
        </Stack>
      </SidebarShell>
    </div>
  );
}
