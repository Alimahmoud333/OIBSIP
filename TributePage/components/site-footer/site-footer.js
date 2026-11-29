class SiteFooter extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <footer class="site-footer" id="sources">
        <div class="section__inner footer__grid">
          <div>
            <h2>Sources</h2>
            <p>The text on this page is written in my own words from the sources below. Dates were checked against more than one of them.</p>
            <ul class="footer__list">
              <li><a href="https://www.britannica.com/biography/Alan-Turing" target="_blank" rel="noopener">Encyclop&aelig;dia Britannica: Alan Turing</a> (B. J. Copeland)</li>
              <li><a href="https://theengineer.co.uk/late-great-engineers-alan-turing" target="_blank" rel="noopener">The Engineer: Late great engineers, Alan Turing</a></li>
              <li><a href="https://www.biography.com/scientists/alan-turing" target="_blank" rel="noopener">Biography.com: Alan Turing</a></li>
              <li><a href="https://en.wikipedia.org/wiki/Alan_Turing" target="_blank" rel="noopener">Wikipedia: Alan Turing</a></li>
              <li>A. M. Turing, &ldquo;Computing Machinery and Intelligence&rdquo;, <cite>Mind</cite> 59 (236), October 1950, pp. 433&ndash;460</li>
            </ul>
          </div>
          <div>
            <h2>Image credit</h2>
            <p>Portrait: <a href="https://commons.wikimedia.org/wiki/File:Alan_Turing_Aged_16.jpg" target="_blank" rel="noopener"><em>Alan Turing Aged 16</em></a>, photographer unknown, via Wikimedia Commons. Public domain (published before 1931).</p>
            <p class="footer__note">This is an educational tribute made as a web development exercise. It is not affiliated with any institution.</p>
            <a class="footer__top" href="#top">Back to the top</a>
          </div>
        </div>
      </footer>
    `;
  }
}

customElements.define("site-footer", SiteFooter);
