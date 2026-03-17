import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/AuthContext";
import { syncCartNow } from "../lib/syncCart";
import { Cadence, GroceryItem, CATEGORY_ICONS } from "../types/database";
import AddItemModal from "../components/AddItemModal";
import EditCadenceModal from "../components/EditCadenceModal";
import { cacheGet, cacheSet, CACHE_KEYS } from "../lib/cache";
import { colors, radius } from "../lib/theme";

const CADENCE_LABELS: Record<Cadence, string> = {
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  monthly: "Monthly",
  custom: "Custom",
  paused: "Paused",
};

const CADENCE_COLORS: Record<Cadence, string> = {
  weekly: colors.primary,
  biweekly: colors.accent,
  monthly: "#8B5CF6",
  paused: colors.warning,
  custom: colors.store,
};

export default function MyItemsScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editItem, setEditItem] = useState<GroceryItem | null>(null);
  const [search, setSearch] = useState("");

  const fetchItems = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Load cached data first for instant display
    const cached = await cacheGet<GroceryItem[]>(CACHE_KEYS.GROCERY_ITEMS);
    if (cached) setItems(cached);

    // Fetch fresh data from Supabase
    const { data, error } = await supabase
      .from("grocery_items")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.log("fetchItems error:", error.message);
      setIsOffline(true);
    } else {
      setIsOffline(false);
      setItems(data ?? []);
      await cacheSet(CACHE_KEYS.GROCERY_ITEMS, data ?? []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const addItem = async (item: {
    name: string;
    category: string;
    cadence: Cadence;
    custom_days: number | null;
    quantity: number;
    preferred_store: string;
    notes: string;
    product_url: string;
  }) => {
    if (!user) return;
    const { error } = await supabase.from("grocery_items").insert({
      user_id: user.id,
      name: item.name,
      category: item.category || null,
      cadence: item.cadence,
      custom_days: item.custom_days,
      quantity: item.quantity,
      preferred_store: item.preferred_store || null,
      notes: item.notes || null,
      product_url: item.product_url || null,
    });
    if (error) {
      Alert.alert("Error", error.message);
    } else {
      fetchItems();
    }
  };

  const updateCadence = async (
    itemId: string,
    cadence: Cadence,
    customDays: number | null
  ) => {
    let nextStr: string | null = null;

    if (cadence !== "paused") {
      // Recalculate next_purchase_date from last purchase (or now if never purchased)
      const item = items.find((i) => i.id === itemId);
      const baseDate = item?.last_purchased_at
        ? new Date(item.last_purchased_at)
        : new Date();
      const intervalDays =
        cadence === "weekly"
          ? 7
          : cadence === "biweekly"
            ? 14
            : cadence === "monthly"
              ? 30
              : customDays && customDays > 0
                ? customDays
                : 7;
      const nextDate = new Date(baseDate);
      nextDate.setDate(nextDate.getDate() + intervalDays);
      nextStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-${String(nextDate.getDate()).padStart(2, "0")}`;
    }

    const { error } = await supabase
      .from("grocery_items")
      .update({
        cadence,
        custom_days: customDays,
        next_purchase_date: nextStr,
      })
      .eq("id", itemId);
    if (error) {
      Alert.alert("Error", error.message);
    } else {
      fetchItems();
      // Auto-sync the This Week cart so changes are reflected immediately
      if (user) {
        syncCartNow(user.id).catch(() => {});
      }
    }
  };

  const deleteItem = (item: GroceryItem) => {
    Alert.alert("Delete Item", `Remove "${item.name}" from your list?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await supabase.from("grocery_items").delete().eq("id", item.id);
          fetchItems();
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: GroceryItem }) => {
    const iconName = (item.category && CATEGORY_ICONS[item.category]) || "ellipsis-horizontal";
    const isPaused = item.cadence === "paused";
    return (
      <View style={[styles.itemCard, isPaused && styles.itemCardPaused]}>
        <TouchableOpacity
          style={styles.itemMain}
          onLongPress={() => deleteItem(item)}
          activeOpacity={0.7}
        >
          <View style={styles.iconContainer}>
            <Ionicons name={iconName as any} size={18} color={isPaused ? colors.textMuted : colors.primary} />
          </View>
          <View style={styles.itemContent}>
            <View style={styles.itemRow}>
              <Text style={[styles.itemName, isPaused && styles.itemNamePaused]}>{item.name}</Text>
              {item.quantity > 1 && (
                <View style={styles.quantityBadge}>
                  <Text style={styles.quantityText}>x{item.quantity}</Text>
                </View>
              )}
            </View>
            <View style={styles.itemMeta}>
              {item.category && (
                <Text style={styles.itemCategory}>{item.category}</Text>
              )}
              {item.preferred_store && (
                <View style={styles.storeRow}>
                  <Ionicons name="storefront-outline" size={11} color={colors.store} />
                  <Text style={styles.itemStore}>{item.preferred_store}</Text>
                </View>
              )}
            </View>
            {item.notes && (
              <Text style={styles.itemNotes} numberOfLines={1}>
                {item.notes}
              </Text>
            )}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.cadenceBadge,
            { backgroundColor: CADENCE_COLORS[item.cadence] + "18" },
          ]}
          onPress={() => setEditItem(item)}
          activeOpacity={0.6}
        >
          <Text
            style={[
              styles.cadenceLabel,
              { color: CADENCE_COLORS[item.cadence] },
            ]}
          >
            {item.cadence === "custom" && item.custom_days
              ? `Every ${item.custom_days}d`
              : CADENCE_LABELS[item.cadence]}
          </Text>
          <Ionicons
            name={isPaused ? "pause" : "chevron-down"}
            size={12}
            color={CADENCE_COLORS[item.cadence]}
          />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerSubtitle}>MANAGE YOUR</Text>
        <Text style={styles.headerTitle}>All Items</Text>
        <View style={styles.headerCountBadge}>
          <Text style={styles.headerCount}>{items.length} items</Text>
        </View>
      </View>

      {isOffline && (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline-outline" size={14} color={colors.warning} />
          <Text style={styles.offlineText}>Offline -- showing cached data</Text>
        </View>
      )}

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search items..."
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

      {loading && items.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading your items...</Text>
        </View>
      ) : (
        <FlatList
          data={items.filter((i) =>
            search
              ? i.name.toLowerCase().includes(search.toLowerCase()) ||
                i.category?.toLowerCase().includes(search.toLowerCase()) ||
                i.preferred_store?.toLowerCase().includes(search.toLowerCase())
              : true
          )}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={fetchItems} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="basket-outline" size={48} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Add your first grocery item to get started</Text>
              <Text style={styles.emptySubtext}>
                Tap the + button above to add items and set their purchase cadence.{"\n"}
                Stockd will automatically remind you when it's time to restock.
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => setModalVisible(true)}
              >
                <Ionicons name="add" size={20} color={colors.textInverse} />
                <Text style={styles.emptyButtonText}>Add your first item</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color={colors.textInverse} />
      </TouchableOpacity>

      <AddItemModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onAdd={addItem}
      />

      <EditCadenceModal
        visible={!!editItem}
        itemName={editItem?.name ?? ""}
        currentCadence={editItem?.cadence ?? "weekly"}
        currentCustomDays={editItem?.custom_days ?? null}
        onClose={() => setEditItem(null)}
        onSave={(cadence, customDays) => {
          if (editItem) updateCadence(editItem.id, cadence, customDays);
        }}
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
  headerCountBadge: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
    marginTop: 10,
  },
  headerCount: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "600",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.warningLight,
    borderRadius: radius.sm,
  },
  offlineText: {
    fontSize: 12,
    color: colors.warning,
    fontWeight: "600",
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
  list: { padding: 16, paddingBottom: 100 },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  itemCardPaused: { opacity: 0.55 },
  itemMain: { flex: 1, flexDirection: "row", alignItems: "center" },
  itemNamePaused: { color: colors.textMuted },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemContent: { flex: 1 },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  itemName: { fontSize: 16, fontWeight: "600", color: colors.text },
  quantityBadge: {
    backgroundColor: colors.actionLight,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  quantityText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.action,
  },
  itemMeta: { flexDirection: "row", gap: 8, marginTop: 3, alignItems: "center" },
  itemCategory: { fontSize: 12, color: colors.textMuted },
  storeRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  itemStore: { fontSize: 12, color: colors.store, fontWeight: "500" },
  itemNotes: { fontSize: 12, color: colors.textMuted, marginTop: 2, fontStyle: "italic" },
  cadenceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginLeft: 8,
  },
  cadenceLabel: { fontSize: 11, fontWeight: "700" },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 36,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.action,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.action,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 120,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 12,
    fontWeight: "500",
  },
  empty: { alignItems: "center", paddingTop: 80, paddingHorizontal: 32 },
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
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.action,
    borderRadius: radius.full,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginTop: 24,
    shadowColor: colors.action,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  emptyButtonText: { fontSize: 16, fontWeight: "700", color: colors.textInverse },
});
