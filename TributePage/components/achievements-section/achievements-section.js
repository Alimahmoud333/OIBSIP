const ACHIEVEMENTS = [
  { title: "A definition of computation", text: "The Turing machine gave mathematicians a precise meaning for “algorithm”. It is still the standard model in the theory of computation, and it underlies the idea of a general-purpose computer." },
  { title: "Breaking naval Enigma", text: "At Bletchley Park he specified the bombe and developed statistical techniques that sped up codebreaking. The intelligence from decrypted messages was codenamed Ultra." },
  { title: "Early computer design", text: "His ACE design set out how an electronic stored-program computer could be built. At Manchester he contributed to software for some of the first working electronic computers." },
  { title: "Machine intelligence", text: "The imitation game, now called the Turing test, gave researchers a practical way to discuss whether a machine could be said to think. It remains a reference point in debates about artificial intelligence." },
  { title: "Mathematical biology", text: "His 1952 paper explained how pattern could arise from chemicals that react and spread. It also predicted oscillating chemical reactions of the kind later observed in the 1960s. The pattern behind this page’s header comes from a simple model of that idea." }
];

class AchievementsSection extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    const cards = ACHIEVEMENTS.map((item) => `
          <article class="achievement">
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </article>`).join("");

    this.innerHTML = `
      <section class="section section--manila" id="achievements" aria-labelledby="achievements-title">
        <div class="section__inner">
          <h2 id="achievements-title">What he contributed</h2>
          <div class="achievements">${cards}
          </div>
          <p class="honours">The Association for Computing Machinery&rsquo;s Turing Award, the highest honour in computer science, is named after him.</p>
        </div>
      </section>
    `;
  }
}

customElements.define("achievements-section", AchievementsSection);
