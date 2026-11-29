const assert = require("node:assert/strict");
const E = require("../js/calculator-engine.js");

function press(keys) {
  let s = E.createInitialState();
  for (const k of keys.split(" ")) {
    if (/^\d$/.test(k)) s = E.inputDigit(s, k);
    else if (k === ".") s = E.inputDecimal(s);
    else if (k === "+") s = E.chooseOperator(s, "add");
    else if (k === "-") s = E.chooseOperator(s, "subtract");
    else if (k === "*") s = E.chooseOperator(s, "multiply");
    else if (k === "/") s = E.chooseOperator(s, "divide");
    else if (k === "=") s = E.calculate(s);
    else if (k === "C") s = E.clearAll();
    else if (k === "B") s = E.backspace(s);
    else if (k === "S") s = E.toggleSign(s);
  }
  return s;
}
const shown = (keys) => { const s = press(keys); return s.errorMessage || s.currentValue; };

const cases = [
  ["addition",             "1 2 + 3 =",        "15"],
  ["subtraction",          "9 - 4 =",          "5"],
  ["negative result",      "3 - 8 =",          "-5"],
  ["multiplication",       "6 * 7 =",          "42"],
  ["division",             "8 / 4 =",          "2"],
  ["decimal add (0.1+0.2)","0 . 1 + 0 . 2 =",  "0.3"],
  ["decimal multiply",     "1 . 5 * 2 =",      "3"],
  ["leading decimal",      ". 5 + . 5 =",      "1"],
  ["one decimal point only","1 . 2 . 3",       "1.23"],
  ["chaining left-to-right","2 + 3 * 4 =",     "20"],
  ["chain shows interim",  "2 + 3 -",          "5"],
  ["operator replaced",    "5 + * 3 =",        "15"],
  ["backspace",            "1 2 3 B",          "12"],
  ["backspace to zero",    "5 B",              "0"],
  ["backspace negative",   "5 S B",            "0"],
  ["clear",                "9 9 + 1 C",        "0"],
  ["divide by zero",       "5 / 0 =",          "Can\u2019t divide by zero"],
  ["divide by zero chain", "5 / 0 +",          "Can\u2019t divide by zero"],
  ["recover after error",  "5 / 0 = 7",        "7"],
  ["new number after =",   "2 + 2 = 9",        "9"],
  ["continue after =",     "2 + 2 = * 3 =",    "12"],
  ["sign toggle",          "4 S",              "-4"],
  ["sign toggle twice",    "4 S S",            "4"],
  ["no double leading 0",  "0 0 7",            "7"],
  ["equals with nothing",  "=",                "0"],
  ["decimal after result", "1 + 1 = .",        "0."],
  ["digit limit (15)",     "1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1", "111111111111111"],
  ["large result uses exponent", "9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 * 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 =", "1e+30"],
];

let failed = 0;
for (const [name, keys, expected] of cases) {
  const actual = shown(keys);
  try { assert.equal(actual, expected); console.log("PASS", name); }
  catch { failed++; console.log("FAIL", name, "| keys:", keys, "| expected:", expected, "| got:", actual); }
}
assert.equal(E.formatDisplayValue("1234567.891"), "1,234,567.891");
assert.equal(E.formatDisplayValue("-1000"), "-1,000");
console.log(failed ? `\n${failed} test(s) failed` : `\nAll ${cases.length + 2} checks passed`);
process.exit(failed ? 1 : 0);
