const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

const ITEMS = [
  { name: "Pazzo's Pasta (Angel Hair)", category: "Pantry", cadence: "weekly", quantity: 3, preferred_store: "Whole Foods", notes: "Homemade Pazzo's Pasta, 12oz" },
  { name: "Rao's Marinara Sauce", category: "Pantry", cadence: "weekly", quantity: 3, preferred_store: "Walmart", notes: "24oz jar" },
  { name: "Grass Fed Ground Beef", category: "Meat", cadence: "weekly", quantity: 5, preferred_store: "Walmart", notes: "Grass Fed Organic, 1lb each" },
  { name: "Garlic Clove Sleeve", category: "Produce", cadence: "weekly", quantity: 4, preferred_store: "Walmart", notes: "3-pack sleeve" },
  { name: "Marketside Tortillas", category: "Pantry", cadence: "weekly", quantity: 2, preferred_store: "Walmart", notes: "Walmart Brand, 8 count" },
  { name: "Shredded Cheese (Fiesta Blend)", category: "Dairy", cadence: "weekly", quantity: 2, preferred_store: "Walmart", notes: "Great Value, 8oz" },
  { name: "Roma Tomatoes", category: "Produce", cadence: "weekly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Queso Cheese (Southwest)", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Marketside Southwest Queso, 16oz" },
  { name: "Yellow Onion", category: "Produce", cadence: "weekly", quantity: 3, preferred_store: "Walmart", notes: null },
  { name: "Organic Chicken Thighs", category: "Meat", cadence: "weekly", quantity: 3, preferred_store: "Walmart", notes: "Organic Thigh Filets, 2.5lbs" },
  { name: "Baby Red Potatoes", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Little Potato Co, 1.5lbs" },
  { name: "Organic Whole Carrots", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Organic, 2lb bag" },
  { name: "Salted Butter (Sweet Cream)", category: "Dairy", cadence: "weekly", quantity: 2, preferred_store: "Walmart", notes: "Great Value, 16oz" },
  { name: "Italian Seasoning (Great Value)", category: "Pantry", cadence: "monthly", quantity: 2, preferred_store: "Walmart", notes: "0.95oz" },
  { name: "Himalayan Salt", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "McCormick All Natural, 2.5oz" },
  { name: "Black Pepper (McCormick)", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Non-GMO, 1oz" },
  { name: "Organic Chicken Broth (Great Value)", category: "Pantry", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "32oz" },
  { name: "Fresh Parsley", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Fresh cut bag, 1oz" },
  { name: "Organic Spring Mix Salad", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "16oz bag" },
  { name: "Skirt Steak (Choice Angus)", category: "Meat", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Beef Choice Angus" },
  { name: "Green Bell Pepper", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Simply Fajita Seasoning", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "1oz" },
  { name: "Red Bell Pepper", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Lettuce", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "8oz" },
];

async function main() {
  const { data: auth, error: authErr } = await supabase.auth.signInWithPassword({
    email: "brettmoncrief@gmail.com",
    password: "Ladybacks33",
  });
  if (authErr) { console.error("Auth failed:", authErr.message); return; }

  const userId = auth.user.id;
  console.log("Authenticated as", userId);

  const { data: existing } = await supabase.from("grocery_items").select("name").eq("user_id", userId);
  const existingNames = new Set((existing || []).map(function(i) { return i.name; }));

  const newItems = ITEMS.filter(function(i) { return !existingNames.has(i.name); }).map(function(i) {
    return Object.assign({}, i, { user_id: userId });
  });

  if (newItems.length === 0) {
    console.log("All meal prep items already exist.");
    return;
  }

  const { error } = await supabase.from("grocery_items").insert(newItems);
  if (error) {
    console.error("Insert failed:", error.message);
  } else {
    console.log("Inserted " + newItems.length + " meal prep items from your spreadsheet.");
  }
}
main();
