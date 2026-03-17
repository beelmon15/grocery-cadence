/**
 * Seed script: Inserts common Walmart grocery items for the logged-in user.
 * Run via: npx tsx scripts/seed-grocery-items.ts
 *
 * Requires EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env
 */
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
dotenv.config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
);

interface SeedItem {
  name: string;
  category: string;
  cadence: "weekly" | "biweekly" | "monthly";
  quantity: number;
  preferred_store: string;
  notes: string | null;
}

const ITEMS: SeedItem[] = [
  // ── Produce (mostly weekly) ──
  { name: "Bananas", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "1 bunch" },
  { name: "Apples", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Bag of Gala or Honeycrisp" },
  { name: "Strawberries", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "1 lb container" },
  { name: "Blueberries", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Grapes", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Red or green seedless" },
  { name: "Lemons", category: "Produce", cadence: "biweekly", quantity: 3, preferred_store: "Walmart", notes: null },
  { name: "Limes", category: "Produce", cadence: "biweekly", quantity: 3, preferred_store: "Walmart", notes: null },
  { name: "Avocados", category: "Produce", cadence: "weekly", quantity: 3, preferred_store: "Walmart", notes: null },
  { name: "Tomatoes", category: "Produce", cadence: "weekly", quantity: 4, preferred_store: "Walmart", notes: "Roma or vine-ripened" },
  { name: "Onions (Yellow)", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "3 lb bag" },
  { name: "Red Onion", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Garlic", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Head of garlic" },
  { name: "Potatoes (Russet)", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "5 lb bag" },
  { name: "Sweet Potatoes", category: "Produce", cadence: "biweekly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Carrots", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "1 lb bag baby carrots" },
  { name: "Celery", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Broccoli", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Fresh crown" },
  { name: "Bell Peppers", category: "Produce", cadence: "weekly", quantity: 3, preferred_store: "Walmart", notes: "Green, red, yellow mix" },
  { name: "Cucumber", category: "Produce", cadence: "weekly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Spinach (Baby)", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "16 oz bag" },
  { name: "Spring Mix", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Salad mix" },
  { name: "Romaine Lettuce", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Hearts, 3-pack" },
  { name: "Green Beans", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Fresh" },
  { name: "Zucchini", category: "Produce", cadence: "weekly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Mushrooms", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "8 oz sliced" },
  { name: "Cilantro", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Fresh bunch" },
  { name: "Green Onions", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Jalapeños", category: "Produce", cadence: "biweekly", quantity: 3, preferred_store: "Walmart", notes: null },
  { name: "Ginger Root", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Oranges", category: "Produce", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Bag of navel oranges" },
  { name: "Watermelon", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Seedless, whole or half" },
  { name: "Corn on the Cob", category: "Produce", cadence: "biweekly", quantity: 4, preferred_store: "Walmart", notes: null },
  { name: "Asparagus", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "1 bunch" },
  { name: "Cabbage", category: "Produce", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Green cabbage" },

  // ── Dairy (weekly–biweekly) ──
  { name: "Whole Milk", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "1 gallon Great Value" },
  { name: "2% Milk", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "1 gallon" },
  { name: "Almond Milk", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Unsweetened vanilla" },
  { name: "Oat Milk", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Large Eggs", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "18 count" },
  { name: "Butter (Salted)", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "1 lb" },
  { name: "Butter (Unsalted)", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "For baking" },
  { name: "Shredded Cheddar", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "8 oz bag" },
  { name: "Shredded Mozzarella", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "8 oz bag" },
  { name: "Cream Cheese", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "8 oz block" },
  { name: "Sour Cream", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "16 oz" },
  { name: "Greek Yogurt", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "32 oz plain" },
  { name: "Yogurt Cups", category: "Dairy", cadence: "weekly", quantity: 6, preferred_store: "Walmart", notes: "Assorted flavors" },
  { name: "Sliced American Cheese", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Kraft singles" },
  { name: "Parmesan Cheese", category: "Dairy", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Grated, 8 oz" },
  { name: "Heavy Whipping Cream", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "1 pint" },
  { name: "Half and Half", category: "Dairy", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "For coffee" },
  { name: "Cottage Cheese", category: "Dairy", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "16 oz" },

  // ── Meat & Protein ──
  { name: "Chicken Breast", category: "Meat", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Boneless skinless, ~3 lb" },
  { name: "Chicken Thighs", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Bone-in or boneless" },
  { name: "Ground Beef (80/20)", category: "Meat", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "1 lb" },
  { name: "Ground Turkey", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "93% lean" },
  { name: "Bacon", category: "Meat", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "16 oz pack" },
  { name: "Pork Chops", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Boneless, 4-pack" },
  { name: "Italian Sausage", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Hot or mild links" },
  { name: "Salmon Fillets", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Fresh or frozen" },
  { name: "Tilapia Fillets", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Frozen bag" },
  { name: "Shrimp", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Frozen, peeled & deveined" },
  { name: "Deli Turkey", category: "Meat", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Sliced, 1 lb" },
  { name: "Deli Ham", category: "Meat", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Sliced, 1 lb" },
  { name: "Hot Dogs", category: "Meat", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "8-pack" },
  { name: "Steak (Ribeye)", category: "Meat", cadence: "biweekly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Rotisserie Chicken", category: "Meat", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Pre-cooked, deli section" },

  // ── Pantry ──
  { name: "White Rice", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "5 lb bag" },
  { name: "Brown Rice", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "2 lb bag" },
  { name: "Spaghetti Noodles", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "16 oz box" },
  { name: "Penne Pasta", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "16 oz box" },
  { name: "Marinara Sauce", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "24 oz jar" },
  { name: "Canned Tomatoes (Diced)", category: "Pantry", cadence: "biweekly", quantity: 2, preferred_store: "Walmart", notes: "14.5 oz cans" },
  { name: "Tomato Paste", category: "Pantry", cadence: "monthly", quantity: 2, preferred_store: "Walmart", notes: "6 oz cans" },
  { name: "Chicken Broth", category: "Pantry", cadence: "biweekly", quantity: 2, preferred_store: "Walmart", notes: "32 oz carton" },
  { name: "Beef Broth", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "32 oz carton" },
  { name: "Canned Black Beans", category: "Pantry", cadence: "biweekly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Canned Kidney Beans", category: "Pantry", cadence: "monthly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Canned Corn", category: "Pantry", cadence: "biweekly", quantity: 2, preferred_store: "Walmart", notes: null },
  { name: "Canned Tuna", category: "Pantry", cadence: "biweekly", quantity: 3, preferred_store: "Walmart", notes: "Chunk light in water" },
  { name: "Peanut Butter", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Creamy, 16 oz" },
  { name: "Jelly / Jam", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Grape or strawberry" },
  { name: "Bread (White)", category: "Pantry", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "20 oz loaf" },
  { name: "Bread (Wheat)", category: "Pantry", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "20 oz loaf" },
  { name: "Tortillas (Flour)", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "10 count, large" },
  { name: "Tortillas (Corn)", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "30 count" },
  { name: "Olive Oil", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Extra virgin, 25 oz" },
  { name: "Vegetable Oil", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "48 oz" },
  { name: "Canola Oil Spray", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "PAM cooking spray" },
  { name: "Apple Cider Vinegar", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Soy Sauce", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Low sodium" },
  { name: "Hot Sauce", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Frank's or Cholula" },
  { name: "Ketchup", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "20 oz" },
  { name: "Mustard", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Yellow, 14 oz" },
  { name: "Mayonnaise", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "30 oz" },
  { name: "Ranch Dressing", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Hidden Valley" },
  { name: "Salsa", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "16 oz, medium" },
  { name: "BBQ Sauce", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Sweet Baby Ray's" },
  { name: "Honey", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "12 oz bear" },
  { name: "Maple Syrup", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "All-Purpose Flour", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "5 lb bag" },
  { name: "Granulated Sugar", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "4 lb bag" },
  { name: "Brown Sugar", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "2 lb bag" },
  { name: "Baking Soda", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Baking Powder", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Vanilla Extract", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Salt", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Iodized, 26 oz" },
  { name: "Black Pepper", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Ground" },
  { name: "Garlic Powder", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Onion Powder", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Cumin", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Paprika", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Italian Seasoning", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Chili Powder", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Cinnamon", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Ground" },
  { name: "Cereal (Cheerios)", category: "Pantry", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "18 oz box" },
  { name: "Oatmeal", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Old fashioned, 42 oz" },
  { name: "Pancake Mix", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Bisquick or Krusteaz" },
  { name: "Mac & Cheese", category: "Pantry", cadence: "biweekly", quantity: 3, preferred_store: "Walmart", notes: "Kraft boxes" },
  { name: "Ramen Noodles", category: "Pantry", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "12-pack variety" },

  // ── Frozen ──
  { name: "Frozen Pizza", category: "Frozen", cadence: "biweekly", quantity: 2, preferred_store: "Walmart", notes: "DiGiorno or Red Baron" },
  { name: "Frozen Vegetables (Mixed)", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Steamable bag" },
  { name: "Frozen Broccoli", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Steamable bag" },
  { name: "Frozen Corn", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Frozen Berries", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "For smoothies" },
  { name: "Ice Cream", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "1.5 qt" },
  { name: "Frozen Waffles", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Eggo, 10 count" },
  { name: "Frozen Chicken Nuggets", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Tyson, 3 lb bag" },
  { name: "Frozen Fries", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Ore-Ida, 2 lb bag" },
  { name: "Frozen Burritos", category: "Frozen", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "8-pack" },

  // ── Snacks ──
  { name: "Tortilla Chips", category: "Snacks", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Tostitos or Great Value" },
  { name: "Potato Chips", category: "Snacks", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Lay's, family size" },
  { name: "Goldfish Crackers", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Cheddar, 30 oz carton" },
  { name: "Pretzels", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Granola Bars", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Nature Valley or KIND" },
  { name: "Trail Mix", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "26 oz bag" },
  { name: "Almonds", category: "Snacks", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Raw or roasted, 16 oz" },
  { name: "Popcorn (Microwave)", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "6-pack" },
  { name: "Fruit Snacks", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Welch's variety pack" },
  { name: "Cookies (Oreos)", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Crackers (Ritz)", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Hummus", category: "Snacks", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Sabra, 10 oz" },

  // ── Beverages ──
  { name: "Water Bottles", category: "Beverages", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "24-pack" },
  { name: "Orange Juice", category: "Beverages", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Simply or Tropicana, 52 oz" },
  { name: "Apple Juice", category: "Beverages", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "64 oz" },
  { name: "Coffee (Ground)", category: "Beverages", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Folgers or Maxwell House" },
  { name: "K-Cups", category: "Beverages", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "24-count box" },
  { name: "Tea Bags", category: "Beverages", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Lipton, 100 count" },
  { name: "Coca-Cola", category: "Beverages", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "12-pack cans" },
  { name: "Sprite", category: "Beverages", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "12-pack cans" },
  { name: "Gatorade", category: "Beverages", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "8-pack" },
  { name: "Sparkling Water", category: "Beverages", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "LaCroix or Great Value, 12-pack" },
  { name: "Creamer (Coffee)", category: "Beverages", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Coffee mate, 32 oz" },
  { name: "Lemonade", category: "Beverages", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Simply Lemonade, 52 oz" },

  // ── Bakery ──
  { name: "Hamburger Buns", category: "Bakery", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "8-pack" },
  { name: "Hot Dog Buns", category: "Bakery", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "8-pack" },
  { name: "Bagels", category: "Bakery", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "6-pack, plain or everything" },
  { name: "English Muffins", category: "Bakery", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Thomas', 6-pack" },
  { name: "Dinner Rolls", category: "Bakery", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "King's Hawaiian" },
  { name: "Croissants", category: "Bakery", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Bakery fresh" },
  { name: "Donuts", category: "Bakery", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: "Bakery dozen" },

  // ── Deli ──
  { name: "Rotisserie Chicken", category: "Deli", cadence: "weekly", quantity: 1, preferred_store: "Walmart", notes: null },
  { name: "Potato Salad", category: "Deli", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Deli, 1 lb" },
  { name: "Deli Roast Beef", category: "Deli", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Sliced, 1/2 lb" },
  { name: "Deli Provolone", category: "Deli", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Sliced, 1/2 lb" },
  { name: "Deli Swiss Cheese", category: "Deli", cadence: "biweekly", quantity: 1, preferred_store: "Walmart", notes: "Sliced, 1/2 lb" },

  // ── Household ──
  { name: "Paper Towels", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Bounty, 6-roll" },
  { name: "Toilet Paper", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Charmin, 12-roll mega" },
  { name: "Dish Soap", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Dawn, 19 oz" },
  { name: "Dishwasher Pods", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Cascade, 36 count" },
  { name: "Laundry Detergent", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Tide pods, 42 count" },
  { name: "Dryer Sheets", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Bounce, 120 count" },
  { name: "Trash Bags (Kitchen)", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "13 gal, 45 count" },
  { name: "Trash Bags (Large)", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "30 gal, 25 count" },
  { name: "Plastic Wrap", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Glad Press'n Seal or Saran" },
  { name: "Aluminum Foil", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "75 sq ft" },
  { name: "Ziplock Bags (Gallon)", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "38 count" },
  { name: "Ziplock Bags (Quart)", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "48 count" },
  { name: "Sponges", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Scotch-Brite, 6-pack" },
  { name: "All-Purpose Cleaner", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Fabuloso or Pine-Sol" },
  { name: "Disinfecting Wipes", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Clorox, 75 count" },
  { name: "Hand Soap", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "Refill bottle, 50 oz" },
  { name: "Paper Plates", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "100 count" },
  { name: "Napkins", category: "Household", cadence: "monthly", quantity: 1, preferred_store: "Walmart", notes: "200 count" },
];

async function main() {
  // Sign in — use the email/password of an existing user
  // We'll get all users and insert for the first one
  // Actually, we need to authenticate. Let's prompt for email/password.
  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error("Usage: npx tsx scripts/seed-grocery-items.ts <email> <password>");
    process.exit(1);
  }

  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError || !authData.user) {
    console.error("Auth failed:", authError?.message);
    process.exit(1);
  }

  const userId = authData.user.id;
  console.log(`Authenticated as ${email} (${userId})`);

  // Check for existing items to avoid duplicates
  const { data: existing } = await supabase
    .from("grocery_items")
    .select("name")
    .eq("user_id", userId);

  const existingNames = new Set((existing ?? []).map((i: any) => i.name));

  const newItems = ITEMS.filter((i) => !existingNames.has(i.name)).map((i) => ({
    ...i,
    user_id: userId,
  }));

  if (newItems.length === 0) {
    console.log("All items already exist. Nothing to insert.");
    return;
  }

  // Insert in batches of 50
  let inserted = 0;
  for (let i = 0; i < newItems.length; i += 50) {
    const batch = newItems.slice(i, i + 50);
    const { error } = await supabase.from("grocery_items").insert(batch);
    if (error) {
      console.error(`Batch insert failed at offset ${i}:`, error.message);
    } else {
      inserted += batch.length;
      console.log(`Inserted ${inserted} / ${newItems.length} items...`);
    }
  }

  console.log(`\n✅ Done! ${inserted} grocery items added to your Stockd account.`);
  console.log("Go to the app, tap Sync, and they'll populate your weekly cart.");
}

main();
