import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Linking,
  Alert,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/AuthContext";
import { CartItem } from "../types/database";
import {
  openStoreSearch,
  getStoreColor,
  getStoreIcon,
} from "../lib/storeLinks";
import { markItemPurchased } from "../lib/syncCart";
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

interface StoreSection {
  title: string;
  color: string;
  icon: string;
  data: CartItem[];
}

export default function ShopScreen() {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [search, setSearch] = useState("");
  const [editingQtyId, setEditingQtyId] = useState<string | null>(null);
  const weekStart = getWeekStart();

  const parseCartData = (data: any[]) =>
    data.map((item: any) => ({ ...item, grocery_item: item.grocery_item }));

  const fetchCart = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Load cached data first for instant display
    const cached = await cacheGet<CartItem[]>(CACHE_KEYS.SHOP_ITEMS);
    if (cached) setCartItems(cached);

    // Fetch fresh data from Supabase
    const { data, error } = await supabase
      .from("cart_items")
      .select("*, grocery_item:grocery_items(*)")
      .eq("user_id", user.id)
      .eq("week_start", weekStart)
      .eq("status", "selected");

    if (error) {
      console.log("fetchCart error:", error.message);
      setIsOffline(true);
    } else {
      setIsOffline(false);
      const parsed = parseCartData(data ?? []);
      setCartItems(parsed);
      await cacheSet(CACHE_KEYS.SHOP_ITEMS, parsed);
    }
    setLoading(false);
  }, [user, weekStart]);

  useFocusEffect(
    useCallback(() => {
      fetchCart();
    }, [fetchCart])
  );

  const handleItemPress = (item: CartItem) => {
    const productUrl = item.grocery_item?.product_url;
    const store = item.grocery_item?.preferred_store || "Walmart";
    const name = item.grocery_item?.name ?? "";

    if (productUrl) {
      Linking.openURL(productUrl);
    } else {
      openStoreSearch(store, name);
    }
  };

  const handleMarkPurchased = (item: CartItem) => {
    if (!item.grocery_item) return;

    // Optimistic update: mark as purchased instantly
    setCartItems((prev) =>
      prev.map((i) =>
        i.id === item.id
          ? { ...i, purchased_at: new Date().toISOString(), status: "purchased" as const }
          : i
      )
    );

    markItemPurchased(
      item.id,
      item.grocery_item_id,
      item.grocery_item.cadence,
      item.grocery_item.custom_days
    ).then(() => {
      // No extra fetch needed — optimistic state is correct
    }).catch(() => {
      // Revert on failure
      fetchCart();
    });
  };

  const handleUpdateQuantity = (item: CartItem, delta: number) => {
    if (!item.grocery_item) return;
    const currentQty = item.grocery_item.quantity ?? 1;
    const newQty = Math.max(1, currentQty + delta);

    // Optimistic update
    setCartItems((prev) =>
      prev.map((i) =>
        i.id === item.id && i.grocery_item
          ? { ...i, grocery_item: { ...i.grocery_item, quantity: newQty } }
          : i
      )
    );

    supabase
      .from("grocery_items")
      .update({ quantity: newQty })
      .eq("id", item.grocery_item_id)
      .then(({ error }) => {
        if (error) fetchCart(); // revert on failure
      });
  };

  const markAllPurchased = async (storeItems: CartItem[]) => {
    const unpurchased = storeItems.filter((i) => !i.purchased_at);
    if (unpurchased.length === 0) return;
    for (const item of unpurchased) {
      if (item.grocery_item) {
        await markItemPurchased(
          item.id,
          item.grocery_item_id,
          item.grocery_item.cadence,
          item.grocery_item.custom_days
        );
      }
    }
    fetchCart();
  };

  const searchLower = search.toLowerCase();
  const filteredItems = search
    ? cartItems.filter(
        (i) =>
          i.grocery_item?.name?.toLowerCase().includes(searchLower) ||
          i.grocery_item?.category?.toLowerCase().includes(searchLower) ||
          i.grocery_item?.preferred_store?.toLowerCase().includes(searchLower)
      )
    : cartItems;

  const groupedMap: Record<string, CartItem[]> = {};
  for (const item of filteredItems) {
    const store = item.grocery_item?.preferred_store || "No Store Set";
    if (!groupedMap[store]) groupedMap[store] = [];
    groupedMap[store].push(item);
  }

  const sections: StoreSection[] = Object.entries(groupedMap).map(
    ([store, items]) => ({
      title: store,
      color: getStoreColor(store),
      icon: getStoreIcon(store),
      data: items,
    })
  );

  const unpurchasedCount = cartItems.filter((i) => !i.purchased_at).length;
  const purchasedCount = cartItems.filter((i) => i.purchased_at).length;
  const totalCount = cartItems.length;

  const renderSectionHeader = ({
    section,
  }: {
    section: StoreSection;
  }) => {
    const remaining = section.data.filter((i) => !i.purchased_at).length;
    return (
      <View style={styles.sectionHeader}>
        <View style={[styles.storeIcon, { backgroundColor: section.color + "15" }]}>
          <Ionicons
            name={section.icon as any}
            size={20}
            color={section.color}
          />
        </View>
        <View style={styles.sectionInfo}>
          <Text style={[styles.sectionTitle, { color: section.color }]}>
            {section.title}
          </Text>
          <Text style={styles.sectionCount}>
            {remaining} remaining
          </Text>
        </View>
        <View style={styles.sectionActions}>
          {section.title !== "No Store Set" && (
            <TouchableOpacity
              style={[styles.shopButton, { backgroundColor: section.color }]}
              onPress={() => {
                const firstItem = section.data[0]?.grocery_item?.name;
                if (firstItem) openStoreSearch(section.title, firstItem);
              }}
            >
              <Ionicons name="open-outline" size={14} color={colors.textInverse} />
              <Text style={styles.shopButtonText}>Shop</Text>
            </TouchableOpacity>
          )}
          {remaining > 0 && (
            <TouchableOpacity
              style={styles.doneAllBtn}
              onPress={() => markAllPurchased(section.data)}
            >
              <Ionicons name="checkmark-done-outline" size={14} color={colors.primary} />
              <Text style={styles.doneAllText}>All done</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const renderItem = ({ item }: { item: CartItem }) => {
    const isPurchased = !!item.purchased_at;
    const hasUrl = !!item.grocery_item?.product_url || !!item.grocery_item?.preferred_store;
    return (
      <TouchableOpacity
        style={[styles.itemCard, isPurchased && styles.itemPurchased]}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        <TouchableOpacity
          style={styles.purchaseBtn}
          onPress={() => !isPurchased && handleMarkPurchased(item)}
          disabled={isPurchased}
        >
          {isPurchased ? (
            <View style={styles.checkedCircle}>
              <Ionicons name="checkmark" size={14} color={colors.textInverse} />
            </View>
          ) : (
            <View style={styles.uncheckedCircle} />
          )}
        </TouchableOpacity>
        <View style={styles.itemContent}>
          <View style={styles.itemNameRow}>
            <Text style={[styles.itemName, isPurchased && styles.itemNameDone]}>
              {item.grocery_item?.name ?? "Unknown"}
            </Text>
            {item.grocery_item?.quantity && item.grocery_item.quantity > 1 && (
              editingQtyId === item.id ? (
                <View style={styles.qtyStepper}>
                  <TouchableOpacity
                    style={styles.qtyStepBtn}
                    onPress={() => handleUpdateQuantity(item, -1)}
                  >
                    <Ionicons name="remove" size={14} color={colors.primary} />
                  </TouchableOpacity>
                  <Text style={styles.qtyStepValue}>{item.grocery_item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.qtyStepBtn}
                    onPress={() => handleUpdateQuantity(item, 1)}
                  >
                    <Ionicons name="add" size={14} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.qtyDoneBtn}
                    onPress={() => setEditingQtyId(null)}
                  >
                    <Ionicons name="checkmark" size={12} color={colors.success} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.qtyBadge}
                  onPress={() => !isPurchased && setEditingQtyId(item.id)}
                  activeOpacity={isPurchased ? 1 : 0.7}
                >
                  <Text style={styles.qtyText}>x{item.grocery_item.quantity}</Text>
                </TouchableOpacity>
              )
            )}
          </View>
          {item.grocery_item?.category && (
            <Text style={styles.itemCategory}>
              {item.grocery_item.category}
            </Text>
          )}
        </View>
        {hasUrl && !isPurchased && (
          <View style={styles.linkIndicator}>
            <Ionicons name="open-outline" size={14} color={colors.primary} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerSubtitle}>YOUR SHOPPING LIST</Text>
        <Text style={styles.headerTitle}>Add to Cart</Text>
        <Text style={styles.headerMeta}>
          {totalCount > 0
            ? `${purchasedCount} of ${totalCount} purchased`
            : "Select items on the This Week tab first"}
        </Text>
      </View>

      {isOffline && (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline-outline" size={14} color={colors.warning} />
          <Text style={styles.offlineText}>Offline -- showing cached data</Text>
        </View>
      )}

      {totalCount > 0 && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${totalCount > 0 ? (purchasedCount / totalCount) * 100 : 0}%` },
              ]}
            />
          </View>
        </View>
      )}

      {totalCount > 0 && (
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
      )}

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
              <Ionicons name="cart-outline" size={48} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No items selected</Text>
            <Text style={styles.emptySubtext}>
              Go to the <Text style={styles.boldText}>This Week</Text> tab and
              tap the circle next to items you want to buy.{"\n"}
              They'll appear here grouped by store.
            </Text>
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
  headerMeta: {
    fontSize: 13,
    color: "rgba(255,255,255,0.6)",
    marginTop: 6,
    fontWeight: "500",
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
    backgroundColor: colors.success,
    borderRadius: 3,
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
    paddingVertical: 14,
    paddingHorizontal: 4,
    marginTop: 12,
    marginBottom: 4,
  },
  storeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  sectionInfo: { flex: 1 },
  sectionTitle: { fontSize: 17, fontWeight: "700" },
  sectionCount: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  sectionActions: { flexDirection: "row", gap: 6, alignItems: "center" },
  shopButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  shopButtonText: { color: colors.textInverse, fontSize: 13, fontWeight: "700" },
  doneAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.primarySoft,
  },
  doneAllText: { color: colors.primary, fontSize: 13, fontWeight: "600" },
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
  itemPurchased: { opacity: 0.45 },
  purchaseBtn: { marginRight: 12 },
  checkedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
  },
  uncheckedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
  },
  itemContent: { flex: 1 },
  itemNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  itemName: { fontSize: 16, fontWeight: "600", color: colors.text },
  itemNameDone: { textDecorationLine: "line-through", color: colors.textMuted },
  qtyBadge: {
    backgroundColor: colors.primarySoft,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  qtyText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
  qtyStepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: 8,
    paddingHorizontal: 2,
    paddingVertical: 2,
    gap: 2,
  },
  qtyStepBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyStepValue: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
    minWidth: 20,
    textAlign: "center",
  },
  qtyDoneBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: colors.successLight,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 2,
  },
  itemCategory: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  linkIndicator: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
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
  boldText: { fontWeight: "700", color: colors.text },
});
