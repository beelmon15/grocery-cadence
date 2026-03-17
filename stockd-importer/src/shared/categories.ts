// ── Category inference from product names ──

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Produce: [
    "apple", "banana", "lettuce", "tomato", "onion", "potato", "avocado",
    "berry", "blueberry", "strawberry", "raspberry", "grape", "orange",
    "lemon", "lime", "pepper", "carrot", "broccoli", "spinach", "celery",
    "mushroom", "cucumber", "zucchini", "squash", "corn", "garlic",
    "ginger", "cilantro", "parsley", "basil", "jalapeño", "habanero",
    "kale", "cabbage", "asparagus", "pea", "green bean", "watermelon",
    "cantaloupe", "pineapple", "mango", "peach", "pear", "plum",
    "sweet potato", "radish", "beet", "artichoke", "eggplant",
  ],
  Dairy: [
    "milk", "cheese", "yogurt", "butter", "cream", "egg", "sour cream",
    "cottage", "creamer", "whipped", "half and half", "mozzarella",
    "cheddar", "parmesan", "provolone", "ricotta", "cream cheese",
    "string cheese", "gouda", "brie", "feta",
  ],
  Meat: [
    "chicken", "beef", "pork", "turkey", "bacon", "sausage", "steak",
    "ground", "salmon", "shrimp", "fish", "tilapia", "cod", "tuna",
    "crab", "lobster", "lamb", "veal", "brisket", "ribs", "wings",
    "thigh", "breast", "drumstick", "ham", "pepperoni", "hot dog",
    "meatball", "patty", "filet", "tenderloin", "roast",
  ],
  Pantry: [
    "rice", "pasta", "sauce", "oil", "flour", "sugar", "salt", "spice",
    "can", "bean", "soup", "cereal", "oat", "bread", "peanut butter",
    "jelly", "jam", "honey", "syrup", "vinegar", "ketchup", "mustard",
    "mayo", "mayonnaise", "ranch", "dressing", "seasoning", "broth",
    "stock", "noodle", "tortilla", "wrap", "taco", "salsa",
    "soy sauce", "hot sauce", "bbq", "marinara",
  ],
  Frozen: [
    "frozen", "ice cream", "pizza", "fries", "waffle", "popsicle",
    "freezer", "tv dinner", "lean cuisine", "hot pocket", "eggo",
    "tater tot", "frozen fruit", "frozen vegetable",
  ],
  Snacks: [
    "chip", "cracker", "cookie", "candy", "popcorn", "pretzel", "nut",
    "granola bar", "trail mix", "gummy", "chocolate", "brownie",
    "rice cake", "fruit snack", "goldfish", "cheez-it",
  ],
  Beverages: [
    "water", "juice", "soda", "coffee", "tea", "drink", "sparkling",
    "lemonade", "gatorade", "powerade", "energy", "red bull", "monster",
    "kombucha", "smoothie", "protein shake", "almond milk", "oat milk",
    "coconut water",
  ],
  Household: [
    "paper towel", "toilet paper", "detergent", "soap", "cleaner",
    "trash bag", "foil", "wrap", "sponge", "bleach", "wipe", "lysol",
    "clorox", "dish soap", "laundry", "dryer sheet", "fabric softener",
    "air freshener", "candle", "battery", "light bulb", "ziplock",
    "glad", "hefty", "tissue", "napkin",
  ],
  Bakery: [
    "bread", "roll", "bun", "muffin", "bagel", "croissant", "cake",
    "donut", "doughnut", "pie", "pastry", "biscuit", "cornbread",
    "sourdough", "brioche", "english muffin",
  ],
  Deli: [
    "deli", "lunch meat", "sliced turkey", "sliced ham", "salami",
    "hummus", "rotisserie", "sub", "sandwich",
  ],
};

export function inferCategory(itemName: string): string {
  const lower = itemName.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return "Other";
}

// ── Item name cleaning ──
// Strips brand prefixes, sizes, weights from verbose Walmart names
// e.g. "Great Value 2% Reduced Fat Milk, 128 fl oz" → "2% Reduced Fat Milk"

const SIZE_REGEX =
  /,?\s*\d+(\.\d+)?\s*(oz|fl\s*oz|lb|lbs|ct|pk|count|pack|each|gal|gallon|qt|quart|pt|pint|ml|l|liter|litre|kg|g|gram)\b\.?/gi;

const BRAND_PREFIXES = [
  "great value",
  "marketside",
  "sam's choice",
  "equate",
  "ol' roy",
  "parent's choice",
  "mainstays",
  "freshness guaranteed",
];

export function cleanItemName(rawName: string): string {
  let name = rawName.trim();

  // Remove known Walmart store brand prefixes
  for (const brand of BRAND_PREFIXES) {
    const regex = new RegExp(`^${brand}\\s+`, "i");
    name = name.replace(regex, "");
  }

  // Remove size/weight info
  name = name.replace(SIZE_REGEX, "");

  // Remove trailing commas, dashes, extra whitespace
  name = name.replace(/[,\-–—]+\s*$/, "").trim();
  name = name.replace(/\s{2,}/g, " ");

  // Capitalize first letter
  if (name.length > 0) {
    name = name.charAt(0).toUpperCase() + name.slice(1);
  }

  return name;
}

// ── Icon mapping (matches app's CATEGORY_ICONS) ──
export const CATEGORY_ICONS: Record<string, string> = {
  Produce: "leaf",
  Dairy: "water",
  Meat: "flame",
  Pantry: "cube",
  Frozen: "snow",
  Snacks: "pizza",
  Beverages: "beer",
  Household: "home",
  Bakery: "cafe",
  Deli: "restaurant",
  Other: "ellipsis-horizontal",
};
