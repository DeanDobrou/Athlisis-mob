import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const { AndroidHaptics, ImpactFeedbackStyle, NotificationFeedbackType } = Haptics;

const androidLevel = Platform.OS === "android" ? Platform.Version : 0;

/** `preset` if this is an Android new enough to have it, otherwise null. */
function since(level: number, preset: Haptics.AndroidHaptics) {
  return androidLevel >= level ? preset : null;
}

/**
 * Android plays its own preset, which feels crisp. iOS, and an Android too old
 * for the preset, play `fallback`; on Android that runs the vibration motor.
 */
function play(preset: Haptics.AndroidHaptics | null, fallback: () => Promise<void>) {
  void (preset ? Haptics.performAndroidHapticsAsync(preset) : fallback()).catch(() => {});
}

/**
 * The app's few haptics. Each one plays at the moment something visible
 * happens, and never as the only sign of it: many phones have haptics off.
 */
export const haptics = {
  /** A control moved to another choice, such as a segmented switch. */
  tick: () =>
    play(
      since(34, AndroidHaptics.Segment_Tick) ?? since(1, AndroidHaptics.Clock_Tick),
      Haptics.selectionAsync,
    ),
  /** Something the person came to do went through: a class booked, a check-in. */
  success: () =>
    play(since(30, AndroidHaptics.Confirm), () =>
      Haptics.notificationAsync(NotificationFeedbackType.Success),
    ),
  /** A request was refused or never arrived. */
  error: () =>
    play(since(30, AndroidHaptics.Reject), () =>
      Haptics.notificationAsync(NotificationFeedbackType.Error),
    ),
  /** A step that can't be taken back was confirmed. */
  destructive: () =>
    play(since(1, AndroidHaptics.Long_Press), () =>
      Haptics.impactAsync(ImpactFeedbackStyle.Medium),
    ),
};
