(function (root) {
  "use strict";

  // keeps long numbers from overflowing the display
  var MAX_DIGITS = 15;
  // rounding to 12 digits hides float noise like 0.1 + 0.2
  var SIGNIFICANT_DIGITS = 12;

  var OPERATOR_SYMBOLS = {
    add: "+",
    subtract: "\u2212",
    multiply: "\u00d7",
    divide: "\u00f7"
  };

  function createInitialState() {
    return {
      currentValue: "0",
      previousValue: null,
      operator: null,
      shouldOverwrite: false,
      errorMessage: null,
      expressionText: ""
    };
  }

  function copyState(state, changes) {
    var next = {};
    Object.keys(state).forEach(function (key) {
      next[key] = state[key];
    });
    Object.keys(changes).forEach(function (key) {
      next[key] = changes[key];
    });
    return next;
  }

  function errorState(message) {
    var state = createInitialState();
    state.errorMessage = message;
    return state;
  }

  function numberToString(value) {
    var absolute = Math.abs(value);
    if (absolute !== 0 && (absolute >= 1e15 || absolute < 1e-9)) {
      var exponential = value.toExponential(6);

      return exponential.replace(/\.?0+e/, "e");
    }
    return String(value);
  }

  function applyOperator(operator, left, right) {
    var result;
    if (operator === "add") {
      result = left + right;
    } else if (operator === "subtract") {
      result = left - right;
    } else if (operator === "multiply") {
      result = left * right;
    } else if (operator === "divide") {
      if (right === 0) {
        return { error: "Can\u2019t divide by zero" };
      }
      result = left / right;
    } else {
      return { error: "Unknown operation" };
    }

    if (!isFinite(result)) {
      return { error: "Result is too large" };
    }
    var rounded = Number(result.toPrecision(SIGNIFICANT_DIGITS));

    return { value: rounded === 0 ? 0 : rounded };
  }

  function countDigits(text) {
    return text.replace(/[^0-9]/g, "").length;
  }

  function inputDigit(state, digit) {
    if (state.errorMessage) {
      state = createInitialState();
    }
    if (!/^[0-9]$/.test(digit)) {
      return state;
    }
    if (state.shouldOverwrite) {
      return copyState(state, {
        currentValue: digit,
        shouldOverwrite: false,

        expressionText: state.operator ? state.expressionText : ""
      });
    }
    if (state.currentValue === "0") {
      return copyState(state, { currentValue: digit });
    }
    if (state.currentValue === "-0") {
      return copyState(state, { currentValue: "-" + digit });
    }
    if (countDigits(state.currentValue) >= MAX_DIGITS) {
      return state;
    }
    return copyState(state, { currentValue: state.currentValue + digit });
  }

  function inputDecimal(state) {
    if (state.errorMessage) {
      state = createInitialState();
    }
    if (state.shouldOverwrite) {
      return copyState(state, {
        currentValue: "0.",
        shouldOverwrite: false,
        expressionText: state.operator ? state.expressionText : ""
      });
    }
    if (state.currentValue.indexOf(".") !== -1) {
      return state;
    }
    if (countDigits(state.currentValue) >= MAX_DIGITS) {
      return state;
    }
    return copyState(state, { currentValue: state.currentValue + "." });
  }

  function buildPendingExpression(previousValue, operator) {
    return formatDisplayValue(previousValue) + " " + OPERATOR_SYMBOLS[operator];
  }

  function chooseOperator(state, operator) {
    if (state.errorMessage || !OPERATOR_SYMBOLS[operator]) {
      return state;
    }

    if (state.operator && state.shouldOverwrite && state.previousValue !== null) {
      return copyState(state, {
        operator: operator,
        expressionText: buildPendingExpression(state.previousValue, operator)
      });
    }

    if (state.operator && state.previousValue !== null) {
      var outcome = applyOperator(
        state.operator,
        Number(state.previousValue),
        Number(state.currentValue)
      );
      if (outcome.error) {
        return errorState(outcome.error);
      }
      var chained = numberToString(outcome.value);
      return copyState(state, {
        currentValue: chained,
        previousValue: chained,
        operator: operator,
        shouldOverwrite: true,
        expressionText: buildPendingExpression(chained, operator)
      });
    }

    return copyState(state, {
      previousValue: state.currentValue,
      operator: operator,
      shouldOverwrite: true,
      expressionText: buildPendingExpression(state.currentValue, operator)
    });
  }

  function calculate(state) {
    if (state.errorMessage || !state.operator || state.previousValue === null) {
      return state;
    }
    var outcome = applyOperator(
      state.operator,
      Number(state.previousValue),
      Number(state.currentValue)
    );
    if (outcome.error) {
      return errorState(outcome.error);
    }
    var expression =
      formatDisplayValue(state.previousValue) +
      " " +
      OPERATOR_SYMBOLS[state.operator] +
      " " +
      formatDisplayValue(state.currentValue) +
      " =";
    return {
      currentValue: numberToString(outcome.value),
      previousValue: null,
      operator: null,
      shouldOverwrite: true,
      errorMessage: null,
      expressionText: expression
    };
  }

  function clearAll() {
    return createInitialState();
  }

  function backspace(state) {
    if (state.errorMessage) {
      return createInitialState();
    }
    if (state.shouldOverwrite) {
      return state;
    }
    var shortened = state.currentValue.slice(0, -1);
    if (shortened === "" || shortened === "-") {
      shortened = "0";
    }
    return copyState(state, { currentValue: shortened });
  }

  function toggleSign(state) {
    if (state.errorMessage || state.currentValue === "0") {
      return state;
    }
    var flipped =
      state.currentValue.charAt(0) === "-"
        ? state.currentValue.slice(1)
        : "-" + state.currentValue;
    return copyState(state, { currentValue: flipped });
  }

  function formatDisplayValue(valueText) {
    if (valueText === null || valueText === undefined) {
      return "";
    }
    if (/e/i.test(valueText)) {
      return valueText;
    }
    var isNegative = valueText.charAt(0) === "-";
    var unsigned = isNegative ? valueText.slice(1) : valueText;
    var parts = unsigned.split(".");
    var integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    var formatted = parts.length > 1 ? integerPart + "." + parts[1] : integerPart;
    return (isNegative ? "-" : "") + formatted;
  }

  var api = {
    OPERATOR_SYMBOLS: OPERATOR_SYMBOLS,
    createInitialState: createInitialState,
    inputDigit: inputDigit,
    inputDecimal: inputDecimal,
    chooseOperator: chooseOperator,
    calculate: calculate,
    clearAll: clearAll,
    backspace: backspace,
    toggleSign: toggleSign,
    formatDisplayValue: formatDisplayValue
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CalculatorEngine = api;
  }
})(typeof window !== "undefined" ? window : this);
