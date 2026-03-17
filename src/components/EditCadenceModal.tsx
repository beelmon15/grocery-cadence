import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Cadence } from "../types/database";
import { colors, radius } from "../lib/theme";

interface Props {
  visible: boolean;
  itemName: string;
  currentCadence: Cadence;
  currentCustomDays: number | null;
  onClose: () => void;
  onSave: (cadence: Cadence, customDays: number | null) => void;
}

const CADENCE_OPTIONS: { label: string; value: Cadence; icon: string; desc: string }[] = [
  { label: "Weekly", value: "weekly", icon: "calendar-outline", desc: "Every 7 days" },
  { label: "Bi-weekly", value: "biweekly", icon: "calendar-outline", desc: "Every 14 days" },
  { label: "Monthly", value: "monthly", icon: "calendar-outline", desc: "Every 30 days" },
  { label: "Custom", value: "custom", icon: "options-outline", desc: "Set your own interval" },
  { label: "Paused", value: "paused", icon: "pause-circle-outline", desc: "Won't appear in This Week" },
];

export default function EditCadenceModal({
  visible,
  itemName,
  currentCadence,
  currentCustomDays,
  onClose,
  onSave,
}: Props) {
  const [cadence, setCadence] = useState<Cadence>(currentCadence);
  const [customDays, setCustomDays] = useState(
    currentCustomDays ? String(currentCustomDays) : ""
  );

  useEffect(() => {
    setCadence(currentCadence);
    setCustomDays(currentCustomDays ? String(currentCustomDays) : "");
  }, [currentCadence, currentCustomDays, visible]);

  const handleSave = () => {
    if (cadence === "paused") {
      onSave("paused", null);
      onClose();
      return;
    }
    const days =
      cadence === "custom" && customDays ? parseInt(customDays, 10) : null;
    if (cadence === "custom" && (!days || days < 1)) return;
    onSave(cadence, days);
    onClose();
  };

  const hasChanged =
    cadence !== currentCadence ||
    (cadence === "custom" &&
      customDays !== (currentCustomDays ? String(currentCustomDays) : ""));

  const getOptionColor = (value: Cadence, isActive: boolean) => {
    if (!isActive) return colors.textMuted;
    if (value === "paused") return colors.warning;
    return colors.primary;
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.handleBar} />

          <Text style={styles.title}>Change Cadence</Text>
          <Text style={styles.itemName}>{itemName}</Text>

          <View style={styles.optionsList}>
            {CADENCE_OPTIONS.map((opt) => {
              const isActive = cadence === opt.value;
              const isPaused = opt.value === "paused";
              const activeColor = isPaused ? colors.warning : colors.primary;
              const activeBg = isPaused ? colors.warningLight : colors.primarySoft;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.optionCard,
                    isActive && [styles.optionCardActive, { backgroundColor: activeBg, borderColor: activeColor }],
                  ]}
                  onPress={() => setCadence(opt.value)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.optionRadio,
                      isActive && { borderColor: activeColor },
                    ]}
                  >
                    {isActive && (
                      <View style={[styles.optionRadioDot, { backgroundColor: activeColor }]} />
                    )}
                  </View>
                  <View style={styles.optionContent}>
                    <Text
                      style={[
                        styles.optionLabel,
                        isActive && { color: activeColor, fontWeight: "700" },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text style={styles.optionDesc}>{opt.desc}</Text>
                  </View>
                  <Ionicons
                    name={opt.icon as any}
                    size={18}
                    color={getOptionColor(opt.value, isActive)}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {cadence === "custom" && (
            <View style={styles.customRow}>
              <Text style={styles.customLabel}>Every</Text>
              <TextInput
                style={styles.customInput}
                value={customDays}
                onChangeText={setCustomDays}
                keyboardType="number-pad"
                placeholder="10"
                placeholderTextColor={colors.textMuted}
                autoFocus
              />
              <Text style={styles.customLabel}>days</Text>
            </View>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, !hasChanged && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!hasChanged}
            >
              <Ionicons name="checkmark" size={18} color={colors.textInverse} />
              <Text style={styles.saveText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modal: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -0.3,
  },
  itemName: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 20,
  },
  optionsList: { gap: 8 },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: "#F1F3F8",
  },
  optionCardActive: {
    borderWidth: 2,
    padding: 14,
  },
  optionRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  optionRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  optionContent: { flex: 1 },
  optionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  optionDesc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  customRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 16,
    paddingHorizontal: 8,
  },
  customLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  customInput: {
    backgroundColor: "#F1F3F8",
    borderRadius: radius.md,
    padding: 12,
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
    width: 80,
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  cancelBtn: {
    flex: 1,
    padding: 16,
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: "#F1F3F8",
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  saveBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    padding: 16,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textInverse,
  },
});
