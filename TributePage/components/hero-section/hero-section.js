const COMMONS_PORTRAIT_URL =
  "https://commons.wikimedia.org/wiki/Special:FilePath/Alan_Turing_Aged_16.jpg?width=800";

class HeroSection extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <section class="hero" id="top" aria-labelledby="hero-title">
        <div class="hero__pattern" id="turing-pattern" aria-hidden="true"></div>
        <div class="hero__inner">
          <div class="hero__text">
            <p class="hero__dates">1912&ndash;1954</p>
            <h1 class="hero__title" id="hero-title">Alan Turing</h1>
            <p class="hero__tagline">He worked out what a computer is, helped break the Enigma cipher, and asked whether a machine can think.</p>
            <a class="hero__cta" href="#biography">Read his story</a>
          </div>
          <figure class="hero__portrait" id="portrait">
            <div class="hero__frame">
              <img id="portrait-image"
                   src="assets/images/alan-turing-aged-16.jpg"
                   alt="Black-and-white passport photograph of Alan Turing at about sixteen years old"
                   width="675" height="919">
              <p class="hero__portrait-missing" id="portrait-missing" hidden>Portrait not found. See the README for how to add it.</p>
            </div>
            <figcaption>Alan Turing aged 16, passport photograph, probably 1927. Photographer unknown; public domain. Source: Wikimedia Commons.</figcaption>
          </figure>
        </div>
      </section>
    `;

    this.setUpPortrait();
    drawTuringPattern(this.querySelector("#turing-pattern"));
  }

  setUpPortrait() {
    const image = this.querySelector("#portrait-image");
    const message = this.querySelector("#portrait-missing");
    let triedRemote = false;

    // if the local file is missing, try the same image on Wikimedia once
    const handleFailure = () => {
      if (!triedRemote) {
        triedRemote = true;
        image.src = COMMONS_PORTRAIT_URL;
        return;
      }
      image.hidden = true;
      message.hidden = false;
    };

    image.addEventListener("error", handleFailure);
    if (image.complete && image.naturalWidth === 0) handleFailure();
  }
}

customElements.define("hero-section", HeroSection);
