# Calculator

A calculator that runs in the browser, written with HTML, CSS and vanilla JavaScript. Calculations are handled by a small state machine (`js/calculator-engine.js`), so `eval()` is never used.

Part of the OASIS INFOBYTE Web Development Level 2 internship (OIBSIP).

## Overview

You type a number, choose an operator, type another number and press equals. Choosing a second operator before pressing equals evaluates the pending operation first, so `2 + 3 x` shows `5` and waits for the next number.

The logic and the interface are kept apart. `js/calculator-engine.js` contains pure functions that take a state and return a new one, with no access to the page. `js/app.js` connects those functions to the buttons, the keyboard and the display.

## Features

- Display with a running expression line and the current value
- Digits 0 to 9 and one decimal point per number
- Addition, subtraction, multiplication and division
- Equals, clear (AC), backspace and change sign
- Operator chaining, and replacing an operator that was just entered
- Calculating on from a result (`2 + 2 = x 3 =` gives `12`)
- Division by zero shows "Can't divide by zero"; typing a digit afterwards starts a new calculation
- Floating point noise is rounded away, so `0.1 + 0.2` shows `0.3`
- Numbers are limited to 15 digits; very large or very small results switch to exponent form
- Thousands separators on the display
- Keyboard support
- Responsive layout for phone, tablet and desktop

## Technologies

- HTML5
- CSS3 (Grid for the keypad, custom properties for colours)
- Vanilla JavaScript, including the native Custom Elements API
- Node.js, only to run the logic tests

## Folder structure

```
WebDev-L2-Calculator/
  index.html
  components/
    calculator-display/
      calculator-display.css
      calculator-display.js
    calculator-keypad/
      calculator-keypad.css
      calculator-keypad.js
    keyboard-hint/
      keyboard-hint.css
      keyboard-hint.js
  css/
    base.css
  js/
    calculator-engine.js
    app.js
  assets/
    favicon.svg
  tests/
    engine.test.js
  docs/
    screenshots/
  README.md
```

## Components

The page is assembled from three custom elements. Each one has its own folder with a `.js` file (the markup) and a `.css` file (its styles).

| Element | Purpose |
| --- | --- |
| `<calculator-display>` | The screen: expression line and result |
| `<calculator-keypad>` | The 19 keys, generated from a list in the component |
| `<keyboard-hint>` | The line of keyboard shortcuts under the calculator |

`index.html` only places the tags and loads the files:

```html
<calculator-display class="display" id="display"></calculator-display>
<calculator-keypad class="keypad" id="keypad"></calculator-keypad>
```

The components use the browser's built-in Custom Elements API, so there is no framework and no build step, and the page still opens directly from the file system.

To add a component, create `components/<name>/<name>.js` with a class that extends `HTMLElement`, register it with `customElements.define("<name>", ClassName)`, add its CSS file, and add one `<link>` and one `<script>` tag to `index.html`.

## How to run

No installation is needed. Open `index.html` in a browser.

To use a local server instead:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## How to use

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Digits | digit keys | `0` to `9` |
| Decimal point | `.` | `.` or `,` |
| Operators | `+` `-` `x` `/` | `+` `-` `*` (or `x`) `/` |
| Calculate | `=` | `Enter` or `=` |
| Delete last character | backspace key | `Backspace` |
| Clear everything | `AC` | `Esc`, `Delete` or `C` |
| Change sign | `+/-` | not mapped |

## Tests

The calculation logic has a test file that needs only Node.js (version 18 or newer) and no packages:

```bash
node tests/engine.test.js
```

It covers the four operations, decimals, chaining, backspace, clear, sign change, division by zero, the digit limit and number formatting. The interface has no automated tests; it can be checked by hand using the table above.

## Screenshots

![Calculator on desktop](docs/screenshots/desktop.png)

![Calculator on mobile](docs/screenshots/mobile.png)

## Learning outcomes

- Keeping logic and interface in separate files so the logic can be tested without a browser
- Modelling a calculator as state changes instead of evaluating a string
- Dealing with floating point rounding, division by zero and input limits
- Laying out a keypad with CSS Grid and adapting it to different screen sizes
- Splitting a page into reusable components with the Custom Elements API
- Using `addEventListener` and event delegation instead of inline `onclick`
- Supporting keyboard input and basic accessibility (focus styles, labels, live regions)
