// Nutrition, grocery, race-day fueling, and gear content.

export const EATING_SCHEDULE = {
  intro:
    "Built around your ~6:00 PM run. The goal: eat most of your carbs earlier in the day so you're fueled by evening, keep the pre-run snack light and easy to digest, then refuel fast afterward. Target ~2.5–3.5 g carbs per lb on long days, ~0.7 g protein per lb daily.",
  rows: [
    {
      when: "Breakfast (~7–8 AM)",
      normal: "Balanced start: oats with berries + Greek yogurt + nuts, OR eggs with whole-grain toast + fruit.",
      long: "Same, a bit bigger. Extra carbs today — add fruit or a second slice of toast. Start hydrating early.",
    },
    {
      when: "Lunch (~12–1 PM)",
      normal: "Your main fuel for tonight's run: carb-forward grain bowl — rice/quinoa + chicken or beans + veg + olive oil.",
      long: "Load the carbs here: larger pasta/rice bowl + lean protein + veg. This meal fills the tank for tonight.",
    },
    {
      when: "Pre-run snack (~4:30 PM)",
      normal: "60–90 min out: easy-to-digest carbs, low fiber/fat — banana, toast + honey, or an energy bar. Water + electrolytes.",
      long: "Same, slightly more (e.g. banana + a few dates). Top off ~15 min before with a gel or chews for runs over ~90 min.",
    },
    {
      when: "During the run (~6 PM)",
      normal: "Runs under ~60 min: water is enough. Sip electrolytes if it's warm.",
      long: "Fuel like race day: 30–60 g carbs/hr (a gel every 30–45 min) + steady fluids. This is your rehearsal.",
    },
    {
      when: "Post-run dinner (~7:15 PM)",
      normal: "Within 30–45 min: recovery carbs + protein — salmon or lean protein + sweet potato/pasta + vegetables.",
      long: "Carb-forward recovery: pasta or rice bowl + protein + veg. Chocolate milk or a smoothie first if dinner's delayed.",
    },
    {
      when: "Evening (~9 PM)",
      normal: "Light if hungry: Greek yogurt, cottage cheese, or fruit. Keep sipping water.",
      long: "A little extra protein (Greek yogurt / cottage cheese) supports overnight repair after a hard effort.",
    },
    {
      when: "Hydration (all day)",
      normal: "Half your body weight (lb) in oz of water; more on hot days. Pre-load fluids in the afternoon before an evening run.",
      long: "Higher intake, front-loaded through the day. Electrolyte drink during and after. Aim for pale-straw urine.",
    },
  ],
  principles:
    "Because you run in the evening, breakfast and especially lunch are your fueling meals — don't skimp on daytime carbs. Keep the late-afternoon snack light and familiar so nothing sits heavy at 6 PM. Build meals around whole-grain carbs, lean protein for repair, colorful produce, and healthy fats in moderation. Limit alcohol and heavy/greasy food the day before a long run. Iron matters for endurance — include lean red meat, beans, and spinach, and pair plant iron with vitamin C.",
};

export const GROCERY = [
  { group: "Complex carbs (fuel)", items: ["Oats / oatmeal", "Brown rice & quinoa", "Whole-grain bread & wraps", "Whole-grain pasta", "Sweet potatoes", "Potatoes"] },
  { group: "Lean protein (repair)", items: ["Chicken breast", "Salmon / white fish", "Eggs", "Greek yogurt", "Canned tuna", "Tofu / tempeh"] },
  { group: "Beans & legumes", items: ["Black beans", "Chickpeas", "Lentils", "Hummus", "Edamame"] },
  { group: "Fruit (carbs + vitamins)", items: ["Bananas (running gold)", "Berries", "Apples & oranges", "Dates (natural fuel)", "Frozen fruit for smoothies"] },
  { group: "Vegetables", items: ["Spinach & leafy greens", "Broccoli", "Bell peppers", "Carrots", "Tomatoes", "Avocado"] },
  { group: "Healthy fats", items: ["Olive oil", "Almonds & walnuts", "Peanut / almond butter", "Chia / flax seeds"] },
  { group: "Dairy / alternatives", items: ["Milk or fortified plant milk", "Chocolate milk (recovery)", "Cheese", "Cottage cheese"] },
  { group: "Hydration & electrolytes", items: ["Electrolyte tablets/powder", "Sports drink mix", "Coconut water"] },
  { group: "Run fuel (test these!)", items: ["Energy gels (2–3 flavors)", "Energy chews", "Sports beans", "Salt / electrolyte capsules"] },
  { group: "Snacks & pantry", items: ["Granola / trail mix", "Rice cakes", "Whole-grain crackers", "Honey & maple syrup", "Dark chocolate", "Coffee / tea"] },
];

