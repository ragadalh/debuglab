window.DEBUGLAB = {};

window.DEBUGLAB.diagnostic = {
  title: "Pre-test: read this code first",
  intro: "This diagnostic pre-test is not a grade. It shows us (and you) where you are starting from, before any help. Answer on your own.",
  code: [
    "function sumScores(scores) {",
    "  let total = 0;",
    "  for (let i = 0; i <= scores.length; i++) {",
    "    total += scores[i];",
    "  }",
    "  return total;",
    "}",
    "console.log(sumScores([4, 8, 6]));",
  ],
  questions: [
    {
      id: "d1",
      prompt: "The program prints NaN instead of 18. What is the most useful FIRST debugging move?",
      options: [
        { id: "a", why: "Rewriting throws away the clue. You do not yet know what is wrong, so you could write the same bug again.", text: "Rewrite the function from scratch", correct: false },
        { id: "b", why: "Logging i and scores[i] shows exactly which values get added, so you can see the moment NaN first appears. Evidence first, then a fix.", text: "Log scores[i] and i inside the loop to see which values are being added", correct: true },
        { id: "c", why: "A pasted solution may run, but you still would not know why your code failed, so the skill does not carry over to the next bug.", text: "Search online for 'sum function JavaScript' and paste a solution", correct: false },
        { id: "d", why: "total = 0 is the correct starting value for a sum. Changing it is a guess with no evidence behind it, and it would make the sum wrong even after the real bug was fixed.", text: "Change 0 to 1 in 'let total = 0' and run it again", correct: false },
      ],
    },
    {
      id: "d2",
      prompt: "Which line is the root cause of NaN?",
      options: [
        { id: "a", why: "Starting a sum at 0 is correct. NaN has to come from adding something that is not a number.", text: "Line 2: let total = 0;", correct: false },
        { id: "b", why: "With 3 scores, valid indexes are 0, 1 and 2. The condition also lets i be 3, where scores[3] is undefined, and total + undefined is NaN.", text: "Line 3: the loop condition i <= scores.length", correct: true },
        { id: "c", why: "This line only hands back whatever total already holds. NaN was already inside total before it ran.", text: "Line 6: return total;", correct: false },
        { id: "d", why: "The call just prints the result. The wrong value was produced earlier, inside the function.", text: "Line 8: the console.log call", correct: false },
      ],
    },
    {
      id: "d3",
      prompt: "Why does the fix (i < scores.length) work?",
      options: [
        { id: "a", why: "The loop was visiting one index too many. Changing <= to < stops at the last real element, so every value added is a number.", text: "Arrays are indexed 0..length-1, so scores[length] is undefined and undefined + number is NaN", correct: true },
        { id: "b", why: "Speed was never the problem. The program ran fine; it just produced a wrong value because of the extra pass.", text: "It makes the loop run faster", correct: false },
        { id: "c", why: "<= is allowed in loops. What matters is which index values the condition lets through.", text: "JavaScript does not allow <= in loops", correct: false },
        { id: "d", why: "Nothing in the fix touches total. It only changes how many times the loop runs.", text: "It resets total to 0", correct: false },
      ],
    },
  ],
};

