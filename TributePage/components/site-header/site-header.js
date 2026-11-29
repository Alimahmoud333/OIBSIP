class SiteHeader extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <header class="site-header">
        <nav class="site-nav" aria-label="Page sections">
          <a class="site-nav__brand" href="#top">Alan Turing</a>
          <ul class="site-nav__list">
            <li><a href="#biography">Biography</a></li>
            <li><a href="#timeline">Timeline</a></li>
            <li><a href="#achievements">Achievements</a></li>
            <li><a href="#quote">In his words</a></li>
            <li><a href="#sources">Sources</a></li>
          </ul>
        </nav>
      </header>
    `;
  }
}

customElements.define("site-header", SiteHeader);
