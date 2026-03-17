import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
} from "react-native";
import { Cadence, CATEGORIES, STORES } from "../types/database";
import { colors, radius } from "../lib/theme";

interface Props {
  visible: boolean;
  onClose: () => void;
  onAdd: (item: {
    name: string;
    category: string;
    cadence: Cadence;
    custom_days: number | null;
    quantity: number;
    preferred_store: string;
    notes: string;
    product_url: string;
  }) => void;
}

const CADENCE_OPTIONS: { label: string; value: Cadence }[] = [
  { label: "Weekly", value: "weekly" },
  { label: "Bi-weekly", value: "biweekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Custom", value: "custom" },
];

export default function AddItemModal({ visible, onClose, onAdd }: Props) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [cadence, setCadence] = useState<Cadence>("weekly");
  const [customDays, setCustomDays] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [store, setStore] = useState("");
  const [notes, setNotes] = useState("");
  const [productUrl, setProductUrl] = useState("");

  const isValid = name.trim() && !(cadence === "custom" && (!customDays || parseInt(customDays, 10) < 1));

  const handleAdd = () => {
    if (!isValid) return;
    onAdd({
      name: name.trim(),
      category: category.trim(),
      cadence,
      custom_days: cadence === "custom" && customDays && parseInt(customDays, 10) >= 1 ? parseInt(customDays, 10) : null,
      quantity,
      preferred_store: store,
      notes: notes.trim(),
      product_url: productUrl.trim(),
    });
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setName("");
    setCategory("");
    setCadence("weekly");
    setCustomDays("");
    setQuantity(1);
    setStore("");
    setNotes("");
    setProductUrl("");
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={styles.handleBar} />
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Add Grocery Item</Text>

            <TextInput
              style={styles.input}
              placeholder="Item name"
              value={name}
              onChangeText={setName}
              placeholderTextColor={colors.textMuted}
              autoFocus
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipRow}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, category === cat && styles.chipSelected]}
                  onPress={() => setCategory(category === cat ? "" : cat)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      category === cat && styles.chipTextSelected,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>How often?</Text>
            <View style={styles.cadenceRow}>
              {CADENCE_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.cadenceButton,
                    cadence === opt.value && styles.cadenceSelected,
                  ]}
                  onPress={() => setCadence(opt.value)}
                >
                  <Text
                    style={[
                      styles.cadenceText,
                      cadence === opt.value && styles.cadenceTextSelected,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {cadence === "custom" && (
              <View style={styles.customDaysRow}>
                <Text style={styles.customDaysLabel}>Every</Text>
                <TextInput
                  style={styles.customDaysInput}
                  value={customDays}
                  onChangeText={setCustomDays}
                  keyboardType="number-pad"
                  placeholder="10"
                  placeholderTextColor={colors.textMuted}
                />
                <Text style={styles.customDaysLabel}>days</Text>
              </View>
            )}

            <Text style={styles.label}>Quantity</Text>
            <View style={styles.quantityRow}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
              >
                <Text style={styles.quantityButtonText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.quantityValue}>{quantity}</Text>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(quantity + 1)}
              >
                <Text style={styles.quantityButtonText}>+</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Preferred Store</Text>
            <View style={styles.chipRow}>
              {STORES.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.chip, store === s && styles.chipStoreSelected]}
                  onPress={() => setStore(store === s ? "" : s)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      store === s && styles.chipTextSelected,
                    ]}
                  >
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              placeholder="e.g. organic, brand preference..."
              value={notes}
              onChangeText={setNotes}
              placeholderTextColor={colors.textMuted}
              multiline
            />

            <Text style={styles.label}>Product URL (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Paste Walmart/Amazon product link..."
              value={productUrl}
              onChangeText={setProductUrl}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  resetForm();
                  onClose();
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.addButton,
                  !isValid && styles.addButtonDisabled,
                ]}
                onPress={handleAdd}
                disabled={!isValid}
              >
                <Text style={styles.addButtonText}>Add Item</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
    maxHeight: "85%",
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
    marginBottom: 20,
    letterSpacing: -0.3,
  },
  input: {
    backgroundColor: "#F1F3F8",
    borderRadius: radius.md,
    padding: 14,
    fontSize: 16,
    marginBottom: 16,
    color: colors.text,
  },
  notesInput: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    backgroundColor: "#F1F3F8",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipSelected: { backgroundColor: colors.primary },
  chipStoreSelected: { backgroundColor: colors.store },
  chipText: { fontSize: 14, color: colors.textSecondary, fontWeight: "500" },
  chipTextSelected: { color: colors.textInverse, fontWeight: "600" },
  cadenceRow: { flexDirection: "row", gap: 8, marginBottom: 16, flexWrap: "wrap" },
  cadenceButton: {
    flex: 1,
    minWidth: 70,
    backgroundColor: "#F1F3F8",
    borderRadius: radius.md,
    padding: 14,
    alignItems: "center",
  },
  cadenceSelected: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cadenceText: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
  cadenceTextSelected: { color: colors.textInverse },
  customDaysRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  customDaysLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  customDaysInput: {
    backgroundColor: "#F1F3F8",
    borderRadius: radius.md,
    padding: 12,
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
    width: 80,
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 16,
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F1F3F8",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButtonText: { fontSize: 20, fontWeight: "600", color: colors.text },
  quantityValue: { fontSize: 20, fontWeight: "700", color: colors.text },
  actions: { flexDirection: "row", gap: 12, marginTop: 8 },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: "#F1F3F8",
  },
  cancelText: { fontSize: 16, fontWeight: "600", color: colors.textSecondary },
  addButton: {
    flex: 1,
    padding: 16,
    borderRadius: radius.full,
    alignItems: "center",
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  addButtonDisabled: { opacity: 0.4 },
  addButtonText: { fontSize: 16, fontWeight: "700", color: colors.textInverse },
});
