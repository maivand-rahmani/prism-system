"use client";

import * as React from "react";
import {
  Button,
  Cluster,
  Dialog,
  Heading,
  Link,
  Separator,
  Sidebar,
  Stack,
  Text,
} from "prism:system";
import styles from "./sidebar-shell.module.css";

export interface ShellLink {
  href: string;
  label: string;
}

export interface ShellGroup {
  id: string;
  /** Names the group for everyone, for example "Reports". */
  label: string;
  links: ShellLink[];
}

export const sidebarShellLabels = {
  skip: "Skip to the content",
  navigation: "Main navigation",
  menu: "Menu",
  close: "Close",
};
export type SidebarShellLabels = typeof sidebarShellLabels;

function Navigation({
  groups,
  currentHref,
  label,
  onNavigate,
}: {
  groups: ShellGroup[];
  currentHref: string;
  label: string;
  onNavigate?: () => void;
}) {
  const id = React.useId();
  return (
    <nav aria-label={label} className={styles.navigation}>
      {groups.map((group) => (
        <Stack key={group.id}>
          <Text as="span" id={`${id}-${group.id}`}>
            {group.label}
          </Text>
          <ul className={styles.group} aria-labelledby={`${id}-${group.id}`}>
            {group.links.map((link) => {
              const current = link.href === currentHref;
              return (
                <li key={link.href}>
                  <Button
                    asChild
                    fullWidth
                    className={styles.link}
                    variant={current ? "secondary" : "ghost"}
                  >
                    <a
                      href={link.href}
                      aria-current={current ? "page" : undefined}
                      onClick={onNavigate}
                    >
                      {link.label}
                    </a>
                  </Button>
                </li>
              );
            })}
          </ul>
        </Stack>
      ))}
    </nav>
  );
}

export function SidebarShell({
  product,
  groups,
  currentHref,
  account,
  children,
  labels = sidebarShellLabels,
}: {
  product: string;
  groups: ShellGroup[];
  currentHref: string;
  account: ShellLink;
  children: React.ReactNode;
  labels?: SidebarShellLabels;
}) {
  const mainId = React.useId();
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <>
      <div className={styles.skip}>
        <Link href={`#${mainId}`}>{labels.skip}</Link>
      </div>

      <header className={styles.topBar}>
        <Heading level={2}>{product}</Heading>
        <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
          <Dialog.Trigger>{labels.menu}</Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{product}</Dialog.Title>
            </Dialog.Header>
            <Navigation
              groups={groups}
              currentHref={currentHref}
              label={labels.navigation}
              onNavigate={() => setMenuOpen(false)}
            />
            <Dialog.Footer>
              <Link href={account.href}>{account.label}</Link>
              <Dialog.Close>{labels.close}</Dialog.Close>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog>
      </header>

      <Sidebar className={styles.frame}>
        <div className={styles.side}>
          <Stack>
            <Heading level={2}>{product}</Heading>
            <Navigation groups={groups} currentHref={currentHref} label={labels.navigation} />
            <Separator decorative />
            <Cluster>
              <Link href={account.href}>{account.label}</Link>
            </Cluster>
          </Stack>
        </div>
        <main id={mainId} tabIndex={-1} className={styles.main}>
          {children}
        </main>
      </Sidebar>
    </>
  );
}