// Race week and race morning for the active race (Utah Valley Marathon: Sat June 5, 6:00 AM start).
export const RACE_DAY = [
  {
    section: "Train your stomach: long runs, weeks 9–19",
    rows: [
      { when: "Weeks 9–11", what: "A gel every 40 minutes, with plain water only. Eat your race breakfast before at least one of these." },
      { when: "Weeks 13–15", what: "A gel every 30 minutes. In week 15, run hills at marathon pace and take the gels before or after them, not on them." },
      { when: "Weeks 16–19", what: "The full race routine, breakfast included, on the half tune-up and long runs. If every 30 minutes feels easy, try every 25. Nothing new after week 19." },
    ],
  },
  {
    section: "Carb-load: Wed Jun 2 → Fri Jun 4",
    rows: [
      { when: "Wed & Thu", what: "Gradually shift meals toward carbs (~3–4 g/lb): rice, pasta, potatoes, bread, fruit. Keep protein moderate, fat lower. Don't overeat — you're topping off glycogen, not stuffing." },
      { when: "Fri (day before)", what: "Carb-forward, familiar, low-fiber foods. Bigger lunch, early light dinner (pasta/rice + light protein), because breakfast comes very early. Hydrate with electrolytes all day. Avoid new/spicy/greasy food and alcohol." },
      { when: "Every day through Fri", what: "Keep your usual scoop of beet powder (≈700 mg nitrate from the betaine nitrate + beet root) with breakfast. Skip antiseptic mouthwash — it blunts the nitrate effect. Pink urine is harmless." },
      { when: "Fri evening", what: "Lay out all gear. Set two alarms: buses leave Provo from 3:10 AM, the last at 4:15, and there is no parking at the start. The race site lists both 200 N 100 W and 200 N 200 W for the pickup, so confirm which. Be in bed early; Thursday night's sleep matters most." },
    ],
  },
  {
    section: "Race morning: Sat Jun 5, 6:00 AM start",
    rows: [
      { when: "~2:30–3:00 AM", what: "Familiar breakfast, ~600–800 cal, carb-heavy & low fiber: oatmeal + banana + honey, or bagel + peanut butter + banana. Coffee if that's your routine. Or pack it and eat on the bus. Rehearse this timing before a few early long runs." },
      { when: "3:00–4:30 AM", what: "16–20 oz water with or after breakfast, finished by ~4:30 so there's time for a bathroom stop. Re-Lyte only if it has sat well before long runs, and then half a scoop. No beet powder this morning." },
      { when: "At the start", what: "The race expects 35–45°F in Wallsburg, then 65–75°F at the finish: wear a throwaway layer until the gun." },
      { when: "5:45–5:50 AM", what: "1 gel (24 g carbs) with a few sips of water. Use the bathroom. Nothing new." },
    ],
  },
  {
    section: "During the race (26.2 mi)",
    rows: [
      { when: "Every gel buzz", what: "1 Honey Stinger Watermelon Lime gel with several good swallows of plain water. The Watch plan above puts each one at an aid station, so there is water, and keeps them off the climbs. If your stomach turns, slow down, take only water for 15 minutes, and skip that gel." },
      { when: "Water or sports drink", what: "Water is the default. A cup of sports drink can replace a gel, but never goes on top of one: together they're more sugar than your stomach can clear, especially on a climb. Drink to thirst. Aid is at miles 3, 5, 7, 9, 11, 12.8, 15, 17.4, 19.4, 21, 23, 24 and 25." },
      { when: "Salt", what: "The gels already carry 100 mg sodium each. Bring 2–3 salt chews for a hot day or a cramp, and otherwise leave them in your pocket." },
      { when: "Pacing", what: "The course drops 1,444 ft, about 40% of it by mile 7, so the early miles will feel too easy. Hold the range anyway: pounding downhill early is what wrecks the quads for the last 10K." },
    ],
  },
  {
    section: "After you finish",
    rows: [
      { when: "First 30–45 min", what: "Recovery carbs + protein: chocolate milk, a recovery shake, a banana. Keep walking — don't sit down right away." },
      { when: "Rest of day", what: "Full meal once your stomach settles, plenty of fluids + electrolytes. Celebrate — you earned it." },
      { when: "Days after", what: "Easy walking and gentle mobility. No running for several days; expect sore quads after the downhill." },
    ],
  },
];

