import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";
import { supabase } from "./supabase";

// ── Reminder-time persistence ──────────────────────────────────────────
const REMINDER_TIME_KEY = "stockd_reminder_time";

export interface ReminderTime {
  hour: number;   // 0-23
  minute: number; // 0-59
}

const DEFAULT_REMINDER: ReminderTime = { hour: 9, minute: 0 };

export async function getReminderTime(): Promise<ReminderTime> {
  try {
    const raw = await SecureStore.getItemAsync(REMINDER_TIME_KEY);
    if (raw) return JSON.parse(raw) as ReminderTime;
  } catch {
    // fall through to default
  }
  return DEFAULT_REMINDER;
}

export async function setReminderTime(time: ReminderTime): Promise<void> {
  await SecureStore.setItemAsync(REMINDER_TIME_KEY, JSON.stringify(time));
}

// Configure how notifications appear when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Define notification categories with action buttons
async function setupNotificationCategories() {
  await Notifications.setNotificationCategoryAsync("cart_review", [
    {
      identifier: "approve",
      buttonTitle: "Approve Cart",
      options: { opensAppToForeground: true },
    },
    {
      identifier: "edit",
      buttonTitle: "Edit Cart",
      options: { opensAppToForeground: true },
    },
  ]);
}

// Initialize categories on load
setupNotificationCategories();

export async function registerForPushNotifications(
  userId: string
): Promise<string | null> {
  if (!Device.isDevice) {
    console.log("Push notifications require a physical device");
    return null;
  }

  const { status: existingStatus } =
    await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Push notification permission not granted");
    return null;
  }

  const tokenData = await Notifications.getExpoPushTokenAsync();
  const token = tokenData.data;

  await supabase.from("push_tokens").upsert(
    { user_id: userId, token, platform: Platform.OS },
    { onConflict: "user_id" }
  );

  return token;
}

// Schedule a weekly reminder with approve/edit actions
export async function scheduleSundayReminder() {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const { hour, minute } = await getReminderTime();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Your Stockd cart is ready",
      body: "This week's grocery list has been assembled. Tap to review, approve, or edit before shopping.",
      sound: true,
      categoryIdentifier: "cart_review",
      data: { action: "review_cart" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 1, // Sunday
      hour,
      minute,
    },
  });
}

// Listen for notification responses (approve/edit button taps)
export function addNotificationResponseListener(
  callback: (action: string) => void
) {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const actionId = response.actionIdentifier;
    if (actionId === "approve") {
      callback("approve");
    } else if (actionId === "edit") {
      callback("edit");
    } else {
      // Default tap — open app to cart
      callback("open");
    }
  });
}

export async function cancelAllReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
