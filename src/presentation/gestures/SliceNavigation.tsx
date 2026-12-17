/* eslint-disable react-hooks/immutability --
   Reanimated shared values are mutable by design: the React Compiler rules do
   not know about them. */
import { useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/**
 * How far the finger has to travel for the slice to start.
 *
 * The gesture only wakes up when the finger is already going in the direction
 * that leads somewhere: it never takes a swipe that does not go anywhere.
 */
const ACTIVE_OFFSET = 18;

/**
 * How far the finger can drift vertically before the gesture gives up.
 *
 * The vertical movement is the scroll, so it has to win. But the window has
 * to be wide enough for a finger that travels across the screen: a narrow one
 * kills the slice on every swipe that is not perfectly straight.
 */
const FAIL_OFFSET_Y = 24;

/** How far the finger has to travel for the slice to count, in dp. */
const SLICE_DISTANCE = 40;

/**
 * How fast the finger has to move for the slice to count, in dp per second.
 *
 * A short but fast flick counts too: the distance alone would leave it out,
 * and a flick is the most natural way of cutting between two screens.
 */
const SLICE_VELOCITY = 250;

/**
 * How long the screen has to settle before it can be sliced again.
 *
 * The transition of the stack lasts `config_mediumAnimTime` (400 ms), and
 * navigating while the stack is still moving leaves the screen in black: the
 * slice waits for the screen to come to a stop.
 */
const SETTLE = 550;

/**
 * The moment of the last slice.
 *
 * It is shared by every slice of the app: the screen that is moving cannot
 * be sliced again, and the one that is coming in is not settled either.
 */
let lastSliceAt = 0;

/**
 * Takes the slice, if the app has settled since the last one.
 *
 * It runs on the JS thread, where the module is a single one: the screen
 * that is coming in shares the moment with the screen that is leaving.
 */
function takeTheSlice(): boolean {
  const now = Date.now();
  if (now - lastSliceAt < SETTLE) return false;
  lastSliceAt = now;
  return true;
}

export type SliceNavigationProps = {
  /** What happens when the finger slices to the left: the screen that comes next. */
  onSliceForward?: () => void;
  /** What happens when the finger slices to the right: the screen that comes back. */
  onSliceBack?: () => void;
  /** The content of the screen. */
  children: ReactNode;
};

/**
 * The slice between two screens.
 *
 * The finger going to the left goes forward (to the screen that comes next)
 * and the finger going to the right goes back. The component does not decide
 * what happens: it tells, and the screen does the rest.
 *
 * The gesture does not move the screen: it decides, and the stack of the
 * navigator does the transition. That is why the two directions are not
 * symmetric in the app: the right swipe of Ahora belongs to the card, which
 * is "sacar de hoy".
 *
 * The direction is taken when the gesture wakes up, not when the finger
 * lifts: a swipe that goes left and comes back does not count as going back.
 *
 * The navigation is not latched: the screen that comes in covers the one that
 * is leaving, so a second slice cannot arrive at the same screen.
 */
export function SliceNavigation({
  onSliceForward,
  onSliceBack,
  children,
}: SliceNavigationProps) {
  const touchX = useSharedValue(0);
  const direction = useSharedValue(0);

  const goForward = useCallback(() => {
    if (!takeTheSlice()) return;
    onSliceForward?.();
  }, [onSliceForward]);

  const goBack = useCallback(() => {
    if (!takeTheSlice()) return;
    onSliceBack?.();
  }, [onSliceBack]);

  const slice = useMemo(() => {
    const gesture = Gesture.Pan()
      .enabled(!!onSliceForward || !!onSliceBack)
      // The vertical movement is the scroll: it wins the gesture.
      .failOffsetY([-FAIL_OFFSET_Y, FAIL_OFFSET_Y])
      .onTouchesDown((event) => {
        const touch = event.allTouches[0];
        if (touch) touchX.value = touch.absoluteX;
      })
      .onStart((event) => {
        direction.value = event.absoluteX < touchX.value ? -1 : 1;
      })
      .onEnd((event) => {
        const way = direction.value;
        if (way === 0) return;

        // The distance is measured from the first touch, not from the moment
        // the gesture woke up: the native translation restarts there.
        const distance = way * (event.absoluteX - touchX.value);
        const velocity = way * event.velocityX;
        if (distance < SLICE_DISTANCE && velocity < SLICE_VELOCITY) return;

        if (way < 0) scheduleOnRN(goForward);
        else scheduleOnRN(goBack);
      });

    if (onSliceForward && onSliceBack) {
      gesture.activeOffsetX([-ACTIVE_OFFSET, ACTIVE_OFFSET]);
    } else if (onSliceForward) {
      gesture.activeOffsetX(-ACTIVE_OFFSET);
    } else if (onSliceBack) {
      gesture.activeOffsetX(ACTIVE_OFFSET);
    }

    return gesture;
  }, [direction, goBack, goForward, onSliceBack, onSliceForward, touchX]);

  return <GestureDetector gesture={slice}>{children}</GestureDetector>;
}
