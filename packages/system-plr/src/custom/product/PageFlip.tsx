"use client";

import * as React from "react";
import { cn } from "@prism-system/ui-core";
import { prefersReducedMotion } from "./shared.js";

export interface PageFlipProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Identity of the current page. The page turns when this changes. */
  pageKey: string | number;
  /**
   * Which way to turn. Omit it to compare keys: a larger key turns forward.
   * ISO dates compare correctly.
   */
  direction?: "forward" | "backward";
  /**
   * `spread` turns one half over the middle fold, like an open book. It needs
   * room, so below 56rem of width it turns the whole sheet. `sheet` always
   * turns the whole sheet.
   */
  mode?: "spread" | "sheet";
  /**
   * True while the next page is loading. The old page stays in view and turns
   * once this is false again, so no one watches an empty page turn. After
   * about a second the loading page shows through anyway.
   */
  pending?: boolean;
}

interface Snapshot {
  element: HTMLElement;
  height: number;
  pageKey: string | number;
}

const SPREAD_MIN_WIDTH = 896;
const MAX_HOLD = 1200;
const EASE = "cubic-bezier(.45,.05,.25,1)";

/** A still copy for the turning sheet: no duplicate ids, names, or reachable controls. */
function takeSnapshot(source: HTMLElement): HTMLElement {
  const copy = source.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>("*"))]) {
    element.removeAttribute("id");
    element.removeAttribute("name");
    element.removeAttribute("autofocus");
    element.removeAttribute("aria-live");
    // Skip entrance animations to their last frame, so drawn ticks and grown bars stay visible.
    element.style.animationDuration = "1ms";
    element.style.animationDelay = "0s";
  }
  copy.classList.add("maivand-plr-page-flip-copy");
  return copy;
}

function face(copy: HTMLElement, className: string): HTMLElement {
  const element = document.createElement("div");
  element.className = `maivand-plr-page-flip-face ${className}`;
  const shade = document.createElement("div");
  shade.className = "maivand-plr-page-flip-shade";
  element.append(copy, shade);
  return element;
}

/**
 * Turns its content like a page in a book when `pageKey` changes. The new page
 * is live at once underneath; only still pictures of the pages move above it,
 * so nothing waits for the animation and focus is never trapped in it. With
 * reduced motion, or without the Web Animations API, the page just changes.
 */
export class PageFlip extends React.Component<PageFlipProps> {
  private readonly rootRef = React.createRef<HTMLDivElement>();
  private readonly pageRef = React.createRef<HTMLDivElement>();
  private stage: HTMLElement | null = null;

  private held: Snapshot | null = null;
  private holdTimer: number | undefined;

  override getSnapshotBeforeUpdate(previous: PageFlipProps): Snapshot | null {
    const page = this.pageRef.current;
    const leaves = previous.pageKey !== this.props.pageKey;
    const startsLoading = !previous.pending && this.props.pending === true;
    if (!page || (!leaves && !startsLoading)) return null;
    // One page is already held, or this one is itself still loading and not worth keeping.
    if (this.held || previous.pending) return null;
    if (prefersReducedMotion() || typeof page.animate !== "function") return null;
    return {
      element: takeSnapshot(page),
      height: page.offsetHeight,
      pageKey: previous.pageKey,
    };
  }

  override componentDidUpdate(
    previous: PageFlipProps,
    _state: unknown,
    snapshot: Snapshot | null,
  ): void {
    if (snapshot) {
      if (this.props.pending) this.hold(snapshot);
      else this.turn(snapshot);
      return;
    }
    if (previous.pending && !this.props.pending && this.held) {
      const old = this.held;
      this.clear();
      if (old.pageKey !== this.props.pageKey) this.turn(old);
    }
  }

  override componentWillUnmount(): void {
    this.clear();
  }

