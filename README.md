# Fuel

A minimal calorie tracker that runs on your phone as a home-screen web app. You tell it your height, weight, age, goal and activity level. It gives you a daily calorie budget and shows how much you have left on a speedometer.

![Today screen](docs/screens/03-today.png)

## What it does

| Area | Features |
|---|---|
| **Today** | Speedometer of calories left, protein / carbs / fat bars, collapsible meals grouped by Breakfast / Lunch / Dinner / Snacks, water tracker, day streak, "up next from your plan" card, flip to any day |
| **Add food** | Search 229 built-in foods (164 staples, pastas, sauces and drinks, 65 restaurant items), browse by category, favorites and recents, portion in oz / g / lb / cups / tbsp / pieces with live calories, "didn't measure?" Small / Normal / Big sizes with a plain description of each, quick add, make your own foods, edit or delete with undo |
| **Everyday groceries** | 112 more items: dairy and plant milks (Oatly, soy, almond, pea, Lactaid), creamers, Dave's Killer Bread and other breads, Greek yogurt and skyr, chia, flax, hemp, nuts, frozen fruit, Naked and homemade smoothies, protein shakes, bars, tofu, lentils, kombucha and teas |
| **Starbucks** | 33 grande drinks and food items with caffeine, sugar and sodium, plus smart picks |
| **Scans save themselves** | Every product found by a scan is saved to your foods right away and shows up in search. Saved scans refresh from Open Food Facts once a month so label changes come through |
| **Cereal and ice cream** | 12 cereals from the box labels (Raisin Bran, Cheerios, Honey Nut Cheerios, Frosted Flakes, Cinnamon Toast Crunch, Froot Loops, Lucky Charms and more) with a one-tap "+ 1 cup of 2% milk". Ice cream by the scoop, cup or pint, including Ben & Jerry's, Häagen-Dazs and Halo Top |
| **Barcode** | Camera scanner (works on iPhone Safari), product data from Open Food Facts, scanned foods saved so they work offline, type the number if the camera won't cooperate, enter it from the label if the product is unknown |
| **School lunch (BSD 405)** | December high school menu: each day's entrée with a one-tap "Add tray" (entrée, sides and milk), plus the grill line, pizza, deli, salad bar and milk served every day. A card on Today shows the day's lunch on school days. Calories are estimates until official numbers from the district's digital menu are added |
| **School breakfast (BSD 405)** | Featured entrée for each weekday (pancake bites, waffles, stuffed bagels, pancake-wrapped chicken sausage, French toast) plus cereal, breakfast breads, English muffin sandwiches and yogurt parfaits. One-tap tray with milk and fruit. Before 10:30 on school days the Today card shows breakfast, then switches to lunch. Breakfast calories are estimates because the printed menu has none |
| **Sodium, caffeine and food check** | Every food shows a verdict in the corner (Great protein, High sodium, Too much caffeine, High sugar, High calorie) with a plain explanation of each flag. Today tracks sodium against 2,300 mg, sugar against the 50 g daily value (fruit and plain milk don't count), and caffeine against 100 mg for under-18s (AAP / AACAP) or 400 mg for adults (FDA). Energy drinks get a warning for teens. Adding something that crosses a limit says so in the confirmation |
| **Eating out** | Chipotle bowl builder (double protein, light/extra toppings, live totals), McDonald's and Panda Express menus, smart picks ranked by what fits your remaining calories |
| **Plan** | Two rotating weekly menus (swap every week or every 2 weeks) scaled to your calorie and protein goal, one-tap "Log it", grocery list grouped by aisle with raw-meat and dry-rice amounts and checkboxes |
| **Progress** | Weigh-ins with a smoothed trend line, goal date, last-7-days summary, and an adaptive burn estimate that learns your real metabolism after 2 weeks |
| **Friends & stars** | Share a snapshot card of your week as a link. When you and a friend both had a good week (5 of 7 days logged and between 80% and 105% of goal), you each earn a star. Stars show on Today. Weight is only shared if you turn it on. No accounts or server: the link carries the card |
| **Me** | Your numbers explained, light / dark / match-phone theme, green / blue / purple / pink accent, units (imperial / metric), plan rotation, water goal, manage your foods, backup and restore, erase |

Works offline after the first visit. Your food, weight and profile stay on your phone.

**Repeat a meal:** an empty meal shows a one-tap button to log the same thing you had last time (past 7 days).

**Safe goals:** Fuel will not set a weight loss goal below BMI 18.5 for your height, and old profiles or backups with one use a safer goal. Holding or gaining weight is always allowed.

**Customize:** under Me, pick Classic or a sport (hockey, soccer, basketball, football, baseball, tennis, swimming). Each changes the colors and turns the gauge into that sport's field, with the ball or puck moving as you eat. Colors live at the top of `css/app.css`, drawings in `js/sports.js`. Works in light, dark or match-phone mode. Type is Archivo (open license, in `fonts/`).

**Motion** (`js/motion.js`): hold to confirm on deletes, tabs that glide, switches that squash, sheets that grow from the button you tapped, water that sloshes, and a barcode lookup that shimmers into the food. All of it turns off with Reduce Motion.

**Home Screen first:** on a phone, new people see how to install Fuel before setup (iPhone apps keep separate data from Safari). "Don't ask me again" is remembered.

**Message a friend:** quick or custom messages, sent through your phone's own share menu.

**Anonymous counts and feedback:** off until `js/config.js` has a GoatCounter code. When on, only the fixed event names in `js/stats.js` are sent (like "active-day"), never food, weight, age or an ID. Anyone can opt out under Me.

## How the calorie goal works

1. **Resting burn** uses the Mifflin-St Jeor equation, the most accurate of the common formulas in studies.
2. **Daily burn** multiplies that by your activity level (1.2 to 1.9).
3. **Goal** subtracts 500 cal a day for each pound per week you want to lose (3,500 cal per pound).
4. **Safety rails:** loss pace is capped at 1% of body weight per week, and the goal never drops below 1,500 cal (men) / 1,200 (women). Under 18 it uses 1,800 / 1,500 and caps loss at 1 lb a week, since the formula was built for adults.
5. **Learns from you:** after 14+ days of weigh-ins and logging most days, it compares what you ate with how your trend weight moved, estimates your real burn, and blends it in (up to 80%). The estimate is clamped to within 25% of the formula so one bad logging week cannot wreck your goal.
6. **Protein** is 0.8 g per lb of goal weight, fat 27% of calories, carbs the rest.

The formula is usually within about 10% for most people, which is exactly why step 5 exists.

## Put it on your phone

1. Publish the folder with GitHub Pages (below).
2. On iPhone, open the URL in **Safari**, tap **Share**, then **Add to Home Screen**.
3. Open it from the home screen icon. The first time you tap Scan, allow camera access.

### GitHub Pages

```bash
git remote add origin https://github.com/<you>/fuel.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main / (root) → Save**. After a minute the app is live at `https://<you>.github.io/fuel/`.

When you change files later, bump `VERSION` in `sw.js` so phones pick up the update.

## Run it on a computer

```bash
npm run serve        # then open http://localhost:8080
```

Any static file server works. There is no build step and no dependencies to install.

## Tests

```bash
npm test             # 75 unit tests: math, units, food data, plan, storage, barcode parsing
npm run test:ui      # 44 browser steps in real Chrome at iPhone size
```

The browser test clicks through every flow: onboarding, logging, editing, undo, unit switching, custom foods, the Chipotle builder, meal plan, grocery list, weigh-ins, the adaptive burn, metric mode, backup and restore, offline mode, and HTML-injection safety. It fails on any console error. The barcode test plays a video of a real EAN-13 barcode into Chrome's fake camera, so the scanner is tested end to end. The UI test needs Playwright, Chrome, ffmpeg and Pillow.

`node tests/ui/gallery.mjs` regenerates the screenshots in `docs/screens/`.

The data test also checks every food's calories against its own protein, carbs and fat (4/4/9), which catches typos in the database.

## Files

```
index.html               app shell
css/app.css              styles (dark, mobile first)
js/app.js                screens and interactions
js/calc.js               calorie math, weight trend, adaptive burn
js/units.js              portions and unit conversion
js/foods-grocery.js      everyday grocery items (milks, breads, yogurt, seeds, frozen fruit...)
js/foods.js              built-in food database + search
js/restaurants.js        Chipotle builder, McDonald's, Panda Express
js/plan.js               rotating meal plan + grocery list
js/barcode.js            camera scanning + Open Food Facts lookup
js/store.js              saving, backup, restore
js/share.js              share cards, friends and stars
js/school.js             BSD 405 high school breakfast and lunch menus
js/extras.js             sodium, caffeine and sugar for built-in foods
js/insights.js           food verdicts and daily sodium / caffeine limits
js/vendor/zxing.min.js   barcode decoder (Apache 2.0), bundled for offline use
sw.js                    offline cache
manifest.webmanifest     home screen install
tests/unit/              node:test unit tests
tests/ui/                Playwright browser tests + screenshot gallery
PLAN.md                  feature plan and decisions
```

## Data sources

- Staple foods: USDA FoodData Central (SR Legacy), cooked values unless the name says raw.
- Packaged foods: [Open Food Facts](https://world.openfoodfacts.org), looked up live by barcode.
- Restaurants: each chain's published US nutrition info (checked December 2026). In-store portions vary by about 10%.
- Drinks: brand labels, including caffeine per can.
- Sodium: USDA averages for staples (shown as approximate), chain nutrition guides for restaurants, labels for drinks and scans. School lunch entrées show "sodium not listed" until the district numbers are added.
- Limits: sodium 2,300 mg a day (FDA Daily Value; 20% DV or more per serving counts as high). Caffeine 100 mg a day for ages 12 to 18 and no energy drinks (American Academy of Pediatrics, AACAP), about 400 mg for healthy adults (FDA).

No pork in the built-in lists. Fuel is a tracking tool, not medical advice.
