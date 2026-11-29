const KEYS = [
  { label: "AC", action: "clear", type: "utility", aria: "Clear all" },
  { label: "\u232b", action: "backspace", type: "utility", aria: "Backspace" },
  { label: "\u00b1", action: "sign", type: "utility", aria: "Change sign" },
  { label: "\u00f7", action: "operator", value: "divide", type: "operator", aria: "Divide" },

  { label: "7", action: "digit", value: "7" },
  { label: "8", action: "digit", value: "8" },
  { label: "9", action: "digit", value: "9" },
  { label: "\u00d7", action: "operator", value: "multiply", type: "operator", aria: "Multiply" },

  { label: "4", action: "digit", value: "4" },
  { label: "5", action: "digit", value: "5" },
  { label: "6", action: "digit", value: "6" },
  { label: "\u2212", action: "operator", value: "subtract", type: "operator", aria: "Subtract" },

  { label: "1", action: "digit", value: "1" },
  { label: "2", action: "digit", value: "2" },
  { label: "3", action: "digit", value: "3" },
  { label: "+", action: "operator", value: "add", type: "operator", aria: "Add" },

  { label: "0", action: "digit", value: "0", type: "zero" },
  { label: ".", action: "decimal", aria: "Decimal point" },
  { label: "=", action: "equals", type: "equals", aria: "Equals" }
];

class CalculatorKeypad extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    KEYS.forEach((key) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = key.type ? `key key--${key.type}` : "key";
      button.dataset.action = key.action;
      if (key.value) button.dataset.value = key.value;
      if (key.aria) button.setAttribute("aria-label", key.aria);
      button.textContent = key.label;
      this.append(button);
    });
  }
}

customElements.define("calculator-keypad", CalculatorKeypad);
