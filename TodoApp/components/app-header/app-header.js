class AppHeader extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <header class="app-header">
        <div class="app-header__inner">
          <h1 class="app-header__title">Taskboard</h1>
          <p class="app-header__date" id="today-date"></p>
        </div>
      </header>
    `;
  }
}

customElements.define("app-header", AppHeader);
