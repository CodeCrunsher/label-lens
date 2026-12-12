// Ingredient rules. Edit this file to change what the app flags.
// level: "bad" (avoid), "warn" (caution), "good" (a plus)
// match: a regular expression tested against each ingredient (case-insensitive)

export const INGREDIENT_RULES = [
  // ---- Fats and oils ----
  { id: 'palm', level: 'bad', name: 'Palm oil', match: /palm(olein| oil|\s*kernel|\b)/i,
    why: 'High in saturated fat and usually heavily refined. The most common cheap fat in Indian packaged snacks.' },
  { id: 'hydrogenated', level: 'bad', name: 'Hydrogenated fat / vanaspati', match: /hydrogenat|vanaspati|partially hardened|shortening/i,
    why: 'Can contain trans fats, which raise bad cholesterol and heart disease risk.' },
  { id: 'interesterified', level: 'bad', name: 'Interesterified fat', match: /interesterified/i,
    why: 'Industrial fat used to replace trans fats; early studies link it to poorer blood sugar and cholesterol.' },
  { id: 'cbe', level: 'warn', name: 'Cocoa butter equivalent', match: /cocoa butter (equivalent|substitute)|\bcbe\b|vegetable fat/i,
    why: 'Usually palm or shea fractions used in place of real cocoa butter in cheaper chocolate.' },
  { id: 'veg-oil', level: 'warn', name: 'Unnamed refined oil', match: /edible vegetable oil|refined (vegetable )?oil|vegetable oil(?! \()/i,
    why: 'Brand does not say which oil. In India this is very often palm oil.' },
  { id: 'cottonseed', level: 'warn', name: 'Cottonseed oil', match: /cotton\s?seed/i,
    why: 'Highly refined and high in omega-6 fats.' },

  // ---- Flours and sugars ----
  { id: 'maida', level: 'warn', name: 'Refined wheat flour (maida)', match: /maida|refined wheat flour|refined flour|wheat flour \(maida\)/i,
    why: 'Fibre and most nutrients are stripped out; spikes blood sugar quickly.' },
  { id: 'hfcs', level: 'bad', name: 'High fructose / corn syrup', match: /high fructose|corn syrup|glucose[- ]fructose|fructose syrup/i,
    why: 'Concentrated liquid sugar linked to fatty liver and weight gain.' },
  { id: 'invert', level: 'warn', name: 'Invert sugar / liquid glucose', match: /invert (sugar|syrup)|liquid glucose|glucose syrup|dextrose|sugar syrup/i,
    why: 'Added sugar under another name.' },
  { id: 'malto', level: 'warn', name: 'Maltodextrin', match: /maltodextrin/i,
    why: 'Highly processed starch that raises blood sugar faster than table sugar.' },
  { id: 'sugar', level: 'warn', name: 'Added sugar', match: /(^|[^a-z])(sugar|sucrose|cane sugar)([^a-z]|$)/i,
    why: 'Added sugar. Check how high it is on the label: see the nutrition section.' },

  // ---- Flavours ----
  { id: 'msg', level: 'warn', name: 'Flavour enhancer (MSG and family)', match: /monosodium glutamate|\bmsg\b|flavou?r enhancer/i,
    why: 'Makes food taste moreish so it is easy to overeat. Some people get headaches from it.' },
  { id: 'hvp', level: 'warn', name: 'Hydrolysed protein', match: /hydroly[sz]ed (vegetable |groundnut |soy |plant )?protein|yeast extract/i,
    why: 'A natural source of glutamate, used like MSG.' },
  { id: 'artificial-flavour', level: 'warn', name: 'Artificial flavouring', match: /artificial flavou?r|nature[- ]identical flavou?r|flavou?ring substances/i,
    why: 'Lab-made flavours: a sign of an ultra-processed product.' },

  // ---- Sweeteners ----
  { id: 'sweetener', level: 'bad', name: 'Artificial sweetener', match: /aspartame|acesulfame|sucralose|saccharin|cyclamate|neotame|artificial sweetener/i,
    why: 'Recent studies link some sweeteners to gut and heart issues; WHO advises against using them for weight control.' },

  // ---- Colours ----
  { id: 'synthetic-colour', level: 'bad', name: 'Synthetic colour', match: /tartrazine|sunset yellow|allura red|ponceau|carmoisine|erythrosine|brilliant blue|indigo carmine|fast green|synthetic (food )?colou?r|artificial colou?r/i,
    why: 'Coal-tar dyes; several are linked to hyperactivity in children and are restricted in Europe.' },
  { id: 'caramel', level: 'warn', name: 'Caramel colour', match: /caramel colou?r|caramel \(?150/i,
    why: 'Types III and IV (150c, 150d) can contain 4-MEI, a possible carcinogen.' },

  // ---- Preservatives and others ----
  { id: 'benzoate', level: 'warn', name: 'Sodium benzoate', match: /benzoate/i,
    why: 'Can form benzene (a carcinogen) when mixed with vitamin C in drinks.' },
  { id: 'nitrite', level: 'bad', name: 'Nitrite / nitrate', match: /nitrite|nitrate/i,
    why: 'Used in processed meat; forms nitrosamines linked to bowel cancer.' },
  { id: 'tbhq', level: 'bad', name: 'TBHQ / BHA / BHT', match: /tbhq|tert[- ]?butyl|\bbha\b|\bbht\b|butylated hydroxy/i,
    why: 'Petroleum-based antioxidants used to stop oils going rancid; under review for health effects.' },
  { id: 'carrageenan', level: 'warn', name: 'Carrageenan', match: /carrageenan/i,
    why: 'Thickener linked to gut inflammation in animal studies.' },
  { id: 'emulsifier-synthetic', level: 'warn', name: 'Synthetic emulsifier', match: /polysorbate|carboxymethyl|mono- ?and di-?glycerides|diacetyl tartaric/i,
    why: 'Some emulsifiers disrupt gut bacteria in studies.' },
  { id: 'phosphate', level: 'warn', name: 'Added phosphates', match: /phosphate/i,
    why: 'Too much added phosphate is a concern for kidney and heart health.' },
  { id: 'titanium', level: 'bad', name: 'Titanium dioxide', match: /titanium dioxide/i,
    why: 'Banned as a food additive in the EU since 2022 over DNA damage concerns.' },

  // ---- Good stuff ----
  { id: 'wholegrain', level: 'good', name: 'Whole grain', match: /whole ?wheat|whole ?grain|atta(?! maida)|oats|rolled oats|brown rice|ragi|finger millet|jowar|sorghum|bajra|pearl millet|millet|quinoa|barley|dalia/i,
    why: 'Keeps the fibre and nutrients of the grain.' },
  { id: 'nuts-seeds', level: 'good', name: 'Nuts and seeds', match: /almond|cashew|walnut|pistachio|peanut|groundnut(?! protein| oil)|flax|chia|pumpkin seed|sunflower seed|sesame|til/i,
    why: 'Healthy fats, protein and minerals.' },
  { id: 'pulses', level: 'good', name: 'Pulses', match: /chana|chickpea|moong|masoor|lentil|dal\b|rajma|bengal gram|besan/i,
    why: 'Good protein and fibre.' },
  { id: 'good-fat', level: 'good', name: 'Traditional fat', match: /cold[- ]pressed|ghee|mustard oil|groundnut oil|coconut oil|olive oil/i,
    why: 'Less processed fat. Fine in moderate amounts.' },
  { id: 'natural-sweet', level: 'good', name: 'Natural sweetener', match: /jaggery|dates|khajur/i,
    why: 'Less refined than white sugar, but it is still sugar.' },
];

// INS / E-number additives commonly printed on Indian labels as numbers, e.g. "Thickener (412)".
// level: bad | warn | ok
export const ADDITIVES = {
  '102': ['Tartrazine (yellow dye)', 'bad'], '104': ['Quinoline yellow', 'bad'], '110': ['Sunset yellow (dye)', 'bad'],
  '122': ['Carmoisine (red dye)', 'bad'], '123': ['Amaranth (red dye)', 'bad'], '124': ['Ponceau 4R (red dye)', 'bad'],
  '127': ['Erythrosine / Red No. 3', 'bad'], '129': ['Allura red (dye)', 'bad'], '132': ['Indigo carmine (dye)', 'bad'],
  '133': ['Brilliant blue (dye)', 'bad'], '143': ['Fast green (dye)', 'bad'],
  '150a': ['Plain caramel colour', 'ok'], '150b': ['Caustic sulphite caramel', 'warn'],
  '150c': ['Ammonia caramel colour', 'warn'], '150d': ['Sulphite ammonia caramel colour', 'warn'],
  '160a': ['Beta-carotene (colour)', 'ok'], '160b': ['Annatto (colour)', 'ok'], '160c': ['Paprika extract', 'ok'],
  '171': ['Titanium dioxide', 'bad'],
  '200': ['Sorbic acid', 'ok'], '202': ['Potassium sorbate', 'ok'],
  '210': ['Benzoic acid', 'warn'], '211': ['Sodium benzoate', 'warn'],
  '220': ['Sulphur dioxide', 'warn'], '223': ['Sodium metabisulphite', 'warn'], '224': ['Potassium metabisulphite', 'warn'],
  '249': ['Potassium nitrite', 'bad'], '250': ['Sodium nitrite', 'bad'], '251': ['Sodium nitrate', 'bad'], '252': ['Potassium nitrate', 'bad'],
  '270': ['Lactic acid', 'ok'], '296': ['Malic acid', 'ok'], '300': ['Vitamin C', 'ok'], '306': ['Vitamin E', 'ok'],
  '319': ['TBHQ', 'bad'], '320': ['BHA', 'bad'], '321': ['BHT', 'bad'],
  '322': ['Lecithin', 'ok'], '330': ['Citric acid', 'ok'], '331': ['Sodium citrate', 'ok'],
  '338': ['Phosphoric acid', 'warn'], '339': ['Sodium phosphate', 'warn'], '340': ['Potassium phosphate', 'warn'], '341': ['Calcium phosphate', 'ok'],
  '407': ['Carrageenan', 'warn'], '410': ['Locust bean gum', 'ok'], '412': ['Guar gum', 'ok'], '414': ['Gum arabic', 'ok'],
  '415': ['Xanthan gum', 'ok'], '440': ['Pectin', 'ok'],
  '433': ['Polysorbate 80', 'warn'], '450': ['Diphosphates', 'warn'], '451': ['Triphosphates', 'warn'], '452': ['Polyphosphates', 'warn'],
  '460': ['Cellulose', 'ok'], '466': ['Carboxymethyl cellulose', 'warn'],
  '471': ['Mono- and diglycerides', 'warn'], '472e': ['DATEM emulsifier', 'warn'], '476': ['PGPR emulsifier', 'warn'], '481': ['Sodium stearoyl lactylate', 'warn'],
  '500': ['Sodium carbonates (baking soda)', 'ok'], '501': ['Potassium carbonates', 'ok'], '503': ['Ammonium carbonates', 'ok'],
  '508': ['Potassium chloride', 'ok'], '551': ['Silicon dioxide', 'ok'],
  '620': ['Glutamic acid', 'warn'], '621': ['MSG (monosodium glutamate)', 'warn'], '627': ['Disodium guanylate', 'warn'],
  '631': ['Disodium inosinate', 'warn'], '635': ['Disodium ribonucleotides', 'warn'],
  '950': ['Acesulfame K (sweetener)', 'bad'], '951': ['Aspartame (sweetener)', 'bad'], '952': ['Cyclamate (sweetener)', 'bad'],
  '954': ['Saccharin (sweetener)', 'bad'], '955': ['Sucralose (sweetener)', 'bad'], '960': ['Stevia', 'ok'],
  '965': ['Maltitol', 'warn'], '967': ['Xylitol', 'ok'],
  '1422': ['Modified starch', 'ok'], '1442': ['Modified starch', 'ok'],
};

// Ingredients that clash with a diet choice
export const DIET_RULES = {
  vegetarian: /gelatin|chicken|mutton|meat|beef|pork|fish|prawn|shrimp|egg(?!plant)|anchov|lard|carmine|cochineal|\b120\b|tallow|animal (fat|rennet)/i,
  vegan: /gelatin|chicken|mutton|meat|beef|pork|fish|prawn|shrimp|egg(?!plant)|lard|carmine|\b120\b|milk|ghee|butter|cream|cheese|paneer|curd|whey|casein|lactose|honey|yoghurt|yogurt|khoa|mawa/i,
  jain: /gelatin|chicken|mutton|meat|beef|pork|fish|prawn|egg(?!plant)|onion|garlic|potato|carrot|beetroot|radish|(?<!dry |dried |dry-)ginger(?! powder)|honey/i,
};

export const ALLERGENS = {
  milk: { label: 'Milk', match: /milk|ghee|butter|cream|cheese|paneer|whey|casein|lactose|khoa|curd/i },
  peanuts: { label: 'Peanuts', match: /peanut|groundnut/i },
  treenuts: { label: 'Tree nuts', match: /almond|cashew|walnut|pistachio|hazelnut|pecan|macadamia|\bnuts?\b/i },
  gluten: { label: 'Gluten', match: /wheat|maida|atta|gluten|barley|rye|semolina|suji|sooji|rava|oats/i },
  soy: { label: 'Soy', match: /\bsoy|soya/i },
  sesame: { label: 'Sesame', match: /sesame|\btil\b/i },
  mustard: { label: 'Mustard', match: /mustard/i },
  egg: { label: 'Egg', match: /\begg/i },
};
