// Hand-picked swaps for common Indian packaged foods.
// "match" is tested against the product's categories and name.
// Add your own here: these are the swaps you already look up by hand.

export const SWAPS = [
  { match: /instant-noodles|noodles|maggi|ramen|yippee|top ramen/i, label: 'Instant noodles', swaps: [
    { title: 'Millet noodles', note: 'Ragi, jowar or kodo millet noodles with no maida or palm oil. Check that the tastemaker has no 635 or 621.' },
    { title: 'Rice or buckwheat soba noodles', note: 'Plain noodles; add your own masala, vegetables and a spoon of ghee.' },
    { title: 'Homemade masala oats', note: 'Rolled oats, onion, tomato, peas and spices. Ready in 10 minutes.' },
  ]},
  { match: /biscuits|cookies|crackers|parle|marie|bourbon/i, label: 'Biscuits', swaps: [
    { title: 'Millet or whole wheat cookies made with butter or ghee', note: 'Look for no palm oil, no "edible vegetable oil" and under 20 g sugar per 100 g.' },
    { title: 'Roasted makhana', note: 'Fox nuts roasted in a little ghee with salt and pepper.' },
    { title: 'Dates and nuts', note: 'Two dates with a few almonds or walnuts satisfy the sweet craving.' },
  ]},
  { match: /chips|crisps|namkeen|bhujia|puffed|extruded|kurkure|snacks-salty|salty-snacks|appetizers/i, label: 'Chips and namkeen', swaps: [
    { title: 'Roasted chana or peanuts', note: 'High protein, no frying. Choose ones without added flavour enhancers.' },
    { title: 'Makhana', note: 'Roasted fox nuts; buy plain and season them yourself.' },
    { title: 'Baked or air-fried chips in cold-pressed oil', note: 'Brands that name the oil (groundnut, coconut, rice bran) on the pack.' },
  ]},
  { match: /sodas|carbonated|soft-drinks|cola|energy-drinks|thums|sprite|pepsi/i, label: 'Soft drinks', swaps: [
    { title: 'Nimbu pani or nimbu soda', note: 'Lemon, salt, a little jaggery or none, with soda water.' },
    { title: 'Coconut water', note: 'Natural electrolytes with no added sugar.' },
    { title: 'Chaas (buttermilk)', note: 'With jeera and mint. Good for digestion.' },
    { title: 'Kokum or aam panna made at home', note: 'Traditional coolers where you control the sugar.' },
  ]},
  { match: /fruit-juices|juices|nectars|juice-drinks|real|tropicana|frooti|maaza/i, label: 'Packaged juice', swaps: [
    { title: 'Whole fruit', note: 'Keeps the fibre; packaged juice is mostly sugar.' },
    { title: 'Cold-pressed juice with no added sugar', note: 'Check the label says no added sugar and no preservatives.' },
  ]},
  { match: /breakfast-cereals|cornflakes|chocos|flakes|mueslis|granola/i, label: 'Breakfast cereal', swaps: [
    { title: 'Rolled oats or millet flakes', note: 'Plain, unsweetened; add fruit and nuts.' },
    { title: 'Poha or upma', note: 'Quick Indian breakfasts with vegetables.' },
    { title: 'Ragi porridge', note: 'Ragi flour cooked in milk or water; rich in calcium.' },
  ]},
  { match: /chocolate-spreads|nutella|hazelnut-spreads/i, label: 'Chocolate spread', swaps: [
    { title: 'Unsweetened peanut or almond butter', note: 'Ingredients should be just nuts (and maybe salt).' },
    { title: 'Dates and cocoa spread', note: 'Brands made with dates instead of sugar and no palm oil.' },
  ]},
  { match: /chocolates|candies|confectioner|sweets|dairy-milk|kitkat|bars(?!-)/i, label: 'Chocolate and sweets', swaps: [
    { title: 'Dark chocolate (70% or more)', note: 'Check it uses cocoa butter, not "vegetable fat" or CBE.' },
    { title: 'Chikki made with jaggery', note: 'Peanut or til chikki: simple ingredients.' },
    { title: 'Dates or dried figs', note: 'Naturally sweet with fibre.' },
  ]},
  { match: /malted|chocolate-powders|health-drink|bournvita|horlicks|boost|complan|cocoa-and-chocolate-powders/i, label: 'Health drink powder', swaps: [
    { title: 'Plain milk with a pinch of turmeric or cocoa', note: 'Health drinks are often 30–50% sugar.' },
    { title: 'Homemade sattu or ragi malt', note: 'Roasted gram or sprouted ragi powder with jaggery to taste.' },
    { title: 'Nut and seed powder', note: 'Almonds, pumpkin and flax seeds ground at home, added to milk.' },
  ]},
  { match: /breads|pav|buns/i, label: 'Bread', swaps: [
    { title: '100% whole wheat or multigrain bread', note: 'First ingredient should be whole wheat flour (atta), not maida.' },
    { title: 'Roti, bhakri or millet rotla', note: 'Fresh and free of preservatives.' },
  ]},
  { match: /ketchup|sauces|mayonnaise|condiments|dressings/i, label: 'Sauces', swaps: [
    { title: 'Fresh green or tomato chutney', note: 'Mint-coriander or tomato chutney made at home.' },
    { title: 'Hung curd dip', note: 'Instead of mayonnaise: curd, garlic, herbs and salt.' },
    { title: 'Ketchup with no added sugar', note: 'Several Indian brands sweeten with dates or jaggery instead.' },
  ]},
  { match: /ice-creams|frozen-desserts|frozen dessert/i, label: 'Ice cream', swaps: [
    { title: 'Real ice cream, not "frozen dessert"', note: 'In India, "frozen dessert" means vegetable oil (usually palm) instead of milk fat.' },
    { title: 'Kulfi or frozen fruit', note: 'Homemade kulfi or blended frozen banana.' },
  ]},
  { match: /yogurts|flavoured-yogurt|dahi|curd/i, label: 'Flavoured yogurt', swaps: [
    { title: 'Plain dahi with fresh fruit', note: 'Flavoured yogurts carry 10–15 g added sugar per cup.' },
  ]},
  { match: /protein-bars|energy-bars|cereal-bars/i, label: 'Protein and energy bars', swaps: [
    { title: 'Bars sweetened with dates only', note: 'Avoid ones with sugar alcohols, sucralose or "protein crisps".' },
    { title: 'Handful of nuts and a banana', note: 'Same energy, nothing added.' },
  ]},
  { match: /soups|instant-soups/i, label: 'Instant soup', swaps: [
    { title: 'Homemade dal or vegetable soup', note: 'Packet soups are mostly cornflour, salt and MSG.' },
  ]},
  { match: /vegetable-oils|cooking-oils|refined|edible-oils/i, label: 'Cooking oil', swaps: [
    { title: 'Cold-pressed (kachi ghani) oils', note: 'Mustard, groundnut, sesame or coconut, rotated.' },
    { title: 'Ghee in moderation', note: 'Stable at high heat, traditional fat.' },
  ]},
  { match: /cakes|pastries|muffins|swiss-rolls/i, label: 'Packaged cakes', swaps: [
    { title: 'Homemade atta or millet cake with jaggery', note: 'Packaged cakes are maida, sugar, palm oil and emulsifiers.' },
    { title: 'Banana bread made with oats', note: 'Easy and freezes well.' },
  ]},
  { match: /pasta|macaroni/i, label: 'Pasta', swaps: [
    { title: 'Whole wheat or millet pasta', note: 'Check the first ingredient is not semolina or maida alone.' },
  ]},
];

export function swapsFor(product) {
  const hay = [...(product.categories_tags || []), product.product_name || '', product.categories || ''].join(' ').toLowerCase();
  const hit = SWAPS.find((s) => s.match.test(hay));
  return hit || null;
}
