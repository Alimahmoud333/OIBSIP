class QuoteSection extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <section class="section section--blueprint quote" id="quote" aria-labelledby="quote-title">
        <div class="section__inner">
          <h2 class="visually-hidden" id="quote-title">In his own words</h2>
          <figure class="quote__figure">
            <blockquote class="quote__text">
              <p>We can only see a short distance ahead, but we can see plenty there that needs to be done.</p>
            </blockquote>
            <figcaption class="quote__source">Alan Turing, the closing sentence of &ldquo;Computing Machinery and Intelligence&rdquo;, <cite>Mind</cite> 59 (236), 1950</figcaption>
          </figure>
        </div>
      </section>
    `;
  }
}

customElements.define("quote-section", QuoteSection);
