import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
  Platform,
  ActionSheetIOS,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../lib/AuthContext";
import { supabase } from "../lib/supabase";
import { colors, radius } from "../lib/theme";
import { syncCartNow } from "../lib/syncCart";
import {
  registerForPushNotifications,
  scheduleSundayReminder,
  cancelAllReminders,
  getReminderTime,
  setReminderTime,
  type ReminderTime,
} from "../lib/notifications";

// Preset reminder time options
const REMINDER_PRESETS: { label: string; hour: number; minute: number }[] = [
  { label: "Early morning (7:00 AM)", hour: 7, minute: 0 },
  { label: "Morning (9:00 AM)", hour: 9, minute: 0 },
  { label: "Noon (12:00 PM)", hour: 12, minute: 0 },
  { label: "Afternoon (3:00 PM)", hour: 15, minute: 0 },
  { label: "Evening (6:00 PM)", hour: 18, minute: 0 },
];

function formatTime(hour: number, minute: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  const displayMinute = minute.toString().padStart(2, "0");
  return `${displayHour}:${displayMinute} ${period}`;
}

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [reminderTime, setReminderTimeState] = useState<ReminderTime>({ hour: 9, minute: 0 });

  useEffect(() => {
    if (user) {
      supabase
        .from("push_tokens")
        .select("token")
        .eq("user_id", user.id)
        .single()
        .then(({ data }) => {
          if (data?.token) {
            setPushToken(data.token);
            setNotificationsEnabled(true);
          }
        });
    }
    // Load saved reminder time
    getReminderTime().then(setReminderTimeState);
  }, [user]);

  const toggleNotifications = async (value: boolean) => {
    if (value) {
      if (!user) return;
      const token = await registerForPushNotifications(user.id);
      if (token) {
        setPushToken(token);
        setNotificationsEnabled(true);
        await scheduleSundayReminder();
        const saved = await getReminderTime();
        Alert.alert(
          "Notifications enabled",
          `You'll get a reminder every Sunday at ${formatTime(saved.hour, saved.minute)}.`
        );
      } else {
        Alert.alert(
          "Permission required",
          "Please enable notifications in your device settings."
        );
      }
    } else {
      setNotificationsEnabled(false);
      await cancelAllReminders();
      if (user) {
        await supabase.from("push_tokens").delete().eq("user_id", user.id);
      }
      setPushToken(null);
    }
  };

  const pickReminderTime = () => {
    const options = [...REMINDER_PRESETS.map((p) => p.label), "Cancel"];
    const cancelIndex = options.length - 1;

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: cancelIndex, title: "Choose reminder time" },
        (index) => {
          if (index !== cancelIndex) {
            applyReminderPreset(index);
          }
        }
      );
    } else {
      // Android fallback: use Alert with buttons
      Alert.alert(
        "Choose reminder time",
        undefined,
        [
          ...REMINDER_PRESETS.map((preset, idx) => ({
            text: preset.label,
            onPress: () => applyReminderPreset(idx),
          })),
          { text: "Cancel", style: "cancel" as const },
        ]
      );
    }
  };

  const applyReminderPreset = async (index: number) => {
    const preset = REMINDER_PRESETS[index];
    const newTime: ReminderTime = { hour: preset.hour, minute: preset.minute };
    setReminderTimeState(newTime);
    await setReminderTime(newTime);
    // Reschedule if notifications are currently enabled
    if (notificationsEnabled) {
      await scheduleSundayReminder();
    }
  };

  const triggerSync = async () => {
    if (!user) return;
    try {
      const message = await syncCartNow(user.id);
      Alert.alert("Sync Complete", message);
    } catch (err: any) {
      Alert.alert("Sync Failed", err.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerSubtitle}>YOUR PREFERENCES</Text>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionLabel}>Account</Text>
        <View style={styles.card}>
          <View style={styles.cardIconBg}>
            <Ionicons name="mail-outline" size={18} color={colors.primary} />
          </View>
          <Text style={styles.cardText}>{user?.email}</Text>
        </View>

        <Text style={styles.sectionLabel}>Notifications</Text>
        <View style={styles.card}>
          <View style={[styles.cardIconBg, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="notifications-outline" size={18} color={colors.accent} />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardText}>Sunday reminder</Text>
            <Text style={styles.cardSubtext}>
              Every Sunday at {formatTime(reminderTime.hour, reminderTime.minute)}
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={toggleNotifications}
            trackColor={{ true: colors.primary, false: colors.borderLight }}
            thumbColor={Platform.OS === "android" ? "#fff" : undefined}
          />
        </View>

        <TouchableOpacity
          style={[styles.card, !notificationsEnabled && styles.cardDisabled]}
          onPress={pickReminderTime}
          activeOpacity={0.7}
          disabled={!notificationsEnabled}
        >
          <View style={[styles.cardIconBg, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="time-outline" size={18} color={colors.accent} />
          </View>
          <View style={styles.cardContent}>
            <Text style={[styles.cardText, !notificationsEnabled && { color: colors.textMuted }]}>
              Reminder time
            </Text>
            <Text style={styles.cardSubtext}>
              Every Sunday at {formatTime(reminderTime.hour, reminderTime.minute)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>Actions</Text>
        <TouchableOpacity style={styles.card} onPress={triggerSync} activeOpacity={0.7}>
          <View style={[styles.cardIconBg, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="sync-outline" size={18} color={colors.accent} />
          </View>
          <Text style={[styles.cardText, { color: colors.accent, fontWeight: "600" }]}>
            Sync cart now
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/import-history")}
          activeOpacity={0.7}
        >
          <View style={[styles.cardIconBg, { backgroundColor: colors.storeLight }]}>
            <Ionicons name="download-outline" size={18} color={colors.store} />
          </View>
          <View style={styles.cardContent}>
            <Text style={[styles.cardText, { color: colors.store, fontWeight: "600" }]}>
              Import History
            </Text>
            <Text style={styles.cardSubtext}>
              Review imported Walmart purchases
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <View style={{ marginTop: 16 }} />
        <TouchableOpacity
          style={[styles.card, styles.signOutCard]}
          onPress={signOut}
          activeOpacity={0.7}
        >
          <View style={[styles.cardIconBg, { backgroundColor: colors.criticalLight }]}>
            <Ionicons name="log-out-outline" size={18} color={colors.critical} />
          </View>
          <Text style={[styles.cardText, { color: colors.critical, fontWeight: "600" }]}>
            Sign Out
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F1F3F8" },
  header: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 20,
    backgroundColor: colors.primaryDark,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.textInverse,
    letterSpacing: -0.5,
  },
  content: { paddingHorizontal: 16, paddingTop: 24 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
    marginTop: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardContent: { flex: 1 },
  cardText: { fontSize: 16, color: colors.text, flex: 1 },
  cardSubtext: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  signOutCard: { marginTop: 0 },
  cardDisabled: { opacity: 0.5 },
});
