class CalculatorDisplay extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    const expression = document.createElement("p");
    expression.className = "display__expression";
    expression.id = "expression";
    expression.setAttribute("aria-hidden", "true");
    expression.innerHTML = "&nbsp;";

    const result = document.createElement("p");
    result.className = "display__result";
    result.id = "result";
    result.setAttribute("role", "status");
    result.setAttribute("aria-live", "polite");
    result.setAttribute("aria-atomic", "true");
    result.textContent = "0";

    this.append(expression, result);
  }
}

customElements.define("calculator-display", CalculatorDisplay);
