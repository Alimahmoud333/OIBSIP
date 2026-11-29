class BiographySection extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <section class="section section--frost" id="biography" aria-labelledby="biography-title">
        <div class="section__inner biography">
          <div class="biography__text">
            <h2 id="biography-title">A short life of long ideas</h2>

            <p>Alan Mathison Turing was born on 23 June 1912 in Maida Vale, London. His father worked in the Indian Civil Service, so much of his childhood was spent in England while his parents were abroad. At Sherborne School he was already drawn to mathematics and science, and he formed a close friendship there with a fellow pupil, Christopher Morcom, who died in 1930.</p>

            <p>He studied mathematics at King&rsquo;s College, Cambridge. In 1936 he published a paper on the <em>Entscheidungsproblem</em>, the question of whether a fixed procedure could decide the truth of every mathematical statement. To answer it, he described an imagined machine that follows simple rules on a strip of tape, and he showed that no such procedure exists. The logician Alonzo Church had reached an equivalent result by a different route, and Turing went to Princeton to work with him, finishing his PhD in 1938.</p>

            <p>When Britain entered the Second World War, Turing reported to Bletchley Park, home of the Government Code and Cypher School, on 4 September 1939. He became head of Hut 8, which worked on German naval Enigma messages. Building on earlier Polish work, he specified the electromechanical <em>bombe</em> that helped find Enigma settings, and he devised statistical methods to speed up the search. Historians regard the naval Enigma breaks as an important factor in the Battle of the Atlantic. Because the work was covered by the Official Secrets Act, little of it was public in his lifetime.</p>

            <p>After the war he designed a stored-program computer, the ACE, at the National Physical Laboratory, then moved to the University of Manchester in 1948. In 1950 he published &ldquo;Computing Machinery and Intelligence&rdquo;, which proposed what is now called the Turing test, and in 1952 he turned to biology with a mathematical account of how patterns such as spots and stripes can form. That same year he was prosecuted for homosexual acts, which were then a crime in Britain, and accepted hormone treatment as an alternative to prison. He died on 7 June 1954 at the age of 41. An inquest recorded suicide, although some later writers have pointed out that the evidence is also consistent with accidental poisoning. The British government apologised publicly in 2009, and he received a royal pardon in 2013.</p>
          </div>

          <aside class="facts" aria-label="Alan Turing at a glance">
            <h3>At a glance</h3>
            <dl>
              <div><dt>Born</dt><dd>23 June 1912, Maida Vale, London</dd></div>
              <div><dt>Died</dt><dd>7 June 1954, Wilmslow, Cheshire</dd></div>
              <div><dt>Education</dt><dd>Sherborne School; King&rsquo;s College, Cambridge; Princeton University (PhD, 1938)</dd></div>
              <div><dt>Worked at</dt><dd>Bletchley Park; National Physical Laboratory; University of Manchester</dd></div>
              <div><dt>Honours</dt><dd>Smith&rsquo;s Prize (1936); Fellow of the Royal Society (1951); OBE</dd></div>
            </dl>
          </aside>
        </div>
      </section>
    `;
  }
}

customElements.define("biography-section", BiographySection);
