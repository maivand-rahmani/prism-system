"use client";

import * as React from "react";
import { Button, DropdownMenu, Heading } from "prism:system";
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  HomeIcon,
  MoreHorizontalIcon,
  SettingsIcon,
  UserIcon,
} from "prism:system/icons";
import styles from "./top-bar-shell.module.css";

/**
 * Icons are chosen by name, so a Server Component can pass the navigation as
 * plain data. Replace the list with the icons the product needs.
 */
const icons = {
  home: HomeIcon,
  calendar: CalendarIcon,
  check: CheckIcon,
  clock: ClockIcon,
  settings: SettingsIcon,
  user: UserIcon,
};

export interface NavigationItem {
  href: string;
  label: string;
  icon: keyof typeof icons;
}

export const topBarShellLabels = {
  navigation: "Main navigation",
  more: "More",
};
export type TopBarShellLabels = typeof topBarShellLabels;

function ItemIcon({ name }: { name: keyof typeof icons }) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" className={styles.icon} />;
}

/** One link that looks like the system's buttons and tells which page is open. */
function NavigationLink({
  item,
  current,
  tab = false,
}: {
  item: NavigationItem;
  current: boolean;
  tab?: boolean;
}) {
  return (
    <Button
      asChild
      size="sm"
      variant={current ? "secondary" : "ghost"}
      className={tab ? styles.tab : undefined}
    >
      <a href={item.href} aria-current={current ? "page" : undefined}>
        {tab ? (
          <span className={styles.tabContent}>
            <ItemIcon name={item.icon} />
            {item.label}
          </span>
        ) : (
          <>
            <ItemIcon name={item.icon} />
            {item.label}
          </>
        )}
      </a>
    </Button>
  );
}

export function TopBarShell({
  product,
  items,
  secondary,
  currentHref,
  onNavigate,
  children,
  labels = topBarShellLabels,
}: {
  product: string;
  /** Up to four pages people open every day. They become the tabs on a phone. */
  items: NavigationItem[];
  /** Everything else: in the account menu on a wide screen, under More on a phone. */
  secondary: NavigationItem[];
  currentHref: string;
  /** Menu items are not links, so the product's router opens them. */
  onNavigate: (href: string) => void;
  children: React.ReactNode;
  labels?: TopBarShellLabels;
}) {
  const moreCurrent = secondary.some(({ href }) => href === currentHref);
  const menuItems = secondary.map((item) => (
    <DropdownMenu.Item key={item.href} onSelect={() => onNavigate(item.href)}>
      {item.label}
    </DropdownMenu.Item>
  ));

  return (
    <>
      <header className={styles.bar}>
        <Heading level={2}>{product}</Heading>
        {/* `display: none` removes the hidden bar from the accessibility tree too. */}
        <nav aria-label={labels.navigation}>
          <ul className={styles.links}>
            {items.map((item) => (
              <li key={item.href}>
                <NavigationLink item={item} current={item.href === currentHref} />
              </li>
            ))}
            <li>
              <DropdownMenu>
                <DropdownMenu.Trigger>{labels.more}</DropdownMenu.Trigger>
                <DropdownMenu.Content align="end">{menuItems}</DropdownMenu.Content>
              </DropdownMenu>
            </li>
          </ul>
        </nav>
      </header>

      <main className={styles.main}>{children}</main>

      <nav aria-label={labels.navigation} className={styles.tabs}>
        <ul className={styles.tabList}>
          {items.map((item) => (
            <li key={item.href}>
              <NavigationLink tab item={item} current={item.href === currentHref} />
            </li>
          ))}
          <li>
            <DropdownMenu>
              <DropdownMenu.Trigger asChild>
                <Button
                  size="sm"
                  variant={moreCurrent ? "secondary" : "ghost"}
                  className={styles.tab}
                >
                  <span className={styles.tabContent}>
                    <MoreHorizontalIcon aria-hidden="true" className={styles.icon} />
                    {labels.more}
                  </span>
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content side="top" align="end">
                {menuItems}
              </DropdownMenu.Content>
            </DropdownMenu>
          </li>
        </ul>
      </nav>
    </>
  );
}