  /** Keeps the old page in view, flat, while the next one loads underneath. */
  private hold(old: Snapshot): void {
    const root = this.rootRef.current;
    if (!root) return;
    this.clear();
    this.held = old;
    const stage = this.createStage(old.height);
    stage.append(face(old.element.cloneNode(true) as HTMLElement, ""));
    this.stage = stage;
    root.style.minHeight = `${old.height}px`;
    root.dataset.holding = "";
    root.append(stage);
    this.holdTimer = window.setTimeout(() => this.clear(), MAX_HOLD);
  }

  private createStage(height: number): HTMLElement {
    const stage = document.createElement("div");
    stage.className = "maivand-plr-page-flip-stage";
    stage.setAttribute("aria-hidden", "true");
    stage.setAttribute("inert", "");
    stage.style.height = `${height}px`;
    return stage;
  }

  private clear(): void {
    window.clearTimeout(this.holdTimer);
    this.held = null;
    const root = this.rootRef.current;
    if (root) {
      root.style.minHeight = "";
      delete root.dataset.holding;
    }
    this.stage?.remove();
    this.stage = null;
  }

  private turn(old: Snapshot): void {
    const root = this.rootRef.current;
    const page = this.pageRef.current;
    if (!root || !page) return;
    this.clear();

    const forward =
      (this.props.direction ?? (this.props.pageKey > old.pageKey ? "forward" : "backward")) ===
      "forward";
    const rtl = getComputedStyle(root).direction === "rtl";
    // Physically, a forward turn moves the right leaf to the left, unless the book reads right to left.
    const toLeft = forward !== rtl;
    const spread = this.props.mode !== "sheet" && root.offsetWidth >= SPREAD_MIN_WIDTH;

    const stage = this.createStage(Math.max(old.height, page.offsetHeight));
    const leaf = document.createElement("div");
    leaf.className = "maivand-plr-page-flip-leaf";
    stage.append(leaf);

    let frames: Keyframe[];
    let duration: number;
    if (spread) {
      const landing = toLeft ? "left" : "right";
      const lifting = toLeft ? "right" : "left";
      // The half the leaf will land on keeps showing the old page until it is covered.
      const resting = face(old.element.cloneNode(true) as HTMLElement, "");
      resting.dataset.half = landing;
      stage.prepend(resting);
      const front = face(old.element, "");
      front.dataset.half = lifting;
      const back = face(takeSnapshot(page), "maivand-plr-page-flip-back");
      back.dataset.half = landing;
      leaf.append(front, back);
      leaf.style.transformOrigin = "50% 50%";
      frames = [
        { transform: "rotateY(0deg)" },
        { transform: `rotateY(${toLeft ? -180 : 180}deg)` },
      ];
      duration = 820;
    } else {
      leaf.append(face(old.element, ""));
      leaf.style.transformOrigin = `${toLeft ? "0%" : "100%"} 50%`;
      const sign = toLeft ? -1 : 1;
      frames = [
        { transform: "rotateY(0deg) skewY(0deg)", opacity: 1 },
        { transform: `rotateY(${sign * 62}deg) skewY(${sign * -2}deg)`, opacity: 1, offset: 0.62 },
        { transform: `rotateY(${sign * 100}deg) skewY(0deg)`, opacity: 0 },
      ];
      duration = 560;
    }

    this.stage = stage;
    root.append(stage);
    const finish = () => {
      stage.remove();
      if (this.stage === stage) this.stage = null;
    };
    const turning = leaf.animate(frames, { duration, easing: EASE, fill: "forwards" });
    for (const shade of Array.from(stage.querySelectorAll(".maivand-plr-page-flip-shade"))) {
      shade.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], {
        duration,
        easing: EASE,
      });
    }
    turning.onfinish = finish;
    turning.oncancel = finish;
  }

  override render(): React.ReactNode {
    const {
      pageKey: _key,
      direction: _direction,
      mode: _mode,
      pending: _pending,
      className,
      children,
      ...props
    } = this.props;
    return (
      <div
        {...props}
        className={cn("maivand-plr-ui", "maivand-plr-page-flip", className)}
        ref={this.rootRef}
      >
        <div className="maivand-plr-page-flip-page" ref={this.pageRef}>
          {children}
        </div>
      </div>
    );
  }
}
