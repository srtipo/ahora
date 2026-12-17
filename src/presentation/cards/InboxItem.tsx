/* eslint-disable react-hooks/immutability --
   Reanimated shared values are mutable by design: the React Compiler rules do
   not know about them. */
import type { ComponentType } from "react";
import { useCallback, useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { IconProps } from "@/presentation/icons";
import { NO_INPUT_FOCUS } from "@/presentation/pressable";
import { fontFamily, lineHeight, useTheme } from "@/theme";

/**
 * Inbox row state.
 *
 * "marked" is the priority one: it is the only row that is tinted, with a
 * terracotta border. It carries no dot: the colour says which one it is.
 * There is no "done" here: a task that is completed leaves the inbox.
 */
export type InboxItemState = "normal" | "marked";

export type InboxItemProps = {
  /** Task text. */
  text: string;
  /** State. Default "normal". */
  state?: InboxItemState;
  /**
   * The sign of the swipe.
   *
   * It appears in the hole the row leaves, where the text was. It arrives
   * with the size and the color of the design.
   */
  icon?: ComponentType<IconProps>;
  /**
   * Action when the row is swiped to the left.
   *
   * The row does not decide what happens: it drags, it shows the icon and it
   * tells. Without this prop there is no swipe.
   */
  onSwipeOut?: () => void;
  /** Action on press. */
  onPress?: () => void;
  /**
   * Action on long press.
   *
   * The row does not decide what happens: it tells, and the screen does the
   * rest. Without this prop there is no long press.
   */
  onLongPress?: () => void;
  /** Screen reader label. Default: the `text`. */
  accessibilityLabel?: string;
  /** Identifier for tests. */
  testID?: string;
  /** Layout tweaks: margins. */
  style?: StyleProp<ViewStyle>;
};

const MIN_HEIGHT = 48;
const RADIUS = 10;
const PADDING = 16;
const FONT_SIZE = 14;

/** How far the finger has to travel to count as "out of the inbox". */
const SWIPE_THRESHOLD = 100;

/**
 * The pan only activates after this horizontal movement, so the finger may
 * already have travelled that much when the row starts moving.
 *
 * Only the movement to the left wakes the pan up: the row only leaves the
 * inbox that way, and the movement to the right belongs to the screen, which
 * is the slice back to Ahora.
 */
const ACTIVE_OFFSET = 12;

/** The icon of the hole. */
const ICON_SIZE = 24;

/** How far the row goes past the edge when it leaves. */
const SWIPE_EXIT = 40;

const SWIPE_DURATION = 180;

const styles = StyleSheet.create({
  slot: {
    overflow: "visible",
  },
  icon: {
    position: "absolute",
    right: PADDING,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  base: {
    flexDirection: "row",
    alignItems: "center",
  },
  text: {
    flex: 1,
    fontFamily,
    includeFontPadding: false,
  },
});

/**
 * The row of the inbox.
 *
 * It is a shorter card than the one of Ahora: 48 high, smaller radius,
 * smaller text and a tighter padding. It has no width of its own either: it
 * stretches to the width of the list.
 *
 * It can be dragged to the left: that is "mandar a Ahora". While it drags,
 * the icon appears in the hole it leaves. It can also be held down: that is
 * the mark.
 */
export function InboxItem({
  text,
  state = "normal",
  icon: Icon,
  onSwipeOut,
  onPress,
  onLongPress,
  accessibilityLabel,
  testID,
  style,
}: InboxItemProps) {
  const { palette } = useTheme();
  const marked = state === "marked";

  const translateX = useSharedValue(0);
  const width = useSharedValue(0);
  const touchX = useSharedValue(0);

  const notifySwipedOut = useCallback(() => {
    onSwipeOut?.();
  }, [onSwipeOut]);

  const swipe = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!!onSwipeOut)
        .activeOffsetX(-ACTIVE_OFFSET)
        .failOffsetY([-16, 16])
        .onTouchesDown((event) => {
          const touch = event.allTouches[0];
          if (touch) touchX.value = touch.absoluteX;
        })
        .onUpdate((event) => {
          translateX.value = Math.min(0, event.absoluteX - touchX.value);
        })
        .onEnd(() => {
          if (translateX.value <= -SWIPE_THRESHOLD) {
            translateX.value = withTiming(
              -(width.value + SWIPE_EXIT),
              { duration: SWIPE_DURATION },
              (finished) => {
                if (finished) scheduleOnRN(notifySwipedOut);
              },
            );
          } else {
            translateX.value = withSpring(0);
          }
        }),
    [notifySwipedOut, onSwipeOut, touchX, translateX, width],
  );

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const background = marked ? palette.accentSoft : palette.surfaceMuted;
  const borderColor = marked ? palette.accent : "transparent";

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View
        style={styles.slot}
        onLayout={(event) => {
          width.value = event.nativeEvent.layout.width;
        }}
      >
        {Icon ? (
          <Animated.View style={[styles.icon, iconStyle]}>
            <Icon size={ICON_SIZE} color={palette.textSoft} />
          </Animated.View>
        ) : null}

        <Animated.View style={rowStyle}>
          <Pressable
            {...NO_INPUT_FOCUS}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? text}
            accessibilityState={{ selected: marked }}
            disabled={!onPress && !onLongPress}
            onPress={onPress}
            onLongPress={onLongPress}
            testID={testID}
            style={[
              styles.base,
              {
                minHeight: MIN_HEIGHT,
                borderRadius: RADIUS,
                paddingLeft: PADDING,
                paddingRight: PADDING,
                // The border is always one pixel so the text does not move when the
                // row is marked. When there is no visible border it is transparent.
                borderWidth: 1,
                borderColor,
                backgroundColor: background,
              },
              style,
            ]}
          >
            <Text
              style={[
                styles.text,
                {
                  fontSize: FONT_SIZE,
                  lineHeight: lineHeight(FONT_SIZE),
                  color: palette.text,
                },
              ]}
            >
              {text}
            </Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
