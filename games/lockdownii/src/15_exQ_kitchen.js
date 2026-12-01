/* ==========================================================================
   SECTION 41: RELEASE 2.1 - THE POD KITCHEN
   - The noodle aisle: fifty flavours of ramen soup at the commissary, each
     tagged (spicy, seafood, cheesy, meaty). Every flavour counts as a soup
     for rent, bets and trades. First taste of each one is remembered.
   - Twenty-three more commissary goods, and six extras that come on chow
     trays (bread, butter, sugar, an apple, milk, jelly).
   - A cookbook of one hundred more recipes in eight chapters: spreads,
     burritos and wraps, bowls, chips and snacks, cakes and sweets, drinks,
     breakfast, sauces and sides, and feasts. Some ask for a particular
     flavour, some for any spicy (or seafood, cheesy, meaty) soup.
   - The cook menu shows what you can make right now first, then the whole
     cookbook by chapter with what each recipe is missing.
   - Traders buy any dish you cook. Feats for flavours tasted and recipes made.
   ========================================================================== */
const RAMEN_FLAVORS = ('chicken:Chicken:m|beef:Beef:m|shrimp:Shrimp:f|pork:Pork:m|chili:Chili:s|oriental:Oriental:|pchicken:Picante Chicken:s|pbeef:Picante Beef:sm|limeshrimp:Lime Shrimp:f|hschicken:Hot & Spicy Chicken:s|' +
  'hsbeef:Hot & Spicy Beef:sm|creamy:Creamy Chicken:c|mushroom:Mushroom:|veg:Vegetable:|soy:Soy Sauce:|roastchicken:Roast Chicken:m|roastbeef:Roast Beef:m|cajun:Cajun Shrimp:sf|chililime:Spicy Chili Lime:s|habanero:Habanero Lime:s|' +
  'jalapeno:Jalapeno Cheddar:sc|cheddar:Cheddar Cheese:c|herb:Butter & Herb:|garlic:Garlic Butter:|teriyaki:Teriyaki:|sesame:Sesame:|kimchi:Kimchi:sP|miso:Miso:P|curry:Curry:sP|tomyum:Tom Yum:sfP|' +
  'lemongrass:Lemongrass Chicken:|pepperbeef:Black Pepper Beef:m|bbq:Smoky BBQ:|honeybbq:Honey BBQ:|buffalo:Buffalo:s|ranch:Ranch:|chilicheese:Chili Cheese:sc|tomato:Tomato:|sweetsour:Sweet & Sour:|ginger:Ginger Scallion:|' +
  'fivespice:Five Spice:|seafood:Seafood:f|crab:Crab:fP|clam:Clam Chowder:fP|dragon:Fire Dragon:sP|ghost:Ghost Pepper:sP|bacon:Bacon:mP|gravy:Sausage Gravy:mP|turkey:Turkey & Stuffing:mP|pizza:Pizza:cP').split('|').map(s => { const [id, n, f] = s.split(':'); return { id: 'rf_' + id, n, tags: { spicy: f.includes('s'), seafood: f.includes('f'), cheesy: f.includes('c'), meaty: f.includes('m') }, premium: f.includes('P') }; });
