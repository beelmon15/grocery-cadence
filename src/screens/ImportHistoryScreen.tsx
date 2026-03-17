import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  SectionList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/AuthContext";
import { ImportHistoryItem, ImportStatus } from "../types/database";
import { colors, radius } from "../lib/theme";

const STATUS_CONFIG: Record<
  ImportStatus,
  { label: string; color: string; bg: string; icon: string }
> = {
  pending: {
    label: "Pending",
    color: colors.warning,
    bg: colors.warningLight,
    icon: "time-outline",
  },
  imported: {
    label: "Imported",
    color: colors.success,
    bg: colors.successLight,
    icon: "checkmark-circle-outline",
  },
  merged: {
    label: "Merged",
    color: colors.primary,
    bg: colors.primarySoft,
    icon: "git-merge-outline",
  },
  skipped: {
    label: "Skipped",
    color: colors.textMuted,
    bg: colors.borderLight,
    icon: "close-circle-outline",
  },
};

function guessCategory(name: string): string {
  const lower = name.toLowerCase();
  if (
    /milk|cheese|yogurt|butter|cream|egg/i.test(lower)
  )
    return "Dairy";
  if (
    /chicken|beef|pork|turkey|sausage|bacon|steak|ground|meat/i.test(lower)
  )
    return "Meat";
  if (
    /apple|banana|lettuce|tomato|onion|potato|avocado|berry|fruit|vegetable|salad|carrot|broccoli|spinach|grape/i.test(
      lower
    )
  )
    return "Produce";
  if (
    /frozen|ice cream|pizza.*frozen/i.test(lower)
  )
    return "Frozen";
  if (
    /chip|cookie|cracker|candy|chocolate|snack|pretzel|popcorn/i.test(lower)
  )
    return "Snacks";
  if (
    /water|juice|soda|coffee|tea|drink|beverage|gatorade|cola/i.test(lower)
  )
    return "Beverages";
  if (
    /bread|bagel|muffin|roll|bun|cake|donut|pastry/i.test(lower)
  )
    return "Bakery";
  if (
    /paper|towel|soap|detergent|clean|trash|bag|tissue|bleach|sponge/i.test(
      lower
    )
  )
    return "Household";
  if (
    /ham|turkey|salami|deli/i.test(lower)
  )
    return "Deli";
  return "Pantry";
}

function guessCadence(name: string): string {
  const lower = name.toLowerCase();
  if (
    /milk|bread|egg|banana|lettuce|berry|salad/i.test(lower)
  )
    return "Weekly";
  if (
    /paper towel|trash bag|detergent|soap|shampoo|toothpaste/i.test(lower)
  )
    return "Monthly";
  return "Bi-weekly";
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function groupByDate(
  items: ImportHistoryItem[]
): { title: string; data: ImportHistoryItem[] }[] {
  const groups: Record<string, ImportHistoryItem[]> = {};
  for (const item of items) {
    const key = item.purchase_date;
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  }
  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, data]) => ({
      title: formatDate(date),
      data,
    }));
}