window.DEBUGLAB.scenarios = [
  {
    id: "s1",
    mode: "guided",
    title: "Scenario 1: The missing senior discount",
    kind: "Frontend logic error",
    symptom:
      "A ticket page should give customers aged 65 and older a 20% discount. A 65-year-old customer paying for a $50 ticket is charged $50, not $40.",
    spec: "Requirement: senior discount applies at age 65 and older.",
    ticket: {
      id: "BUG-101", title: "65-year-old customer is not charged the senior price",
      severity: "Medium", area: "Checkout", reporter: "QA team", type: "Logic error",
      steps: ["Open the ticket page.", "Enter age 65 and a ticket price of $50.", "Read the total."],
      expected: "Total: $40.00 (20% senior discount)", actual: "Total: $50.00 (no discount)",
    },
    files: [
      {
        id: "code", name: "pricing.js", type: "code",
        lines: [
          "function seniorDiscount(age) {",
          "  if (age > 65) {",
          "    return 0.2;",
          "  }",
          "  return 0;",
          "}",
          "",
          "function ticketTotal(age, price) {",
          "  const rate = seniorDiscount(age);",
          "  console.log('age=' + age + ' rate=' + rate);",
          "  return price - price * rate;",
          "}",
        ],
      },
      {
        id: "log", name: "Console", type: "log",
        lines: [
          "> ticketTotal(40, 50)",
          "age=40 rate=0",
          "50",
          "> ticketTotal(70, 50)",
          "age=70 rate=0.2",
          "40",
          "> ticketTotal(65, 50)",
          "age=65 rate=0",
          "50",
        ],
      },
      {
        id: "out", name: "Page output", type: "output",
        lines: ["Customer age: 65", "Ticket price: $50.00", "Senior discount: none", "Total: $50.00"],
      },
    ],
    stepHelp: {
      cause: "Start by comparing the console runs. Which input behaves differently from what the requirement says?",
      evidence: "Good evidence is specific: a log line or a code line, not a whole file. Look in both the code and the console.",
      fix: "Pick the change that addresses the root cause, not just the symptom you saw on screen.",
      explain: "Write one or two sentences connecting the cause to the symptom, then pick the best summary.",
    },
    hints: [],

    cause: {
      prompt: "Where is the root cause of the wrong total?",
      options: [
        { id: "a", text: "seniorDiscount(): the age condition", correct: true,
          feedback: "Correct. The first wrong value comes out of seniorDiscount().",
          breakdown: {
            title: "Why this is the cause",
            why: [
              "ticketTotal() runs the same arithmetic for every customer.",
              "The only thing that changes between the age-70 run and the age-65 run is the rate that seniorDiscount() hands back (0.2 vs 0).",
              "So the fault sits where that rate is decided.",
            ],
            visual: { type: "table", caption: "Same code, different rate",
              columns: ["Run", "seniorDiscount() returned", "Total", "Matches requirement?"],
              rows: [
                { cells: ["Age 40", "0", "$50", { t: "Yes", s: "ok" }] },
                { cells: ["Age 70", "0.2", "$40", { t: "Yes", s: "ok" }] },
                { cells: ["Age 65", { t: "0", s: "bad" }, "$50", { t: "No (should be $40)", s: "bad" }] },
              ] },
          } },
        { id: "b", text: "ticketTotal(): the arithmetic price - price * rate", correct: false,
          feedback: "Not quite. The arithmetic is working fine.",
          breakdown: {
            title: "Let's test that idea",
            why: [
              "Your idea: the formula price - price × rate is wrong.",
              "Check it with the numbers from the console. For age 70: 50 - 50 × 0.2 = 40, which is exactly right.",
              "For age 65 the formula was given rate 0, and 50 - 50 × 0 = 50. The math did what it was told. It was handed the wrong rate.",
            ],
            visual: { type: "table", caption: "Checking the arithmetic by hand",
              columns: ["Run", "Calculation", "Result", "Is the math right?"],
              rows: [
                { cells: ["Age 70", "50 - 50 × 0.2", "40", { t: "Yes", s: "ok" }] },
                { cells: ["Age 65", "50 - 50 × 0", "50", { t: "Yes, but the rate (0) was wrong", s: "warn" }] },
              ] },
            next: "Ask where the rate comes from. Which function produced rate=0 for age 65?",
          } },
        { id: "c", text: "The page output template", correct: false,
          feedback: "Not quite. The page is only showing what it was given.",
          breakdown: {
            title: "Let's follow the value",
            why: [
              "Your idea: the page is displaying the wrong thing.",
              "Follow the number from left to right. The console printed 50 before anything was drawn on the page.",
              "The page shows $50.00 because it received 50. The first wrong value appears earlier in the chain.",
            ],
            visual: { type: "flow", caption: "Where does the value first go wrong?",
              nodes: [
                { label: "seniorDiscount(65)", value: "returns 0", s: "bad", note: "First wrong value (should be 0.2)" },
                { label: "ticketTotal(65, 50)", value: "returns 50", s: "warn", note: "Correct math on a wrong rate" },
                { label: "Page output", value: "shows $50.00", s: "warn", note: "Just displays what it receives" },
              ] },
            next: "Look at the first box in the chain. What decides whether the rate is 0 or 0.2?",
          } },
      ],
    },

    evidence: {
      prompt: "Select the lines that support your diagnosis.",
      correct: ["code:2", "log:8", "log:5"],

      items: {
        "code:2": { title: "The discount condition", why: "This is the rule that decides who gets a discount. It uses > (strictly older than 65), but the requirement says 65 and older." },
        "log:8": { title: "The failing run (age 65)", why: "A 65-year-old gets rate=0, which breaks the requirement. This is the symptom, caught in the act." },
        "log:5": { title: "The working run (age 70)", why: "A 70-year-old gets rate=0.2, so the rest of the pipeline works. The difference between this run and the failing one is the boundary." },
      },
      notClue: "This line is true, but it doesn't help show where or why the behavior goes wrong.",
    },

    fix: {
      prompt: "Which correction resolves the issue?",
      options: [
        { id: "a", text: "if (age >= 65) {", correct: true,
          feedback: "Correct. Simulated rerun: ticketTotal(65, 50) now returns 40.",
          breakdown: {
            title: "Why it works",
            why: ["'Older than 65' became '65 or older', which is what the requirement says.", "Ages that were already right (40, 70) behave the same as before."],
            visual: { type: "table", caption: "Before and after",
              columns: ["Age", "Requirement", "Old: age > 65", "New: age >= 65"],
              rows: [
                { cells: ["64", "No discount", "No discount", { t: "No discount", s: "ok" }] },
                { cells: ["65", "Discount", { t: "No discount", s: "bad" }, { t: "Discount", s: "ok" }] },
                { cells: ["66", "Discount", "Discount", { t: "Discount", s: "ok" }] },
              ] },
          } },
        { id: "b", text: "return price - price * 0.2;  (always discount)", correct: false,
          feedback: "Not quite. It fixes one case by breaking others.",
          breakdown: {
            title: "Let's rerun it on other customers",
            why: [
              "Your change makes age 65 pay $40, so the case you were watching looks fixed.",
              "But it now gives everyone the discount, including a 40-year-old.",
              "A fix has to pass the cases that already worked, not only the one that failed.",
            ],
            visual: { type: "table", caption: "Simulated rerun with 'always discount'",
              columns: ["Age", "Requirement", "Result with your fix", "Correct?"],
              rows: [
                { cells: ["40", "No discount ($50)", { t: "$40", s: "bad" }, { t: "No", s: "bad" }] },
                { cells: ["65", "Discount ($40)", "$40", { t: "Yes", s: "ok" }] },
                { cells: ["70", "Discount ($40)", "$40", { t: "Yes", s: "ok" }] },
              ] },
            next: "Which single change fixes age 65 and leaves age 40 alone?",
          } },
        { id: "c", text: "if (age == 65) {", correct: false,
          feedback: "Not quite. It fixes age 65 by breaking everyone older.",
          breakdown: {
            title: "Let's rerun it on other customers",
            why: [
              "Your change gives the 65-year-old the discount, so the failing case now passes.",
              "But == means exactly 65. A 70-year-old, who was getting the discount before, now pays full price.",
              "The requirement says 65 and older, so the test has to include 65 and every age above it.",
            ],
            visual: { type: "table", caption: "Simulated rerun with 'age == 65'",
              columns: ["Age", "Requirement", "Result with your fix", "Correct?"],
              rows: [
                { cells: ["64", "No discount", "No discount", { t: "Yes", s: "ok" }] },
                { cells: ["65", "Discount", "Discount", { t: "Yes", s: "ok" }] },
                { cells: ["70", "Discount", { t: "No discount", s: "bad" }, { t: "No", s: "bad" }] },
              ] },
            next: "Choose the operator that means '65 or more'.",
          } },
      ],
    },

    explain: {
      sample: "The condition used > 65, so a 65-year-old was excluded and seniorDiscount returned 0. Changing it to >= 65 includes age 65, so the rate becomes 0.2 and the total becomes $40, while other ages behave as before.",
      prompt: "Which statement best explains why your fix works?",
      options: [
        { id: "a", text: "A strict comparison (>) excluded the boundary age 65, so >= includes it.", correct: true,
          feedback: "Correct.",
          breakdown: {
            title: "The one-character difference",
            why: ["> asks 'is it greater than 65?' and 65 is not greater than itself.", ">= asks 'is it 65 or more?' and 65 qualifies."],
            visual: { type: "table", caption: "The test at age 65",
              columns: ["Test", "65 > 65", "65 >= 65"],
              rows: [{ cells: ["Result", { t: "false", s: "bad" }, { t: "true", s: "ok" }] }] },
          } },
        { id: "b", text: "The old code was too slow for large ages.", correct: false,
          feedback: "Not quite. Speed was never the problem.",
          breakdown: { title: "Check it against the evidence", why: ["Every run in the console finished instantly and returned a value.", "The problem was the wrong value for age 65, not how long it took."], next: "Reread your cause: what did the condition do at exactly 65?" } },
        { id: "c", text: "It changes the price so the total is smaller.", correct: false,
          feedback: "Not quite. The price never changes.",
          breakdown: { title: "Check it against the evidence", why: ["The price is $50 in every run. Only the rate changes.", "The fix changes who qualifies for the rate, not the price."], next: "Reread your cause: which function decides the rate?" } },
      ],
    },
    reflectionPrompts: [
      "Which evidence did you look at first, and what did it tell you?",
      "What would you check first next time you see 'it works for most inputs but not one'?",
    ],
  },

  {
    id: "s2",
    mode: "hints",
    title: "Scenario 2: The 929% battery",
    kind: "Data pipeline: sensor, backend, dashboard",
    symptom:
      "A sensor dashboard shows one device's battery at 929%. A full battery should be 100%. The device has a single-cell battery whose voltage goes up to 4.2 V.",
    spec: "Requirement: battery percentage = voltage ÷ 4.2 V × 100, shown from 0 to 100. A device is flagged as low below 20%.",
    ticket: {
      id: "BUG-102", title: "Dashboard shows a battery at 929%",
      severity: "High", area: "Sensor dashboard", reporter: "Field technician", type: "Data pipeline",
      steps: ["Open the dashboard page for device node-17.", "Wait for the latest reading to arrive.", "Read the battery card."],
      expected: "Battery: 93% (3.9 V out of 4.2 V)", actual: "Battery: 929%",
    },
    files: [
      {
        id: "payload", name: "payload.json", type: "data",
        lines: ["{", '  "device": "node-17",', '  "battery_mv": 3900,', '  "temp_c": 21.4', "}"],
      },
      {
        id: "backend", name: "backend.js", type: "code",
        lines: [
          "function processReading(raw) {",
          "  const pct = raw.battery_mv / 4.2;",
          "  return {",
          "    device: raw.device,",
          "    battery: Math.round(pct),",
          "    low: pct < 20,",
          "    temp: raw.temp_c,",
          "  };",
          "}",
        ],
      },
      {
        id: "ui", name: "Dashboard.jsx", type: "code",
        lines: [
          "function BatteryCard({ reading }) {",
          "  return <p>Battery: {reading.battery}%</p>;",
          "}",
        ],
      },
      {
        id: "log", name: "Server log", type: "log",
        lines: [
          "[recv] node-17 payload received (3 fields)",
          "[proc] node-17 processed={battery:929,low:false,temp:21.4}",
          "[send] node-17 -> dashboard 200 OK",
        ],
      },
      {
        id: "out", name: "Dashboard page", type: "output", url: "localhost:3000/devices/node-17",
        lines: ["Device: node-17", "Battery: 929%", "Temperature: 21.4 °C"],
      },
    ],
    stepHelp: {},
    hints: [
      "Follow the value 3900 through the three stages (sensor, backend, dashboard). At which stage does it first stop making sense as a battery level?",
      "The sensor sends millivolts (mV). The requirement is written in volts (V). Look for the place where one is turned into the other.",
      "Compare the raw payload with the [proc] line in the server log, then read the backend line that computes pct.",
    ],

    cause: {
      prompt: "Where is the root cause of the 929% reading?",
      options: [
        { id: "a", text: "The sensor: it sends a wrong battery value", correct: false,
          feedback: "Not quite. The sensor's reading is reasonable.",
          breakdown: {
            title: "Let's check the reading",
            why: [
              "Your idea: the sensor sent a bad number.",
              "The field is called battery_mv, so 3900 is in millivolts. That is 3.9 V, a normal level for a battery that tops out at 4.2 V.",
              "The data is right. It is just in a different unit than a later stage assumes.",
            ],
            visual: { type: "table", caption: "Is 3900 a sensible reading?",
              columns: ["What the sensor sent", "In volts", "Battery maximum", "Plausible?"],
              rows: [
                { cells: ["battery_mv: 3900", "3.9 V", "4.2 V", { t: "Yes", s: "ok" }] },
              ] },
            next: "The value is fine going in. Find the stage where it first turns into 929.",
          } },
        { id: "b", text: "backend.js: the calculation in processReading()", correct: true,
          feedback: "Correct. The first wrong value comes out of processReading().",
          breakdown: {
            title: "Why this is the cause",
            why: [
              "The sensor's 3900 mV is a sensible reading, and the dashboard only prints what it is given.",
              "The value becomes 929 inside the backend, where millivolts are divided by a maximum written in volts.",
            ],
            visual: { type: "flow", caption: "Where does the value first go wrong?",
              nodes: [
                { label: "Sensor payload", value: "battery_mv: 3900", s: "ok", note: "3.9 V, a sensible reading" },
                { label: "backend.js", value: "battery: 929", s: "bad", note: "First wrong value (should be 93)" },
                { label: "Dashboard.jsx", value: "shows 929%", s: "warn", note: "Just displays what it receives" },
              ] },
          } },
        { id: "c", text: "Dashboard.jsx: how the percentage is displayed", correct: false,
          feedback: "Not quite. The dashboard is only showing what it was given.",
          breakdown: {
            title: "Let's follow the value",
            why: [
              "Your idea: the dashboard displays the number incorrectly.",
              "The server log shows battery:929 before anything is sent to the dashboard.",
              "The card prints 929% because it received 929. The first wrong value appears earlier in the chain.",
            ],
            visual: { type: "flow", caption: "Where does the value first go wrong?",
              nodes: [
                { label: "Sensor payload", value: "battery_mv: 3900", s: "ok", note: "3.9 V, a sensible reading" },
                { label: "backend.js", value: "battery: 929", s: "bad", note: "First wrong value (should be 93)" },
                { label: "Dashboard.jsx", value: "shows 929%", s: "warn", note: "Just displays what it receives" },
              ] },
            next: "Look at the middle box. Which line turns 3900 into 929?",
          } },
      ],
    },

    evidence: {
      prompt: "Select the lines that support your diagnosis.",
      correct: ["payload:3", "backend:2", "log:2"],
      items: {
        "payload:3": { title: "The raw reading, in millivolts", why: "The value going in is 3900 mV (3.9 V). It is sensible, so the sensor is not the problem." },
        "backend:2": { title: "The calculation", why: "Millivolts are divided by 4.2, a maximum written in volts, and never scaled to a percentage. The units do not match." },
        "log:2": { title: "The wrong value, before the dashboard", why: "The backend already produced battery:929 before anything was sent on, so the dashboard is not the problem." },
      },
      notClue: "This line is true, but it doesn't help show where or why the value goes wrong.",
    },

    fix: {
      prompt: "Edit line 2 of backend.js so the battery percentage is right, then run the tests.",
      edit: {
        file: "backend", line: 2, fn: "processReading", noun: "sensor readings",
        solution: "  const pct = (raw.battery_mv / 1000) / 4.2 * 100;",
        show: (v) => (v && typeof v === "object" ? v.battery + "%, " + (v.low ? "low" : "not low") : "returned " + String(v)),
        columns: ["Reading", "Expected", "Your code returned", "Pass?"],
        tests: [
          { label: "3900 mV (the bug report)", input: { device: "node-17", battery_mv: 3900, temp_c: 21.4 }, expect: { battery: 93, low: false }, want: "93%, not low" },
          { label: "4200 mV (full)", input: { device: "node-17", battery_mv: 4200, temp_c: 21.4 }, expect: { battery: 100, low: false }, want: "100%, not low" },
          { label: "2100 mV (half)", input: { device: "node-17", battery_mv: 2100, temp_c: 21.4 }, expect: { battery: 50, low: false }, want: "50%, not low" },
          { label: "630 mV (nearly empty)", input: { device: "node-17", battery_mv: 630, temp_c: 21.4 }, expect: { battery: 15, low: true }, want: "15%, low" },
        ],
        failWhy: [
          "Each row runs processReading() on a different reading from the sensor.",
          "A fix has to pass every reading, including the ones that were not in the bug report.",
        ],
        failNext: "Start from the units: battery_mv is in millivolts, and 4.2 is in volts. What has to happen to the reading before you divide by 4.2?",
        partialNext: "Your line fixes the reading in the bug report, but not the others. Look at the rows that still fail: what do they have in common?",
        magic: "\\b42\\b",
        magicNote: "This passes, but 42 is a magic number. Writing / 1000 / 4.2 * 100 shows the unit conversion, so the next person can see why it works.",
        solved: {
          title: "Why it works",
          why: [
            "Millivolts are converted to volts before being compared with the 4.2 V maximum, then scaled to a percentage.",
            "Because the value is fixed where it is produced, the dashboard and the low-battery flag both get the right number.",
          ],
        },
      },
    },

    explain: {
      sample: "The sensor sends millivolts (3900), but the backend divided that by 4.2, a maximum written in volts, and never scaled it to a percentage, so it produced 929 instead of 93. Converting to volts first and multiplying by 100 makes the units match. Because the fix is in the backend, the dashboard and the low-battery flag both receive the correct value.",
      prompt: "Which statement best explains why your fix works?",
      options: [
        { id: "a", text: "It converts millivolts to volts before comparing with the 4.2 V maximum, so the units match.", correct: true,
          feedback: "Correct.",
          breakdown: {
            title: "Same reading, matching units",
            why: ["The old code divided a number of millivolts by a number of volts.", "The new code compares volts with volts, then scales the result to a percentage."],
            visual: { type: "table", caption: "The calculation for 3900 mV",
              columns: ["", "Old code", "New code"],
              rows: [
                { cells: ["Calculation", "3900 mV ÷ 4.2 V", "3.9 V ÷ 4.2 V × 100"] },
                { cells: ["Result", { t: "929", s: "bad" }, { t: "93", s: "ok" }] },
              ] },
          } },
        { id: "b", text: "It caps the value so it can never exceed 100.", correct: false,
          feedback: "Not quite. Nothing in the fix sets a limit.",
          breakdown: { title: "Check it against the evidence", why: ["The fix contains no maximum or cap.", "3900 mV comes out as 93 because the calculation is now right, not because something was cut off at 100."], next: "Reread your cause: what was wrong with dividing battery_mv by 4.2?" } },
        { id: "c", text: "It makes the sensor send smaller numbers.", correct: false,
          feedback: "Not quite. The sensor is untouched.",
          breakdown: { title: "Check it against the evidence", why: ["The payload still says battery_mv: 3900 after the fix.", "The change is in how the backend interprets that number."], next: "Reread your cause: which stage turned 3900 into 929?" } },
      ],
    },
    reflectionPrompts: [
      "How did you decide which stage of the pipeline to inspect first?",
      "Did you use a hint? If so, what did it change about how you were looking?",
    ],
  },

  {
    id: "s3",
    mode: "minimal",
    title: "Scenario 3: The empty product list",
    kind: "API response handling",
    symptom:
      "A product page shows 'No products found' even though the network panel shows the request succeeded.",
    spec: "Requirement: the page lists every product returned by the API.",
    ticket: {
      id: "BUG-103", title: "Product page says 'No products found' but the API returns products",
      severity: "High", area: "Storefront", reporter: "Customer support", type: "API response",
      steps: ["Open the products page.", "Wait for the page to load.", "Read the product list."],
      expected: "Lamp and Desk are listed", actual: "No products found",
    },
    files: [
      {
        id: "api", name: "api.js", type: "code",
        lines: [
          "function readProducts(json) {",
          "  return json.items || [];",
          "}",
          "",
          "async function loadProducts() {",
          "  const res = await fetch('/api/products');",
          "  const json = await res.json();",
          "  console.log('status', res.status);",
          "  const products = readProducts(json);",
          "  console.log('products.length =', products.length);",
          "  setProducts(products);",
          "}",
        ],
      },
      {
        id: "ui", name: "ProductList.jsx", type: "code",
        lines: [
          "function ProductList({ products }) {",
          "  if (products.length === 0) {",
          "    return <p>No products found</p>;",
          "  }",
          "  return <ul>{products.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;",
          "}",
        ],
      },
      {
        id: "net", name: "network-response.json", type: "data",
        lines: [
          "200 OK  GET /api/products",
          "{",
          '  "data": { "items": [',
          '    { "id": 1, "name": "Lamp" },',
          '    { "id": 2, "name": "Desk" }',
          "  ] }",
          "}",
        ],
      },
      {
        id: "log", name: "Console", type: "log",
        lines: ["status 200", "products.length = 0"],
      },
      {
        id: "out", name: "Products page", type: "output", url: "localhost:3000/products",
        lines: ["Products", "No products found"],
      },
    ],
    stepHelp: {},
    hints: [],

    cause: {
      prompt: "Where is the root cause of the empty list?",
      options: [
        { id: "a", text: "The API: it is failing or returning no products", correct: false,
          feedback: "Not quite. The API is doing its job.",
          breakdown: {
            title: "Let's check the request",
            why: [
              "Your idea: the server sent nothing back.",
              "The status is 200 OK, and the response body contains two products.",
              "The products arrive. They get lost somewhere after the response is received.",
            ],
            visual: { type: "table", caption: "What the network shows",
              columns: ["Evidence", "What it says", "Supports 'the API failed'?"],
              rows: [
                { cells: ["Status", "200 OK", { t: "No", s: "bad" }] },
                { cells: ["Response body", "2 products (Lamp, Desk)", { t: "No", s: "bad" }] },
              ] },
            next: "The data arrives. Find the line that reads the products out of the response.",
          } },
        { id: "b", text: "readProducts(): it reads the wrong property of the response", correct: true,
          feedback: "Correct. The data arrives, but the code looks for it at the wrong path.",
          breakdown: {
            title: "Why this is the cause",
            why: [
              "The response has two products, but readProducts() hands back an empty list.",
              "It looks for json.items, while the list is at json.data.items. Because json.items is undefined, || [] quietly turns it into an empty list.",
            ],
            visual: { type: "flow", caption: "Where does the list first go wrong?",
              nodes: [
                { label: "Network response", value: "data.items: 2 products", s: "ok", note: "The products arrive" },
                { label: "readProducts(json)", value: "returns []", s: "bad", note: "First wrong value (should be 2 products)" },
                { label: "ProductList.jsx", value: "No products found", s: "warn", note: "Correctly shows an empty list" },
              ] },
          } },
        { id: "c", text: "ProductList.jsx: the check products.length === 0", correct: false,
          feedback: "Not quite. The check is right: the list really is empty.",
          breakdown: {
            title: "Let's follow the list",
            why: [
              "Your idea: the empty check fires when it shouldn't.",
              "The console says products.length = 0, so the list it receives really is empty.",
              "Showing 'No products found' for an empty list is correct. The question is why the list was empty.",
            ],
            visual: { type: "flow", caption: "Where does the list first go wrong?",
              nodes: [
                { label: "Network response", value: "data.items: 2 products", s: "ok", note: "The products arrive" },
                { label: "readProducts(json)", value: "returns []", s: "bad", note: "First wrong value (should be 2 products)" },
                { label: "ProductList.jsx", value: "No products found", s: "warn", note: "Correctly shows an empty list" },
              ] },
            next: "Look at the middle box. Which line turns two products into an empty list?",
          } },
      ],
    },

    evidence: {
      prompt: "Select the lines that support your diagnosis.",
      correct: ["api:2", "net:3", "log:2"],
      items: {
        "api:2": { title: "The line that reads the list", why: "It looks for json.items, which doesn't exist. || [] then quietly supplies an empty list instead of an error." },
        "net:3": { title: "Where the list really is", why: "The response wraps the items inside data, so they live at json.data.items." },
        "log:2": { title: "The empty result", why: "The request succeeded, but zero products came out of readProducts()." },
      },
      notClue: "This line is true, but it doesn't help show where or why the list goes wrong.",
    },

    fix: {
      prompt: "Edit line 2 of api.js so the products are read from the response, then run the tests.",
      edit: {
        file: "api", line: 2, fn: "readProducts", noun: "API responses",
        solution: "  return json.data.items || [];",
        show: (v) => (Array.isArray(v) ? (v.length ? v.map((p) => (p && p.name) || "?").join(", ") : "empty list") : "returned " + JSON.stringify(v)),
        pass: (v, e) => Array.isArray(v) && v.map((p) => p && p.name).join("|") === e.join("|"),
        columns: ["API response", "Expected", "Your code returned", "Pass?"],
        tests: [
          { label: "The response from the bug report", input: { data: { items: [{ id: 1, name: "Lamp" }, { id: 2, name: "Desk" }] } }, expect: ["Lamp", "Desk"], want: "Lamp, Desk" },
          { label: "A store with one product", input: { data: { items: [{ id: 3, name: "Chair" }] } }, expect: ["Chair"], want: "Chair" },
          { label: "A store with no products yet", input: { data: { items: [] } }, expect: [], want: "empty list" },
        ],
        failWhy: [
          "Each row calls readProducts() with a different API response.",
          "An empty store is allowed: the fix should list products when there are some, and none when there are none.",
        ],
        failNext: "Look at the network response: which key wraps the items array? Read the list from where it actually is.",
        partialNext: "Your line works for the bug report's response but not for other stores. Read the list from the response instead of writing it out.",
        solved: {
          title: "Why it works",
          why: [
            "The products are nested under data, so the path has to include it: json.data.items.",
            "|| [] is still fine for an empty store. But it was also what hid the bug: with the wrong path, it quietly returned an empty list instead of failing loudly.",
          ],
        },
      },
    },

    explain: {
      sample: "The API wraps the products in a data object, but readProducts() looked for json.items. That was undefined, and || [] silently turned it into an empty list, so the page said 'No products found'. Reading json.data.items gets the real list, so both products show.",
      prompt: "Which statement best explains why your fix works?",
      options: [
        { id: "a", text: "It reads the list from where the API actually puts it (json.data.items) instead of a path that does not exist.", correct: true,
          feedback: "Correct.",
          breakdown: {
            title: "Same response, two paths",
            why: ["json.items asks for a key the response doesn't have, so it is undefined.", "json.data.items follows the real nesting and finds both products."],
            visual: { type: "table", caption: "Reading the bug report's response",
              columns: ["Path", "Value", "After || []"],
              rows: [
                { cells: ["json.items", "undefined", { t: "[] (empty)", s: "bad" }] },
                { cells: ["json.data.items", "2 products", { t: "2 products", s: "ok" }] },
              ] },
          } },
        { id: "b", text: "It makes the request succeed.", correct: false,
          feedback: "Not quite. The request already succeeded.",
          breakdown: { title: "Check it against the evidence", why: ["The network panel showed 200 OK before the fix.", "The fix changes how the response is read, not the request."], next: "Reread your cause: where did the products get lost?" } },
        { id: "c", text: "It hides the 'No products found' message.", correct: false,
          feedback: "Not quite. The message still appears when the store is empty.",
          breakdown: { title: "Check it against the evidence", why: ["ProductList.jsx is unchanged.", "The message disappears only because the list is no longer empty."], next: "Reread your cause: which function returned the empty list?" } },
      ],
    },
    reflectionPrompts: [
      "What strategy did you use without a guided prompt or hints?",
      "How would you have spotted the silent '|| []' problem sooner?",
    ],
  },

  {
    id: "post",
    mode: "minimal",
    summative: true,
    title: "Final challenge: The $1015 coffee order",
    kind: "Unseen problem",
    symptom:
      "An order form should add the price of a coffee ($10) and a pastry ($15). The total displays $1015 instead of $25.",
    spec: "Requirement: total = coffee price + pastry price.",
    ticket: {
      id: "BUG-104", title: "Order total shows $1015 for a $10 coffee and a $15 pastry",
      severity: "High", area: "Order form", reporter: "Café manager", type: "Unseen problem",
      steps: ["Open the order form.", "Type 10 for the coffee and 15 for the pastry.", "Read the total."],
      expected: "Total: $25", actual: "Total: $1015",
    },
    files: [
      {
        id: "code", name: "OrderForm.js", type: "code",
        lines: [
          "function readPrice(inputId) {",
          "  return document.getElementById(inputId).value;",
          "}",
          "",
          "function orderTotal() {",
          "  const coffee = readPrice('coffee');",
          "  const pastry = readPrice('pastry');",
          "  console.log(typeof coffee, typeof pastry);",
          "  return coffee + pastry;",
          "}",
        ],
      },
      {
        id: "log", name: "Console", type: "log",
        lines: ["> orderTotal()", "string string", "'1015'"],
      },
      {
        id: "out", name: "Order page", type: "output", url: "localhost:3000/order",
        lines: ["Coffee: $10", "Pastry: $15", "Total: $1015"],
      },
    ],
    stepHelp: {},
    hints: [],

    cause: {
      prompt: "Where is the root cause of the $1015 total?",
      options: [
        { id: "a", text: "readPrice(): it returns the input's text, not a number", correct: true,
          feedback: "Correct. An input's .value is always text, and + on two pieces of text joins them.",
          breakdown: {
            title: "Why this is the cause",
            why: [
              "The console shows typeof is 'string' for both prices.",
              "readPrice() hands back .value, which is always text. + then joins '10' and '15' into '1015'.",
            ],
            visual: { type: "table", caption: "Same + operator, different kinds of values",
              columns: ["Expression", "Result", "What + did"],
              rows: [
                { cells: ["10 + 15", { t: "25", s: "ok" }, "Added two numbers"] },
                { cells: ["'10' + '15'", { t: "'1015'", s: "bad" }, "Joined two pieces of text"] },
              ] },
          } },
        { id: "b", text: "orderTotal(): + is the wrong operator", correct: false, feedback: "Not quite. + is right for adding prices." },
        { id: "c", text: "The prices typed into the form are wrong", correct: false, feedback: "Not quite. 10 and 15 are exactly the prices in the requirement." },
      ],
    },

    evidence: {
      prompt: "Select the lines that support your diagnosis.",
      correct: ["code:2", "log:2", "log:3"],
      items: {
        "code:2": { title: "Where the text comes from", why: "readPrice() returns .value, and an input's value is always a string." },
        "log:2": { title: "Proof they are strings", why: "typeof prints 'string' for both prices." },
        "log:3": { title: "The joined result", why: "'10' + '15' became '1015': text was joined, not added." },
      },
      notClue: "This line is true, but it doesn't help show where or why the total goes wrong.",
    },

    fix: {
      prompt: "Edit line 2 of OrderForm.js so the total is right, then run the tests.",
      edit: {
        file: "code", line: 2, fn: "__run", noun: "orders",

        prelude: "var __inputs = {};\nvar document = { getElementById: function (id) { return { value: __inputs[id] }; } };",
        harness: "function __run(x) { __inputs = x; return orderTotal(); }",
        solution: "  return Number(document.getElementById(inputId).value);",
        show: (v) => (typeof v === "string" ? "'" + v + "' (text)" : String(v)),
        pass: (v, e) => v === e,
        columns: ["Order", "Expected total", "Your code returned", "Pass?"],
        tests: [
          { label: "$10 coffee + $15 pastry", input: { coffee: "10", pastry: "15" }, expect: 25, want: "25" },
          { label: "$4 coffee + $3.50 pastry", input: { coffee: "4", pastry: "3.5" }, expect: 7.5, want: "7.5" },
          { label: "Free coffee + $12 pastry", input: { coffee: "0", pastry: "12" }, expect: 12, want: "12" },
        ],
        solved: {
          title: "Why it works",
          why: [
            "An input's .value is always text, even when it looks like a number.",
            "Number() turns the text into a number, so + adds instead of joining.",
          ],
        },
      },
    },

    explain: {
      sample: "readPrice() returned the inputs' .value, which is text, so + joined '10' and '15' into '1015'. Wrapping it in Number() turns the text into numbers, so + adds them and the total is 25.",
      prompt: "Which statement best explains why your fix works?",
      options: [
        { id: "a", text: "It converts the input text to numbers, so + adds them instead of joining them.", correct: true,
          feedback: "Correct.",
          breakdown: { title: "Text in, numbers out", why: ["Before: '10' + '15' = '1015'.", "After: 10 + 15 = 25."] } },
        { id: "b", text: "It makes the console output shorter.", correct: false, feedback: "Not quite." },
        { id: "c", text: "It changes the prices the customer typed.", correct: false, feedback: "Not quite." },
      ],
    },
    reflectionPrompts: [
      "Describe in your own words how you found the cause this time compared with Scenario 1.",
      "Which step (cause, evidence, fix, explain) felt easiest without help, and which felt hardest?",
    ],
  },
];
