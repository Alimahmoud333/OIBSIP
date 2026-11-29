const TIMELINE_EVENTS = [
  { datetime: "1912-06-23", date: "23 June 1912", title: "Born in London", text: "He is born in Maida Vale, London. A blue plaque now marks the house." },
  { datetime: "1936", date: "1936", title: "“On Computable Numbers”", text: "He describes the abstract machine that now bears his name and proves that some mathematical questions cannot be settled by any fixed procedure." },
  { datetime: "1938-06", date: "1936–1938", title: "Princeton", text: "He studies under Alonzo Church at the Institute for Advanced Study and receives his PhD in June 1938 for a thesis titled <em>Systems of Logic Based on Ordinals</em>." },
  { datetime: "1939-09-04", date: "4 September 1939", title: "Arrives at Bletchley Park", text: "He reports for full-time codebreaking duty the day after Britain declares war on Germany." },
  { datetime: "1940-03-18", date: "18 March 1940", title: "First bombe installed", text: "The first of the electromechanical machines built to his specification, to help find Enigma settings, goes into service at Bletchley Park." },
  { datetime: "1945", date: "1945", title: "Designs the ACE", text: "At the National Physical Laboratory he produces a detailed design for the Automatic Computing Engine, an electronic stored-program computer." },
  { datetime: "1948", date: "1948", title: "Moves to Manchester", text: "He joins the Computing Machine Laboratory at the University of Manchester and works on the early Manchester computers." },
  { datetime: "1950", date: "1950", title: "The imitation game", text: "His paper “Computing Machinery and Intelligence” appears in the journal <em>Mind</em> and asks whether machines can think." },
  { datetime: "1951", date: "1951", title: "Fellow of the Royal Society", text: "He is elected to the Royal Society, Britain’s national academy of sciences." },
  { datetime: "1952", date: "1952", title: "The chemical basis of morphogenesis", text: "He publishes a mathematical model showing how chemical reactions and diffusion can produce patterns in living tissue." },
  { datetime: "1952", date: "1952", title: "Prosecuted", text: "He is convicted of “gross indecency” under the law of the time and accepts hormone treatment instead of prison. His security clearance is removed." },
  { datetime: "1954-06-07", date: "7 June 1954", title: "Death", text: "He dies at his home in Wilmslow, Cheshire, aged 41." },
  { datetime: "2009", date: "2009", title: "Public apology", text: "Prime Minister Gordon Brown apologises on behalf of the British government for the way Turing was treated." },
  { datetime: "2013-12-24", date: "24 December 2013", title: "Royal pardon", text: "Queen Elizabeth II grants Turing a posthumous pardon." },
  { datetime: "2017", date: "2017", title: "The “Alan Turing law”", text: "A UK law retroactively pardons men who were cautioned or convicted under the historical laws against homosexual acts." }
];

class TimelineSection extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    const items = TIMELINE_EVENTS.map((event) => `
          <li class="timeline__item">
            <time class="timeline__date" datetime="${event.datetime}">${event.date}</time>
            <div class="timeline__body">
              <h3>${event.title}</h3>
              <p>${event.text}</p>
            </div>
          </li>`).join("");

    this.innerHTML = `
      <section class="section section--white" id="timeline" aria-labelledby="timeline-title">
        <div class="section__inner">
          <h2 id="timeline-title">Timeline</h2>
          <ol class="timeline">${items}
          </ol>
        </div>
      </section>
    `;
  }
}

customElements.define("timeline-section", TimelineSection);
