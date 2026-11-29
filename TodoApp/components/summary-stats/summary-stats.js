class SummaryStats extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <section class="summary" aria-label="Summary">
        <div class="stat">
          <p class="stat__label">Pending</p>
          <p class="stat__value" id="stat-pending">0</p>
        </div>
        <div class="stat">
          <p class="stat__label">Completed</p>
          <p class="stat__value" id="stat-completed">0</p>
        </div>
        <div class="stat stat--progress">
          <p class="stat__label">Progress</p>
          <p class="stat__value" id="stat-percent">0%</p>
          <div class="progress" role="progressbar" aria-label="Share of tasks completed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="progress">
            <div class="progress__bar" id="progress-bar"></div>
          </div>
        </div>
      </section>
    `;
  }
}

customElements.define("summary-stats", SummaryStats);
