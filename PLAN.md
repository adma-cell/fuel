# Fuel: calorie tracker plan

## Next up (noted Dec 11, not built yet)

1. **Cereal.** Common boxed cereals with real label numbers per cup, including sugar: Raisin Bran, Honey Nut Cheerios, Cheerios, Frosted Flakes, Cinnamon Toast Crunch, Froot Loops, Special K, granola. Portion guide in cups, plus "with milk" as a one-tap combo.
2. **Raisin Bran** specifically (Kellogg's, about 1 cup per serving). Most of its sugar is from the raisins plus added sugar, so it should show "High sugar" honestly even though it's bran.
3. **Ice cream.** Vanilla, chocolate, cookies and cream, and a couple of brands (Ben & Jerry's pint, Häagen-Dazs, Halo Top as the low-cal one), in cups / scoops / pints. Also McDonald's cone and McFlurry already exist.
4. **Count sugar for the day.** Sugar is already stored per food (v1.6.0) and flagged per item, but there's no daily total. Add a Sugar row to the Today "Sodium and caffeine" card against the 50 g added-sugar Daily Value, decide how to treat fruit and plain milk (natural sugar), and fill in sugar for foods that are missing it.

## Done from the old "needs your input" list

GitHub repo and Pages are live (adma-cell/fuel), repo is public, under-18 rails approved, home screen install done.

Everything else below I decided myself and built.

---

## Decisions I made (and why)

| Decision | Choice | Why |
|---|---|---|
| Tech | Plain HTML/CSS/JS modules, no build step | GitHub Pages serves it as-is, nothing to break, loads instantly on a phone |
| Storage | `localStorage` on the phone + Export/Import backup file | Free, private, works offline. Backup button covers the "Safari got cleared" risk |
| Offline | Service worker caches the app | Works in the gym with no signal |
| Calorie math | Mifflin-St Jeor BMR x activity factor, minus deficit | Most accurate of the common equations in studies |
| Safety rails | Floor of 1,500 cal (male) / 1,200 (female); max loss pace capped at 1% of body weight per week | Standard guardrails used by clinicians and the major apps |
| Adaptive target | After 14+ days of weigh-ins and logging, estimate your real burn from what you ate vs how your weight moved, and blend it in | Fixes the roughly 10% error the formula has for many people |
| Barcode | Camera scanning with ZXing (works on iPhone Safari), product data from Open Food Facts (free, no key) | iPhone Safari has no built-in barcode reader, ZXing fills the gap. Typing the number works too |
| Pork | Left off every built-in list | Your call |
| Units | Imperial by default (lb, oz, ft/in), metric toggle in Settings | Your call |

---

## Every feature, rated

Doability: 1 = trivial, 5 = hard. Built in order of easiest to hardest.

| # | Feature | Doability | Status |
|---|---|---|---|
| 1 | Profile setup (sex, age, height, weight, goal, activity, pace) | 1 | Built |
| 2 | Calorie target math + safety floor + goal date estimate | 1 | Built |
| 3 | Macro targets (protein based on goal weight) | 1 | Built |
| 4 | Home gauge (speedometer) showing calories left | 2 | Built |
| 5 | Macro bars under the gauge | 1 | Built |
| 6 | Meals by section (Breakfast, Lunch, Dinner, Snacks) | 1 | Built |
| 7 | Food search across built-in database | 2 | Built |
| 8 | Portion entry in g, oz, lb, cup, tbsp, piece/serving with auto calories | 2 | Built |
| 9 | Built-in USDA staples (meats, eggs, rice, veggies, etc.) | 2 | Built |
| 10 | Drinks category (energy drinks, sodas, diet sodas) | 1 | Built |
| 11 | Recent + favorite foods, one-tap re-add | 2 | Built |
| 12 | Custom foods (make your own) | 2 | Built |
| 13 | Edit / delete logged entries | 1 | Built |
| 14 | Day navigation (yesterday, tomorrow) | 1 | Built |
| 15 | Quick-add calories (no food needed) | 1 | Built |
| 16 | Water tracker | 1 | Built |
| 17 | Settings: units, edit profile, export/import backup, reset | 2 | Built |
| 18 | Barcode scan + Open Food Facts lookup + manual barcode entry | 3 | Built |
| 19 | Cache scanned foods so they work offline next time | 2 | Built |
| 20 | Restaurants: McDonald's, Panda Express menus | 2 | Built |
| 21 | Chipotle bowl builder with live totals | 3 | Built |
| 22 | Restaurant "smart picks" that fit your remaining calories | 3 | Built |
| 23 | Weigh-ins + weight trend chart | 3 | Built |
| 24 | Target recalculates as weight drops | 2 | Built |
| 25 | Adaptive burn estimate from your real data | 4 | Built |
| 26 | Weekly meal plan that rotates every 1 or 2 weeks | 4 | Built |
| 27 | Grocery list generated from the plan, with checkboxes | 3 | Built |
| 28 | Log a planned meal in one tap | 2 | Built |
| 29 | Works offline / installable (PWA) | 2 | Built |
| 30 | Streak + weekly summary | 2 | Built |
| 31 | Search ranks everyday staples first | 1 | Built |
| 32 | Under-18 safety rails | 1 | Built |
| -- | Sync across devices / accounts | 5 | Skipped: needs a server and login, not worth it for one person |
| -- | Apple Health / step sync | 5 | Skipped: web apps cannot read Apple Health |
| -- | Photo food recognition | 5 | Skipped: needs a paid AI API |

---

## Pseudocode

```
ON LAUNCH
  load state from localStorage (migrate if version changed)
  IF no profile -> show onboarding
  ELSE -> show Home for today

CALORIE TARGET
  bmr  = 10*kg + 6.25*cm - 5*age + (male ? 5 : -161)
  tdee = bmr * activityFactor            # 1.2 / 1.375 / 1.55 / 1.725 / 1.9
  IF adaptive estimate is ready: tdee = blend(formula tdee, adaptive tdee)
  pace = min(chosen lb/week, 1% of current weight)
  IF already at/below goal: pace = 0 (maintain)
  target = tdee - pace*3500/7
  target = max(target, floor)            # 1500 male / 1200 female
  protein = 0.8 g per lb of goal weight; fat = 27% of target; carbs = the rest

HOME
  eaten = sum(entries today)
  left  = target - eaten
  gauge needle = eaten/target (red when over)
  list entries grouped by meal; tap to edit, swipe button to delete
  [+ Add food] -> Add sheet

ADD SHEET (tabs: Search | Scan | Restaurants | Drinks | Custom)
  Search: filter local foods + custom + scanned by name; show recents/favorites first
  pick food -> Portion screen: amount + unit -> live calories/macros -> choose meal -> Add
  Scan: camera -> ZXing decode -> lookup cache -> else fetch Open Food Facts
        -> map per-100g nutrients -> Portion screen
  Restaurants: pick chain -> menu with smart picks highlighted
        Chipotle -> bowl builder: pick base, protein, toppings -> totals -> Add
  Drinks: list of sodas + energy drinks -> one tap add

WEIGHT
  log weight (one per day, replaces same-day)
  chart: raw points + 7-day moving average
  current weight = latest weigh-in -> feeds target
  adaptive: need >=14 days span with >=70% days logged
     tdee_est = avg_daily_intake - (trend_change_lb*3500)/days
     blend weight grows with data (max 80%), clamp to +/-25% of formula

PLAN
  build N-day plan from meal templates, scaled to hit target (+/-5%) and protein
  rotation: week index = floor(days since start / 7 / rotationWeeks) % templateSets
  grocery list = sum of ingredients for the week, rounded to store units, check off

SETTINGS
  units toggle, edit profile, rotation 1 or 2 weeks, export JSON, import JSON, reset
```

## Files

```
index.html          app shell
css/app.css         styles
js/app.js           UI + routing
js/calc.js          all math (tested)
js/units.js         unit conversion (tested)
js/store.js         saving/loading + backup (tested)
js/foods.js         built-in food database
js/restaurants.js   restaurant menus
js/plan.js          meal plan + grocery list (tested)
js/barcode.js       camera + Open Food Facts
js/vendor/zxing.min.js  barcode decoder (bundled so it works offline)
sw.js               offline cache
manifest.webmanifest  home screen install
tests/              unit tests (node) + browser tests (Playwright)
```

## Build log (night 1)

- 60 unit tests and 33 browser steps, all passing, zero console errors.
- Bugs found by testing and fixed:
  - Lists and empty values printed as "null[object HTMLDivElement]" on the search screen. Fixed with one safe helper used everywhere.
  - If a barcode result came back after you closed the sheet, an invisible overlay stayed and blocked every tap. Fixed three ways (overlay ignores taps when closed, closed sheets refuse late updates, scanner checks it is still open).
  - The barcode library's own scan loop never decoded on Chrome. Replaced it with a small frame-by-frame decoder; a real EAN-13 now decodes end to end in the test.
  - Meal plan overshot protein (228 g vs 144 g goal) by scaling everything evenly. Protein foods now aim for the protein goal and carbs/sides absorb the rest.
  - Low calorie days with a Chipotle lunch went 12% over. The plan now picks the Chipotle bowl that fits the day.
  - Gauge needle covered the number. Switched to a dial pointer on the ring.
  - Grocery list grammar ("potatos", "3.5 cup", "2 10 in tortillas").
