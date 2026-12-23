import { act } from "@testing-library/react-native";

type Handler = (event: unknown) => unknown;

/**
 * One finger that lands on `element` and moves in steps.
 *
 * `claimed` is a parent that takes every touch its content leaves, as the
 * platform modal does. React Native does not ask the content again after that.
 */
export async function drag(
  element: { props: Record<string, unknown> },
  { dx = 0, dy = 0, claimed = false }: { dx?: number; dy?: number; claimed?: boolean },
) {
  const { props } = element;
  const ask = (name: string, event: unknown) => (props[name] as Handler | undefined)?.(event);
  const STEPS = 8;
  let previous = { x: 0, y: 0, time: 1 };
  const touchAt = (step: number) => {
    const now = { x: (dx * step) / STEPS, y: (dy * step) / STEPS, time: 1 + step * 16 };
    const record = {
      touchActive: true,
      startPageX: 0,
      startPageY: 0,
      startTimeStamp: 1,
      currentPageX: now.x,
      currentPageY: now.y,
      currentTimeStamp: now.time,
      previousPageX: previous.x,
      previousPageY: previous.y,
      previousTimeStamp: previous.time,
    };
    previous = now;
    return {
      nativeEvent: { touches: [{}], changedTouches: [{}], pageX: now.x, pageY: now.y },
      touchHistory: {
        touchBank: [record],
        numberActiveTouches: 1,
        indexOfSingleActiveTouch: 0,
        mostRecentTimeStamp: now.time,
      },
    };
  };

  await act(async () => {
    const start = touchAt(0);
    ask("onStartShouldSetResponderCapture", start);
    let responding = Boolean(ask("onStartShouldSetResponder", start));
    if (responding) ask("onResponderGrant", start);
    let event = start;
    for (let step = 1; step <= STEPS; step += 1) {
      event = touchAt(step);
      if (responding) {
        ask("onResponderMove", event);
      } else if (!claimed && ask("onMoveShouldSetResponderCapture", event)) {
        responding = true;
        ask("onResponderGrant", event);
      }
    }
    if (responding) ask("onResponderRelease", event);
  });
}