export default function ImportHistoryScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<ImportHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchItems = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("import_history")
      .select("*")
      .eq("user_id", user.id)
      .order("purchase_date", { ascending: false })
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const updateStatus = async (item: ImportHistoryItem, newStatus: ImportStatus) => {
    const { error } = await supabase
      .from("import_history")
      .update({ status: newStatus })
      .eq("id", item.id);
    if (error) {
      Alert.alert("Error", error.message);
    } else {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: newStatus } : i))
      );
    }
  };

  const handleTapItem = (item: ImportHistoryItem) => {
    const actions: {
      text: string;
      style?: "cancel" | "destructive";
      onPress?: () => void;
    }[] = [];

    if (item.status !== "imported") {
      actions.push({
        text: "Approve (Import)",
        onPress: () => updateStatus(item, "imported"),
      });
    }
    if (item.status !== "skipped") {
      actions.push({
        text: "Skip",
        style: "destructive",
        onPress: () => updateStatus(item, "skipped"),
      });
    }
    if (item.status !== "pending") {
      actions.push({
        text: "Reset to Pending",
        onPress: () => updateStatus(item, "pending"),
      });
    }
    actions.push({ text: "Cancel", style: "cancel" });

    Alert.alert(
      item.item_name,
      `Status: ${STATUS_CONFIG[item.status].label}\nCategory: ${guessCategory(item.item_name)}\nCadence: ${guessCadence(item.item_name)}`,
      actions
    );
  };

  const filtered = items.filter((i) =>
    search
      ? i.item_name.toLowerCase().includes(search.toLowerCase()) ||
        i.source.toLowerCase().includes(search.toLowerCase()) ||
        guessCategory(i.item_name).toLowerCase().includes(search.toLowerCase())
      : true
  );

  const sections = groupByDate(filtered);

  const totalCount = items.length;
  const pendingCount = items.filter((i) => i.status === "pending").length;
  const approvedCount = items.filter(
    (i) => i.status === "imported" || i.status === "merged"
  ).length;

  const renderItem = ({ item }: { item: ImportHistoryItem }) => {
    const statusCfg = STATUS_CONFIG[item.status];
    const category = guessCategory(item.item_name);
    const cadence = guessCadence(item.item_name);
    const isSkipped = item.status === "skipped";

    return (
      <TouchableOpacity
        style={[styles.itemCard, isSkipped && styles.itemCardSkipped]}
        onPress={() => handleTapItem(item)}
        activeOpacity={0.7}
      >
        <View style={styles.itemMain}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: statusCfg.bg },
            ]}
          >
            <Ionicons
              name={statusCfg.icon as any}
              size={18}
              color={statusCfg.color}
            />
          </View>
          <View style={styles.itemContent}>
            <Text
              style={[styles.itemName, isSkipped && styles.itemNameSkipped]}
              numberOfLines={1}
            >
              {item.item_name}
            </Text>
            <View style={styles.itemMeta}>
              <Text style={styles.itemCategory}>{category}</Text>
              <View style={styles.dot} />
              <Text style={styles.itemCadence}>{cadence}</Text>
              {item.item_quantity > 1 && (
                <>
                  <View style={styles.dot} />
                  <Text style={styles.itemQuantity}>
                    x{item.item_quantity}
                  </Text>
                </>
              )}
            </View>
            {item.item_price != null && (
              <Text style={styles.itemPrice}>
                ${Number(item.item_price).toFixed(2)}
              </Text>
            )}
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusCfg.bg },
            ]}
          >
            <Text style={[styles.statusLabel, { color: statusCfg.color }]}>
              {statusCfg.label}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSectionHeader = ({
    section,
  }: {
    section: { title: string; data: ImportHistoryItem[] };
  }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionDate}>{section.title}</Text>
      <Text style={styles.sectionCount}>
        {section.data.length} item{section.data.length !== 1 ? "s" : ""}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color={colors.textInverse} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerSubtitle}>WALMART PURCHASES</Text>
            <Text style={styles.headerTitle}>Import History</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalCount}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.warningLight }]}>
              {pendingCount}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.successLight }]}>
              {approvedCount}
            </Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search imports..."
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchItems} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconBg}>
              <Ionicons
                name="cloud-download-outline"
                size={48}
                color={colors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>No imports yet</Text>
            <Text style={styles.emptySubtext}>
              Use the Stockd Chrome extension to import{"\n"}
              your Walmart purchase history.
            </Text>
          </View>
        }
      />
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
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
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
  statsRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 14,
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.textInverse,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "rgba(255,255,255,0.5)",
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    padding: 0,
  },
  list: { padding: 16, paddingBottom: 40 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    marginTop: 8,
    marginHorizontal: 4,
  },
  sectionDate: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textMuted,
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  itemCardSkipped: { opacity: 0.5 },
  itemMain: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemContent: { flex: 1 },
  itemName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  itemNameSkipped: { color: colors.textMuted },
  itemMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  itemCategory: {
    fontSize: 12,
    color: colors.textMuted,
  },
  itemCadence: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: "500",
  },
  itemQuantity: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: "600",
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.textMuted,
  },
  itemPrice: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
    marginTop: 2,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginLeft: 8,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIconBg: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 8,
    textAlign: "center",
    lineHeight: 20,
  },
});