const FLAVOR_NOTES = ['Salty, in a good way.', 'Tastes like somebody\'s kitchen.', 'Not what the packet promised. Better.', 'You will be thinking about this one.', 'Mostly salt, a little hope.', 'Your eyes water.', 'Comfort in a foil sachet.'];
for (const f of RAMEN_FLAVORS) PODI[f.id] = { n: f.n + ' ramen', v: f.premium ? 2 : 1, $: f.premium ? 2 : 1, food: f.premium ? 10 : 8, mood: f.tags.spicy ? 2 : 1, fam: 'ramen', tags: f.tags };
PODI.ramen.n = 'Ramen soup (plain)'; PODI.ramen.fam = 'ramen'; PODI.ramen.tags = {};
Object.assign(PODI, {
  tuna: { n: 'Tuna pouch', v: 3, $: 3, food: 12 }, mackerel: { n: 'Mackerel pouch', v: 3, $: 3, food: 12 }, refried: { n: 'Refried beans', v: 2, $: 2, food: 10 }, rice: { n: 'Instant rice', v: 2, $: 2, food: 10 },
  crackers: { n: 'Crackers', v: 1, $: 1, food: 5 }, pickle: { n: 'Dill pickle', v: 1, $: 1, food: 3, mood: 1 }, fire: { n: 'Hot fries', v: 2, $: 2, food: 6, mood: 2 }, rinds: { n: 'Pork rinds', v: 2, $: 2, food: 6 },
  jerky: { n: 'Beef jerky', v: 3, $: 3, food: 10 }, oatmeal: { n: 'Oatmeal packet', v: 1, $: 1, food: 8 }, creamer: { n: 'Coffee creamer', v: 1, $: 1 }, drinkmix: { n: 'Drink mix', v: 1, $: 1, mood: 2 },
  hardcandy: { n: 'Hard candy', v: 1, $: 1, mood: 2 }, cookies: { n: 'Cookies', v: 2, $: 2, food: 6, mood: 4 }, nacho: { n: 'Nacho chips', v: 2, $: 2, food: 6 }, salsa: { n: 'Salsa', v: 2, $: 2 },
  mayo: { n: 'Mayo packets', v: 1, $: 1 }, mustard: { n: 'Mustard packets', v: 1, $: 1 }, vienna: { n: 'Vienna sausages', v: 2, $: 2, food: 10 }, peanuts: { n: 'Peanuts', v: 1, $: 1, food: 5 },
  cereal: { n: 'Cereal', v: 2, $: 2, food: 8 }, chocolate: { n: 'Chocolate bar', v: 2, $: 2, food: 4, mood: 5 }, tea: { n: 'Tea bags', v: 1, $: 1, mood: 2 },
  bread: { n: 'Bread (from chow)', v: 1, food: 6 }, butter: { n: 'Butter pat (from chow)', v: 1 }, sugar: { n: 'Sugar packets (from chow)', v: 1, mood: 1 }, apple: { n: 'Apple (from chow)', v: 1, food: 6 },
  milk: { n: 'Milk carton (from chow)', v: 1, food: 4 }, jelly: { n: 'Jelly packet (from chow)', v: 1, mood: 1 }
});
const SHOP_AISLES = [
  { n: 'Noodle aisle', d: 'Fifty flavours. Every one of them is a soup.', items: ['ramen'].concat(RAMEN_FLAVORS.map(f => f.id)) },
  { n: 'Meat, fish and staples', d: 'Protein and the things that hold a meal together.', items: ['sausage', 'tuna', 'mackerel', 'vienna', 'jerky', 'refried', 'rice', 'tortilla', 'cheese', 'pb', 'oatmeal', 'cereal'] },
  { n: 'Chips and snacks', d: 'Crunch, salt and heat.', items: ['chips', 'fire', 'nacho', 'rinds', 'crackers', 'peanuts', 'pickle'] },
  { n: 'Sweets', d: 'Morale, in a wrapper.', items: ['honeybun', 'candy', 'chocolate', 'cookies', 'hardcandy'] },
  { n: 'Drinks and sauces', d: 'Coffee, creamer, drink mix and every sauce on the list.', items: ['coffee', 'creamer', 'tea', 'drinkmix', 'hotsauce', 'salsa', 'mayo', 'mustard'] },
  { n: 'Paper and hygiene', d: 'Stamps, paper and soap.', items: ['stamps', 'paper', 'soap'] }
];
for (const a of SHOP_AISLES) for (const k of a.items) if (POD_SHOP.indexOf(k) < 0) POD_SHOP.push(k);
/* the cookbook: chapter | name | ingredients (key:n, or @any/@spicy/@seafood/@cheesy/@meaty for soups) | hot | food | mood | value | method */
const COOKBOOK = `
Spreads|Fire Spread|@spicy:2 fire sausage|1|62|16|13|Two hot soups, crushed hot fries, sausage cut small. Sweat it out.
Spreads|Seafood Spread|@seafood:2 tuna crackers|1|60|14|13|Shrimp soups and a tuna pouch, crackers crushed on top.
Spreads|Cheesy Spread|@cheesy:2 cheese nacho|1|58|18|13|Two cheese soups, a whole squeeze of cheese, nachos folded in.
Spreads|Meat Lover's Spread|@meaty:2 sausage jerky vienna|1|72|18|16|Every meat on the list, and then some.
Spreads|Garden Spread|@any:2 pickle salsa|1|50|12|10|The closest thing to vegetables on the pod.
Spreads|Holiday Spread|rf_turkey @any sausage chips|1|66|24|15|Turkey and stuffing soup, the way somebody's grandmother would not make it.
Spreads|Chili Spread|rf_chili:2 refried cheese|1|68|16|14|Chili soups thickened with beans, cheese on top.
Spreads|Breakfast Spread|@any sausage bread butter|1|58|14|11|Soup, sausage, and a pat of butter melted through.
Spreads|Tuna Melt Spread|@any:2 tuna cheese|1|62|14|13|Tuna stirred through, cheese melted over the lot.
Spreads|Mackerel Rice Spread|rice mackerel @spicy|1|64|12|13|Rice, mackerel and a hot soup. Strong. Popular.
Spreads|Kimchi Bowl Spread|rf_kimchi rice tuna|1|60|18|14|Kimchi soup over rice with tuna. Sour, hot, good.
Spreads|Big Table Spread|@any:4 chips:2 sausage cheese refried|1|95|30|30|A bag the size of a pillow. Feeds a table.
Burritos and wraps|Tuna Burrito|tortilla tuna mayo pickle|0|38|8|9|Tuna, mayo and a chopped pickle, rolled tight.
Burritos and wraps|Bean and Cheese Burrito|tortilla refried cheese|1|40|8|8|Warm the beans in the bag, roll with cheese.
Burritos and wraps|Chili Cheese Burrito|tortilla rf_chili cheese|1|44|10|9|Chili noodles and cheese in a tortilla.
Burritos and wraps|Mackerel Wrap|tortilla mackerel rice @spicy|1|52|10|11|Fish, rice and hot noodles. Do not breathe on anyone.
Burritos and wraps|Sausage Breakfast Wrap|tortilla sausage cheese|1|40|8|8|Morning in a tortilla.
Burritos and wraps|Pizza Burrito|tortilla rf_pizza sausage cheese|1|48|14|11|Pizza soup, sausage and cheese. Pizza, in spirit.
Burritos and wraps|Crunch Wrap|tortilla nacho refried salsa|1|44|12|10|Nachos inside for the crunch.
Burritos and wraps|Pork Rind Taco|tortilla rinds salsa cheese|0|36|10|9|Rinds, salsa and cheese. Loud to eat.
Burritos and wraps|Vienna Roll-up|tortilla vienna mustard|0|36|6|7|Little sausages and mustard in a roll.
Burritos and wraps|Jerky Wrap|tortilla jerky cheese hotsauce|0|40|10|10|Jerky softened in the cheese, hot sauce on top.
Burritos and wraps|Rice Burrito|tortilla rice refried hotsauce|1|46|8|9|Rice and beans. Honest food.
Burritos and wraps|Seafood Burrito|tortilla @seafood tuna|1|46|10|10|Shrimp noodles and tuna. Smells like the sea, sort of.
Bowls|Hot Pot|@spicy:2 vienna rice|1|60|14|12|Two hot soups over rice, sausages floating.
Bowls|Miso Tuna Bowl|rf_miso tuna|1|40|12|9|Miso soup with tuna flaked in.
Bowls|Curry Rice|rf_curry rice|1|42|12|9|Curry soup poured over rice.
Bowls|Tom Yum Shrimp|rf_tomyum @seafood|1|40|14|9|Hot, sour, a little like a holiday.
Bowls|Chicken and Rice|rf_chicken rice|1|40|8|7|What everyone's mother made when they were sick.
Bowls|Pod Pho|rf_beef pickle hotsauce|1|30|10|6|Beef soup, pickle slices, hot sauce. Close your eyes.
Bowls|Chowder Bowl|rf_clam crackers|1|30|10|6|Clam chowder soup with crackers crumbled in.
Bowls|Cheesy Noodles|@any cheese|1|28|8|5|Soup, drained, with cheese. The basics.
Bowls|Garlic Butter Noodles|rf_garlic butter|1|26|10|5|Garlic butter soup and a real pat of butter.
Bowls|Bacon Mac|rf_bacon cheese|1|32|12|7|Bacon soup and cheese. Close enough to mac and cheese.
Bowls|Ramen Carbonara|@any sausage cheese milk|1|38|12|8|Milk, cheese and sausage stirred into the noodles.
Bowls|Fire Dragon Challenge|rf_dragon rf_ghost hotsauce|1|30|25|12|The two hottest soups and a whole hot sauce. People will watch.
Bowls|Teriyaki Rice Bowl|rf_teriyaki rice vienna|1|46|12|10|Teriyaki noodles over rice with sausages.
Bowls|Crab Rangoon Bowl|rf_crab cheese crackers|1|34|14|8|Crab soup, cheese and crackers. Fancy.
Bowls|Sweet and Sour Pork|rf_sweetsour rf_pork|1|34|10|7|Two soups, one sweet, one savoury.
Bowls|Buffalo Ranch Noodles|rf_buffalo rf_ranch|1|34|12|7|The wings, without the wings.
Chips and snacks|Chili Cheese Nachos|nacho cheese refried|1|36|12|8|Beans and cheese over a bag of nachos.
Chips and snacks|Hot Fry Pickle|pickle fire|0|12|10|4|A pickle stuffed with hot fries. Everyone has an opinion.
Chips and snacks|Pickle Pop|pickle drinkmix|0|6|10|4|A pickle soaked in drink mix. Do not knock it.
Chips and snacks|Tuna Crackers|tuna crackers mayo|0|22|6|6|Tuna salad on crackers.
Chips and snacks|Nacho Supreme|nacho tuna salsa cheese|1|40|14|10|Everything on the nachos.
Chips and snacks|Pork Rind Nachos|rinds cheese salsa|0|22|10|6|Rinds instead of chips. Salty.
Chips and snacks|Trail Mix|peanuts candy cereal|0|20|8|5|Peanuts, cereal and a broken candy bar in a bag.
Chips and snacks|Ramen Crunch|@any hotsauce|0|10|6|3|Dry noodles, crushed, with hot sauce. A snack.
Chips and snacks|Jerky and Cheese|jerky cheese crackers|0|26|8|7|A board, of sorts.
Chips and snacks|Vienna Bites|vienna mustard crackers|0|22|6|5|Little sausages on crackers with mustard.
Chips and snacks|Mustard Pickle Chips|chips mustard pickle|0|14|6|4|Chips, mustard, pickle. Sharp.
Chips and snacks|Salsa Rice|rice salsa|1|20|6|4|Rice with salsa stirred through.
Cakes and sweets|Cookie Cake|cookies:2 pb|0|20|18|8|Crushed cookies pressed into a cake, peanut butter icing.
Cakes and sweets|Cereal Bars|cereal pb sugar|0|20|12|6|Cereal, peanut butter and sugar, pressed and cut.
Cakes and sweets|Peanut Butter Cups|pb candy:2|0|14|16|6|Melted candy, peanut butter, set in a cup.
Cakes and sweets|Pod Cheesecake|cookies creamer drinkmix|0|16|18|7|Cookie crust, creamer whipped with drink mix. Do not ask how.
Cakes and sweets|Candy Pudding|hardcandy:2 creamer|1|8|12|4|Candy melted into creamer and left to set.
Cakes and sweets|Oatmeal Cookies|oatmeal pb sugar|0|18|12|5|Oatmeal, peanut butter and sugar, pressed flat.
Cakes and sweets|Honey Bun Sandwich|honeybun pb jelly|0|18|14|5|A honey bun split and filled.
Cakes and sweets|Birthday Cake|honeybun:2 cookies candy creamer|0|30|35|15|For a birthday, or a release date, or a Tuesday.
Cakes and sweets|Chocolate Pie|cookies chocolate creamer|0|20|24|8|Cookie crust, melted chocolate, creamer on top.
Cakes and sweets|Apple Crumble|apple oatmeal sugar|1|20|16|6|Apple from chow, oatmeal crumble, sugar.
Cakes and sweets|Jelly Roll|bread jelly sugar|0|12|10|3|Bread rolled flat with jelly.
Cakes and sweets|Sweet Rice|rice sugar milk|1|20|12|5|Rice pudding, the long way.
Cakes and sweets|Crispy Squares|cereal hardcandy:2|1|14|12|4|Cereal stuck together with melted candy.
Cakes and sweets|Cinnamon Toast|bread butter sugar|1|10|10|3|Bread, butter and sugar on a hot cup lid.
Cakes and sweets|Peanut Brittle|peanuts hardcandy:2|1|10|14|4|Peanuts set in melted candy. Mind your teeth.
Cakes and sweets|Chocolate Peanut Clusters|chocolate peanuts|0|12|16|5|Chocolate and peanuts in little piles.
Drinks|Mocha|coffee chocolate creamer|1|0|20|7|Coffee, chocolate and creamer. A small luxury.
Drinks|Hot Chocolate|chocolate creamer|1|4|16|5|Chocolate melted into hot creamer.
Drinks|Iced Coffee|coffee creamer sugar|0|0|14|6|Cold coffee, sweet and pale.
Drinks|Jailhouse Latte|coffee milk sugar|1|2|16|6|Coffee with milk from chow, shaken to foam.
Drinks|Fruit Punch|drinkmix sugar|0|0|8|2|Sweet and very red.
Drinks|Spicy Broth|@spicy hotsauce|1|8|8|3|Just the broth, with extra heat. Clears the head.
Drinks|Peanut Butter Shake|pb milk sugar|0|12|12|5|Shaken in a bottle until your arm hurts.
Drinks|Candy Tea|hardcandy:2 tea|1|0|10|3|Tea sweetened with melted candy.
Drinks|Breakfast Shake|oatmeal milk sugar|0|14|8|4|Oatmeal and milk, shaken.
Drinks|Lemon Drop|hardcandy drinkmix|0|0|8|2|Candy and drink mix, cold.
Breakfast|Peanut Butter Oatmeal|oatmeal pb|1|24|8|4|Oatmeal with a spoon of peanut butter.
Breakfast|Sweet Oatmeal|oatmeal sugar milk|1|24|8|4|Oatmeal the way it should be.
Breakfast|Biscuits and Gravy|rf_gravy bread|1|26|10|5|Sausage gravy soup over bread. Southern, nearly.
Breakfast|Toast and Jelly|bread jelly butter|0|12|8|3|Breakfast, with jelly.
Breakfast|Morning Bowl|rice sausage cheese|1|36|8|7|Rice, sausage and cheese. Lasts till lunch.
Breakfast|Cereal and Milk|cereal milk|0|16|6|4|The simplest thing on the pod.
Breakfast|Honey Bun French Toast|honeybun milk butter|1|20|14|5|Soaked in milk, warmed with butter.
Breakfast|Apple Oats|oatmeal apple|1|22|8|4|Oatmeal with an apple cut in.
Sauces and sides|Hot Sauce Mayo|hotsauce mayo|0|0|4|3|Mix it in a bag. Goes on everything.
Sauces and sides|Nacho Cheese Sauce|cheese creamer|1|6|6|4|Creamer makes it pour.
Sauces and sides|Pickle Salsa|pickle salsa|0|4|4|3|Salsa with pickle for crunch.
Sauces and sides|Garlic Butter|butter rf_garlic|1|8|6|3|The garlic packet and a pat of butter. For the noodles you save.
Sauces and sides|Pickle Relish|pickle mustard|0|3|3|2|Chopped pickle and mustard.
Sauces and sides|Chili Paste|rf_chili hotsauce|0|6|6|3|The chili packet and hot sauce, cooked down.
Sauces and sides|Peanut Sauce|pb hotsauce sugar|0|6|6|4|Peanut butter, hot sauce, sugar.
Sauces and sides|BBQ Sauce|rf_bbq hotsauce sugar|0|6|6|4|BBQ packet, hot sauce, sugar, a lot of stirring.
Feasts|Pod Pizza|tortilla rf_pizza cheese sausage salsa|1|60|24|16|A tortilla crust, sauce, cheese, sausage. Cut with an ID card.
Feasts|Chow Mein|rf_soy vienna pickle|1|40|12|9|Soy noodles fried dry, sausages and pickle.
Feasts|Ramen Burger|@any:2 jerky cheese bread|1|56|18|14|Two soups pressed into buns, jerky and cheese in the middle.
Feasts|Fried Rice|rice rf_soy sausage|1|46|12|10|Rice and soy soup, dry-fried with sausage.
Feasts|Ramen Lasagna|@any:3 cheese:2 sausage salsa|1|80|26|20|Layers of noodles, cheese and sausage in a bag.
Feasts|Release Day Feast|@any:3 sausage tuna cheese chips cookies|1|100|40|30|Everything you have. Somebody is going home.`.trim().split('\n').map((line, i) => {
  const [cat, n, ing, hot, food, mood, v, d] = line.split('|'), id = 'ck' + i, need = {};
  for (const t of ing.split(' ')) { const [k, c] = t.split(':'); need[k] = (need[k] || 0) + (c ? +c : 1); }
  return { id, cat, n, need, hot: hot === '1', food: +food, mood: +mood, v: +v, d };
});
for (const r of COOKBOOK) PODI[r.id] = { n: r.n, v: r.v, food: r.food, mood: r.mood, dish: 1, d: r.d };
Object.assign(FUN_FEATS, {
  k_taste10: { n: 'Noodle Curious', d: 'Taste ten flavours of ramen.' }, k_taste25: { n: 'Noodle Scholar', d: 'Taste twenty-five flavours of ramen.' }, k_taste50: { n: 'All Fifty', d: 'Taste every flavour of ramen.' },
  k_cook10: { n: 'Pod Cook', d: 'Cook ten different recipes.' }, k_cook30: { n: 'Pod Chef', d: 'Cook thirty different recipes.' }, k_cook100: { n: 'The Whole Cookbook', d: 'Cook every recipe in the pod cookbook.' }, k_dragon: { n: 'Fire Breather', d: 'Eat the Fire Dragon Challenge.' }
});
const Kitchen = {
  isTok: k => k[0] === '@',
  match(k, tok) { const p = PODI[k]; if (!p || p.fam !== 'ramen') return false; if (tok === '@any') return true; return !!(p.tags && p.tags[tok.slice(1)]); },
  count(inv, tok) { if (!this.isTok(tok)) return podN(inv, tok); return Object.keys(inv).filter(k => this.match(k, tok)).reduce((a, k) => a + num(inv[k]), 0); },
  /* specific needs first, then soup families, so a recipe never eats the flavour another part of it needs */
  plan(inv, need0) {
    const need = {}; for (const k in need0) { const q = k === 'ramen' ? '@any' : k; need[q] = (need[q] || 0) + need0[k]; }
    const left = Object.assign({}, inv), use = {}, keys = Object.keys(need).sort((a, b) => (this.isTok(a) ? 1 : 0) - (this.isTok(b) ? 1 : 0) || (a === '@any' ? 1 : 0) - (b === '@any' ? 1 : 0));
    for (const k of keys) {
      let n = need[k];
      if (!this.isTok(k)) { if (num(left[k]) < n) return null; left[k] -= n; use[k] = (use[k] || 0) + n; continue; }
      const cand = Object.keys(left).filter(q => num(left[q]) > 0 && this.match(q, k)).sort((a, b) => num(PODI[a].$) - num(PODI[b].$));
      for (const q of cand) { const t = Math.min(n, left[q]); left[q] -= t; use[q] = (use[q] || 0) + t; n -= t; if (!n) break; }
      if (n) return null;
    }
    return use;
  },
  missing(inv, need) { const out = []; for (const k in need) { const have = this.count(inv, k); if (have < need[k]) out.push((need[k] - have) + ' ' + this.name(k)); } return out; },
  name(k) { return k === '@any' ? 'soup' : this.isTok(k) ? k.slice(1) + ' soup' : PODI[k] ? PODI[k].n.toLowerCase().replace(/ \(from chow\)/, '') : k; },
  needText(need) { return Object.keys(need).map(k => (need[k] > 1 ? need[k] + ' ' : '') + this.name(k)).join(' + '); },
  tray(meal) { return { Breakfast: ['bread', 'butter', 'sugar', 'milk', 'jelly'], Lunch: ['bread', 'apple', 'mustard', 'mayo'], Dinner: ['bread', 'butter', 'apple', 'sugar'] }[meal] || ['bread']; }
};

