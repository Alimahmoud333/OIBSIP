(function () {
  "use strict";

  var engine = window.CalculatorEngine;
  var state = engine.createInitialState();

  var keypad = document.getElementById("keypad");
  var resultDisplay = document.getElementById("result");
  var expressionDisplay = document.getElementById("expression");
  var displayPanel = document.getElementById("display");

  var KEY_TO_OPERATOR = {
    "+": "add",
    "-": "subtract",
    "*": "multiply",
    "x": "multiply",
    "X": "multiply",
    "/": "divide"
  };

  function dispatch(action, value) {
    switch (action) {
      case "digit":
        state = engine.inputDigit(state, value);
        break;
      case "decimal":
        state = engine.inputDecimal(state);
        break;
      case "operator":
        state = engine.chooseOperator(state, value);
        break;
      case "equals":
        state = engine.calculate(state);
        break;
      case "clear":
        state = engine.clearAll();
        break;
      case "backspace":
        state = engine.backspace(state);
        break;
      case "sign":
        state = engine.toggleSign(state);
        break;
      default:
        return;
    }
    render();
  }

  function render() {
    var isError = Boolean(state.errorMessage);
    var text = isError
      ? state.errorMessage
      : engine.formatDisplayValue(state.currentValue);

    resultDisplay.textContent = text;
    expressionDisplay.textContent = state.expressionText || "\u00a0";

    displayPanel.classList.toggle("is-error", isError);
    resultDisplay.classList.toggle("is-long", !isError && text.length > 11);
    resultDisplay.classList.toggle("is-very-long", !isError && text.length > 16);
    resultDisplay.classList.toggle("is-message", isError);
  }

  keypad.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    dispatch(button.dataset.action, button.dataset.value);
  });

  function findButtonForKey(action, value) {
    var selector = 'button[data-action="' + action + '"]';
    if (value !== undefined) {
      selector += '[data-value="' + value + '"]';
    }
    return keypad.querySelector(selector);
  }

  function flashButton(button) {
    if (!button) {
      return;
    }
    button.classList.add("is-pressed");
    window.setTimeout(function () {
      button.classList.remove("is-pressed");
    }, 120);
  }

  function handleKeyboard(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    var key = event.key;
    var action = null;
    var value;

    if (/^[0-9]$/.test(key)) {
      action = "digit";
      value = key;
    } else if (key === "." || key === ",") {
      action = "decimal";
    } else if (KEY_TO_OPERATOR[key]) {
      action = "operator";
      value = KEY_TO_OPERATOR[key];
    } else if (key === "Enter" || key === "=") {
      action = "equals";
    } else if (key === "Backspace") {
      action = "backspace";
    } else if (key === "Escape" || key === "Delete" || key === "c" || key === "C") {
      action = "clear";
    }

    if (action === null) {
      return;
    }

    // stops Enter from re-clicking a focused button and / from opening quick find
    event.preventDefault();
    flashButton(findButtonForKey(action, value));
    dispatch(action, value);
  }

  document.addEventListener("keydown", handleKeyboard);

  render();
})();