// The gels used on race day (per gel): Honey Stinger Watermelon Lime electrolyte gel.
// everyMin: spacing in the race (optionally tighter after lateAfterMin, every lateEveryMin — not
// used now). preStart: one gel 10–15 min before the gun.
// 30 min, not 25, until tighter spacing has been practiced on long runs.
export const RACE_GEL = { name: "Honey Stinger Watermelon Lime", carbsG: 24, sodiumMg: 100, everyMin: 30, preStart: 1 };
// Salt chews are for heat or cramps only, so they aren't scheduled. To schedule them again, pass
// { sodiumMg, perGel, everyNthGel } as `chew` to buildWatchPlan.

export const GEAR = [
  {
    group: "Wear",
    items: [
      { name: "Running shoes", note: "Broken-in (50–300 mi), NOT brand new. Your trusted long-run pair." },
      { name: "Moisture-wicking socks", note: "Anti-blister, the exact pair you trained in." },
      { name: "Shorts / tights", note: "Comfortable, no-chafe, pockets for gels if no race belt." },
      { name: "Tech shirt / singlet", note: "Breathable, non-cotton. Pin the bib on the night before." },
      { name: "Sports bra (if needed)", note: "Supportive and chafe-free on long runs." },
    ],
  },
  {
    group: "Weather",
    items: [
      { name: "Hat or visor", note: "Sun and sweat management." },
      { name: "Sunglasses", note: "For a bright June morning once the sun is over the canyon." },
      { name: "Throwaway layer", note: "Old long-sleeve/gloves for the cold start — toss once warm." },
      { name: "Arm sleeves / light gloves", note: "Chilly mornings; easy to remove mid-race." },
    ],
  },
  {
    group: "Anti-chafe & skin",
    items: [
      { name: "Anti-chafe balm", note: "Thighs, underarms, feet, bra line, waistband." },
      { name: "Nipple guards / tape", note: "Non-negotiable for long distance." },
      { name: "Sunscreen", note: "Sweat-resistant, applied before the start." },
      { name: "Blister plasters", note: "Pre-applied to any hot spots." },
    ],
  },
  {
    group: "Fuel & tech",
    items: [
      { name: "Energy gels / chews", note: "Honey Stinger Watermelon Lime gels — the Watch plan says how many, spare included. 2–3 salt chews for heat or cramps." },
      { name: "Race belt / gel pockets", note: "Tested so it doesn't bounce or chafe." },
      { name: "Electrolyte / salt caps", note: "If you use them — pre-count the dose." },
      { name: "GPS watch", note: "Charged the night before, set to your pacing screen." },
      { name: "Handheld / soft flask (optional)", note: "If you prefer carrying your own fluid." },
    ],
  },
  {
    group: "Logistics",
    items: [
      { name: "Race bib + pins", note: "Attached to your shirt the night before (4 pins)." },
      { name: "Timing chip", note: "Attached per race instructions." },
      { name: "ID + a little cash/card", note: "For after the race." },
      { name: "Phone", note: "Logistics, photos, and safety." },
      { name: "Post-race bag", note: "Dry clothes, sandals, recovery drink, snack, towel." },
      { name: "Directions & start time", note: "Know your corral, start time, and bag-drop location." },
    ],
  },
];