(function () {
  const P = PodScene.prototype;
  // ---- the commissary, by aisle
  P.shop = (function (old) {
    return function () {
      const st = this.st, ck = podClock(st);
      if (st.flags.noshop === ck.day) return Game.note('"Not today. You got written up." The shutter stays down for you.', 3.5);
      if (this.phase().id !== 'open') return Fun.pop('The shutter is down.');
      const b0 = st.books, row = k => ({ label: PODI[k].n, right: '$' + PODI[k].$, sub: (PODI[k].tags ? ['spicy', 'seafood', 'cheesy', 'meaty'].filter(t => PODI[k].tags[t]).join(', ') + (PODI[k].tags && Object.values(PODI[k].tags).some(Boolean) ? '  ·  ' : '') : '') + 'In your pockets: ' + podN(st.inv, k) + (Fun.d.tasted && Fun.d.tasted[k] ? '' : PODI[k].fam ? '  ·  not tasted yet' : ''), dis: st.books < PODI[k].$ ? 'Not enough on your books. Call home, or mop.' : false, act: () => { st.books -= PODI[k].$; podAdd(st.inv, k, 1); Snd.sfx('can'); } });
      const aisle = a => { Game.push(podMenu(a.n, () => a.items.filter(k => PODI[k]).map(row), { w: 520, vis: 10, right: () => 'Books: $' + st.books, text: a.d })); };
      const m = podMenu('Commissary', () => SHOP_AISLES.map(a => ({ label: a.n, right: a.items.length + '', sub: a.d, act: () => aisle(a) })), { right: () => 'Books: $' + st.books, text: st.books ? null : 'Your books are empty. Call home once a day, or ask the desk CO for work.' });
      const c = m.close; m.close = function () { const spent = b0 - st.books; if (spent > 0) { st.flags.spent = num(st.flags.spent) + spent; Fun.pop('SPENT $' + spent); if (st.flags.spent >= 20) Fun.feat('p_spree'); } return c.apply(this, arguments); };
      Game.push(m); void old;
    };
  })(P.shop);
  // ---- cooking: what you can make now, then the cookbook by chapter
  P.cookMenu = function () {
    const st = this.st, sting = podN(st.inv, 'stinger') > 0, all = POD_RECIPES.map(r => ({ id: r.id, cat: 'House specials', n: PODI[r.id].n, need: r.need, hot: r.hot, d: r.d })).concat(COOKBOOK);
    const heat = r => !r.hot || sting || podN(st.inv, 'hotwater') > 0, made = Fun.d.cooked || {};
    const cook = r => { Game.ov.length = 0; const use = Kitchen.plan(st.inv, r.need); if (!use) return; for (const k in use) podAdd(st.inv, k, -use[k]); if (r.hot && !sting) podAdd(st.inv, 'hotwater', -1); this.cook = { r: { id: r.id, d: r.d }, p: 0, need: r.hot ? (sting ? 1.4 : 3) : 2, stinger: r.hot && sting }; Game.note(r.d + '  (Hold [E].)', 6); };
    const row = r => { const miss = Kitchen.missing(st.inv, r.need), ok = !miss.length && heat(r); return { label: r.n + (made[r.id] ? '' : '  ·  new'), sub: Kitchen.needText(r.need) + (r.hot ? (sting ? '  ·  stinger' : '  ·  hot water') : '  ·  no heat'), dis: miss.length ? 'Missing ' + miss.join(', ') + '.' : !heat(r) ? 'You need a cup of hot water (tier 1 tap) or a stinger.' : false, right: ok ? 'READY' : '', act: () => cook(r) }; };
    const rows = () => {
      const ready = all.filter(r => !Kitchen.missing(st.inv, r.need).length && heat(r)), out = [{ head: 'READY TO COOK (' + ready.length + ')' }];
      if (!ready.length) out.push({ label: 'Nothing yet. Browse the cookbook below.', act: () => {} });
      for (const r of ready) out.push(row(r));
      const cats = []; for (const r of all) if (cats.indexOf(r.cat) < 0) cats.push(r.cat);
      for (const c of cats) { const rs = all.filter(r => r.cat === c); out.push({ label: c, right: rs.filter(r => made[r.id]).length + ' / ' + rs.length + ' made', sub: 'Open this chapter of the cookbook.', act: () => Game.push(podMenu(c, () => all.filter(r => r.cat === c).map(row), { w: 560, vis: 10, text: sting ? 'The stinger hums in the cup.' : 'No stove. A bag, hot water, a towel and patience.' })) }); }
      return out;
    };
    Game.push(podMenu('Cook in your cell', rows, { w: 560, vis: 11, right: () => Object.keys(Fun.d.cooked || {}).length + ' of ' + all.length + ' made' }));
  };
  const ckd = P.cooked;
  P.cooked = function () {
    const id = this.cook && this.cook.r.id; ckd.call(this);
    if (!id) return; const d = Fun.d; d.cooked = d.cooked || {}; const first = !d.cooked[id]; d.cooked[id] = 1; const n = Object.keys(d.cooked).length;
    if (first && PODI[id]) Fun.pop('NEW RECIPE: ' + PODI[id].n.toUpperCase(), true);
    if (n >= 10) Fun.feat('k_cook10'); if (n >= 30) Fun.feat('k_cook30'); if (n >= COOKBOOK.length + POD_RECIPES.length) Fun.feat('k_cook100'); Save.write();
  };
  // ---- eating: dishes first, and the first taste of each flavour
  P.eatMenu = function () {
    const st = this.st, d = Fun.d;
    const rows = () => Object.keys(st.inv).filter(k => PODI[k] && (PODI[k].food || PODI[k].mood)).sort((a, b) => (PODI[b].dish ? 1 : 0) - (PODI[a].dish ? 1 : 0) || num(PODI[b].food) - num(PODI[a].food)).map(k => ({ label: PODI[k].n, right: 'x' + st.inv[k], sub: (PODI[k].food ? '+' + PODI[k].food + ' hunger ' : '') + (PODI[k].mood ? '+' + PODI[k].mood + ' mood' : '') + (PODI[k].fam && !(d.tasted && d.tasted[k]) ? '  ·  first taste' : ''), act: () => {
      podAdd(st.inv, k, -1); st.hunger = clamp(st.hunger + num(PODI[k].food), 0, 100); st.mood = clamp(st.mood + num(PODI[k].mood), 0, 100); Snd.sfx('sip');
      if (k === 'ck' + COOKBOOK.findIndex(r => r.n === 'Fire Dragon Challenge')) { Fun.feat('k_dragon'); st.respect += 2; }
      if (PODI[k].fam && k !== 'ramen') { d.tasted = d.tasted || {}; if (!d.tasted[k]) { d.tasted[k] = 1; st.mood = clamp(st.mood + 4, 0, 100); Fun.pop('FIRST TASTE: ' + PODI[k].n.toUpperCase() + '  ·  ' + FLAVOR_NOTES[Object.keys(d.tasted).length % FLAVOR_NOTES.length], true); const n = Object.keys(d.tasted).length; if (n >= 10) Fun.feat('k_taste10'); if (n >= 25) Fun.feat('k_taste25'); if (n >= 50) Fun.feat('k_taste50'); Save.write(); } }
    } }));
    Game.push(podMenu('Eat', rows, { w: 520, right: () => 'Hunger ' + Math.round(st.hunger) }));
  };
  // ---- people stock flavours, and traders buy any dish you made
  const en = P.enter;
  P.enter = function (p) {
    en.call(this, p); if (p.resume) return; const r = new RNG((this.st.seed ^ 0xf1a7) >>> 0);
    for (const n of this.st.people) { const plain = num(n.inv.ramen); if (plain > 2) { const keep = Math.ceil(plain / 3); n.inv.ramen = keep; for (let i = 0; i < plain - keep; i++) podAdd(n.inv, r.pick(RAMEN_FLAVORS).id, 1); } for (let i = 0; i < r.i(0, 3); i++) podAdd(n.inv, r.pick(SHOP_AISLES[1 + r.i(0, 3)].items), 1); }
  };
  const dl = podDeals;
  podDeals = function (st, n) {
    const d = dl(st, n); if (d._dish) return d; d._dish = true;
    const dishes = Object.keys(st.inv).filter(k => PODI[k] && PODI[k].dish && d.every(x => x.want !== k)), keen = n.type === 'trader' || n.role === 'quill' || n.crew === 'store';
    for (const k of dishes.slice(0, keen ? 4 : 1)) d.push({ give: 'ramen', gn: Math.max(1, Math.round(PODI[k].v * (keen ? 1.15 : 0.9))), want: k, wn: 1, buy: true });
    return d;
  };
})();
if (DEBUG) window.__kitchen = { Kitchen, COOKBOOK, RAMEN_FLAVORS, SHOP_AISLES };
