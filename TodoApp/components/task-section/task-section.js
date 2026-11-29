class TaskSection extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    const name = this.getAttribute("name");
    const heading = this.getAttribute("heading");
    const modifier = name === "completed" ? " task-section--completed" : "";

    this.innerHTML = `
      <section class="task-section${modifier}" id="${name}-section" aria-labelledby="${name}-title">
        <h2 class="task-section__title" id="${name}-title"><span class="count" id="${name}-count">0</span></h2>
        <ul class="task-list" id="${name}-list"></ul>
        <p class="empty" id="${name}-empty" hidden></p>
      </section>
    `;

    this.querySelector(".task-section__title").prepend(`${heading} `);
  }
}

customElements.define("task-section", TaskSection);
