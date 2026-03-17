import React, { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/AuthContext";
import { CartItem, CATEGORY_ICONS } from "../types/database";
import { openStoreSearch } from "../lib/storeLinks";
import { syncCartNow } from "../lib/syncCart";
import { cacheGet, cacheSet, CACHE_KEYS } from "../lib/cache";
import { colors, radius } from "../lib/theme";

function getWeekStart(): string {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7));
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const d = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface Section {
  title: string;
  icon: string;
  data: CartItem[];
}

export default function CartScreen() {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [initialSyncing, setInitialSyncing] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [search, setSearch] = useState("");
  const weekStart = getWeekStart();

  const hasSyncedThisSession = useRef(false);

  const parseCartData = (data: any[]) =>
    data.map((item: any) => ({ ...item, grocery_item: item.grocery_item }));

  const fetchCart = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Load cached data first for instant display
    const cached = await cacheGet<CartItem[]>(CACHE_KEYS.CART_ITEMS);
    if (cached) setCartItems(cached);

    // Fetch fresh data from Supabase
    const { data, error } = await supabase
      .from("cart_items")
      .select("*, grocery_item:grocery_items(*)")
      .eq("user_id", user.id)
      .eq("week_start", weekStart)
      .not("status", "in", '("purchased","skipped","snoozed")')
      .order("status", { ascending: true });

    if (error) {
      console.log("fetchCart error:", error.message);
      setIsOffline(true);
    } else {
      setIsOffline(false);
      const parsed = parseCartData(data ?? []);
      setCartItems(parsed);
      await cacheSet(CACHE_KEYS.CART_ITEMS, parsed);
    }
    setLoading(false);
  }, [user, weekStart]);

  // Auto-sync when the tab comes into focus
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      // Full sync on first visit, just fetch on subsequent visits
      if (!hasSyncedThisSession.current) {
        hasSyncedThisSession.current = true;
        setInitialSyncing(true);
        syncCartNow(user.id)
          .then(() => fetchCart())
          .catch(() => fetchCart())
          .finally(() => setInitialSyncing(false));
      } else {
        fetchCart();
      }
    }, [user, fetchCart])
  );

  const syncNow = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const message = await syncCartNow(user.id);
      Alert.alert("Synced", message);
      fetchCart();
    } catch (err: any) {
      Alert.alert("Sync Failed", err.message);
    }
    setSyncing(false);
  };

  const toggleSelected = (item: CartItem) => {
    const isCurrentlySelected = item.status === "selected";
    const newStatus: CartItem["status"] = isCurrentlySelected ? "pending" : "selected";

    // Optimistic update: toggle status instantly
    setCartItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, status: newStatus } : i
      )
    );

    supabase
      .from("cart_items")
      .update({ status: newStatus })
      .eq("id", item.id)
      .then(({ error }) => {
        if (error) fetchCart(); // revert on failure
      });
  };

  const skipItem = (item: CartItem) => {
    Alert.alert("Skip or Snooze", `What would you like to do with "${item.grocery_item?.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Skip this week",
        onPress: async () => {
          await supabase
            .from("cart_items")
            .update({ status: "skipped" })
            .eq("id", item.id);
          fetchCart();
        },
      },
      {
        text: "I still have this",
        onPress: async () => {
          const snoozeDate = new Date();
          snoozeDate.setDate(snoozeDate.getDate() + 7);
          await supabase
            .from("cart_items")
            .update({
              status: "snoozed",
              snoozed_until: snoozeDate.toISOString().split("T")[0],
            })
            .eq("id", item.id);
          fetchCart();
        },
      },
    ]);
  };

  const openItemInStore = (item: CartItem) => {
    const store = item.grocery_item?.preferred_store || "Walmart";
    openStoreSearch(store, item.grocery_item?.name ?? "", item.grocery_item?.product_url);
  };

  const copyListToClipboard = async () => {
    const selectedItems = cartItems.filter((i) => i.status === "selected");
    if (selectedItems.length === 0) {
      Alert.alert("Nothing to copy", "Select items first, then copy.");
      return;
    }

    const grouped: Record<string, CartItem[]> = {};
    for (const item of selectedItems) {
      const cat = item.grocery_item?.category || "Other";
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(item);
    }

    let text = "Stockd - Shopping List\n";
    text += `Week of ${new Date(weekStart + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}\n\n`;
    for (const [category, items] of Object.entries(grouped)) {
      text += `${category}\n`;
      for (const item of items) {
        const qty =
          item.grocery_item?.quantity && item.grocery_item.quantity > 1
            ? ` (x${item.grocery_item.quantity})`
            : "";
        text += `  - ${item.grocery_item?.name}${qty}\n`;
      }
      text += "\n";
    }

    await Clipboard.setStringAsync(text.trim());
    Alert.alert("Copied!", "Shopping list copied to clipboard.");
  };

  const approveCart = () => {
    const selectedItems = cartItems.filter((i) => i.status === "selected");
    if (selectedItems.length === 0) {
      Alert.alert("No items selected", "Tap items to select them for your cart, then approve.");
      return;
    }
    Alert.alert(
      "Cart Approved",
      `${selectedItems.length} items are ready in your Add to Cart tab. Tap each item there to go directly to the store page.`
    );
  };

  const searchLower = search.toLowerCase();
  const filteredItems = search
    ? cartItems.filter((i) =>
        i.grocery_item?.name?.toLowerCase().includes(searchLower) ||
        i.grocery_item?.category?.toLowerCase().includes(searchLower) ||
        i.grocery_item?.preferred_store?.toLowerCase().includes(searchLower)
      )
    : cartItems;
  const unselectedItems = filteredItems.filter((i) => i.status !== "selected");
  const selectedItems = filteredItems.filter((i) => i.status === "selected");
  const selectedCount = selectedItems.length;
  const progress =
    cartItems.length > 0 ? selectedCount / cartItems.length : 0;

  const groupedMap: Record<string, CartItem[]> = {};
  for (const item of unselectedItems) {
    const cat = item.grocery_item?.category || "Other";
    if (!groupedMap[cat]) groupedMap[cat] = [];
    groupedMap[cat].push(item);
  }

  const sections: Section[] = Object.entries(groupedMap).map(
    ([title, data]) => ({
      title,
      icon: CATEGORY_ICONS[title] || "ellipsis-horizontal",
      data,
    })
  );

  if (selectedItems.length > 0) {
    sections.push({
      title: `Selected Items (${selectedItems.length})`,
      icon: "checkmark-circle",
      data: selectedItems,
    });
  }

  const renderItem = ({ item }: { item: CartItem }) => {
    const isSelected = item.status === "selected";
    return (
      <View style={[styles.itemCard, isSelected && styles.itemSelected]}>
        <TouchableOpacity
          style={styles.itemMain}
          onPress={() => toggleSelected(item)}
          activeOpacity={0.7}
        >
          <View style={styles.checkbox}>
            {isSelected ? (
              <View style={styles.checkedCircle}>
                <Ionicons name="checkmark" size={16} color={colors.textInverse} />
              </View>
            ) : (
              <View style={styles.uncheckedCircle} />
            )}
          </View>
          <View style={styles.itemContent}>
            <View style={styles.itemNameRow}>
              <Text
                style={[styles.itemName, isSelected && styles.itemNameSelected]}
              >
                {item.grocery_item?.name ?? "Unknown"}
              </Text>
              {item.grocery_item?.quantity && item.grocery_item.quantity > 1 && (
                <View style={styles.qtyBadge}>
                  <Text style={styles.qtyText}>x{item.grocery_item.quantity}</Text>
                </View>
              )}
            </View>
            {item.grocery_item?.preferred_store && (
              <View style={styles.storeRow}>
                <Ionicons name="storefront-outline" size={12} color={colors.store} />
                <Text style={styles.itemStore}>
                  {item.grocery_item.preferred_store}
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <View style={styles.itemActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => openItemInStore(item)}
          >
            <Ionicons name="open-outline" size={16} color={colors.store} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => skipItem(item)}
          >
            <Ionicons name="arrow-undo-outline" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderSectionHeader = ({
    section,
  }: {
    section: Section;
  }) => {
    const isSelectedSection = section.title.startsWith("Selected Items");
    return (
      <View
        style={[
          styles.sectionHeader,
          isSelectedSection && styles.selectedSectionHeader,
        ]}
      >
        <View
          style={[
            styles.sectionIconBg,
            isSelectedSection
              ? { backgroundColor: "rgba(255,255,255,0.2)" }
              : { backgroundColor: colors.primarySoft },
          ]}
        >
          <Ionicons
            name={section.icon as any}
            size={14}
            color={isSelectedSection ? colors.textInverse : colors.primary}
          />
        </View>
        <Text
          style={[
            styles.sectionTitle,
            isSelectedSection && styles.selectedSectionTitle,
          ]}
        >
          {section.title}
        </Text>
        {!isSelectedSection && (
          <View style={styles.sectionCountBadge}>
            <Text style={styles.sectionCount}>{section.data.length}</Text>
          </View>
        )}
      </View>
    );
  };

  const weekDateStr = new Date(weekStart + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerSubtitle}>WEEK OF {weekDateStr.toUpperCase()}</Text>
            <Text style={styles.headerTitle}>This Week's Cart</Text>
          </View>

          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="bag-check" size={18} color={colors.textInverse} />
            </View>
            <Text style={styles.logoText}>Stockd</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={copyListToClipboard}
          >
            <Ionicons name="copy-outline" size={18} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.syncButton, syncing && styles.syncButtonDisabled]}
            onPress={syncNow}
            disabled={syncing}
          >
            <Ionicons name="sync-outline" size={16} color={colors.primaryDark} />
            <Text style={styles.syncButtonText}>
              {syncing ? "..." : "Sync"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isOffline && (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline-outline" size={14} color={colors.warning} />
          <Text style={styles.offlineText}>Offline -- showing cached data</Text>
        </View>
      )}

      {initialSyncing && cartItems.length === 0 && (
        <View style={styles.initialSyncContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.initialSyncText}>Syncing your cart...</Text>
        </View>
      )}

      {cartItems.length > 0 && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              {selectedCount} of {cartItems.length} selected
            </Text>
            {selectedCount > 0 && (
              <TouchableOpacity style={styles.approveBtn} onPress={approveCart}>
                <Ionicons name="checkmark-done" size={16} color={colors.textInverse} />
                <Text style={styles.approveBtnText}>Approve Cart</Text>
              </TouchableOpacity>
            )}
          </View>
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

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader as any}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchCart} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="calendar-outline" size={48} color={colors.primary} />
            </View>
            <Text style={styles.emptyText}>Your weekly cart is empty</Text>
            <Text style={styles.emptySubtext}>
              Add items in the <Text style={styles.boldText}>All Items</Text> tab and set their cadence — they'll appear here automatically when they're due.
            </Text>
            <TouchableOpacity
              style={styles.emptySyncButton}
              onPress={syncNow}
              disabled={syncing}
            >
              <Ionicons name="sync-outline" size={18} color={colors.textInverse} />
              <Text style={styles.emptySyncText}>
                {syncing ? "Syncing..." : "Sync Now"}
              </Text>
            </TouchableOpacity>
          </View>
        }
        stickySectionHeadersEnabled={false}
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
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headerLeft: { flex: 1 },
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
  logoContainer: { alignItems: "center", marginLeft: 12 },
  logoCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 10,
    fontWeight: "800",
    color: "rgba(255,255,255,0.6)",
    marginTop: 2,
    letterSpacing: -0.3,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  syncButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.textInverse,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  syncButtonDisabled: { opacity: 0.6 },
  syncButtonText: { color: colors.primaryDark, fontSize: 14, fontWeight: "700" },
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
  progressContainer: {
    marginHorizontal: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginTop: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  progressText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: "500",
  },
  approveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.success,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    shadowColor: colors.success,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  approveBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textInverse,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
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
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  selectedSectionHeader: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 4,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  sectionIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    flex: 1,
  },
  selectedSectionTitle: {
    color: colors.textInverse,
    fontSize: 16,
  },
  sectionCountBadge: {
    backgroundColor: colors.primarySoft,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  sectionCount: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: "700",
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  itemSelected: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  itemMain: { flex: 1, flexDirection: "row", alignItems: "center" },
  checkbox: { marginRight: 12 },
  checkedCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  uncheckedCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.border,
  },
  itemContent: { flex: 1 },
  itemNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  itemName: { fontSize: 16, fontWeight: "600", color: colors.text },
  itemNameSelected: { color: colors.primary, fontWeight: "700" },
  qtyBadge: {
    backgroundColor: colors.actionLight,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  qtyText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.action,
  },
  storeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  itemStore: { fontSize: 12, color: colors.store, fontWeight: "500" },
  itemActions: { flexDirection: "row", gap: 4 },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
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
  emptyText: {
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
  emptySyncButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginTop: 24,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  emptySyncText: { fontSize: 16, fontWeight: "700", color: colors.textInverse },
  boldText: { fontWeight: "700", color: colors.text },
  initialSyncContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
  },
  initialSyncText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "600",
  },
});
