class TaskToolbar extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <section class="toolbar" aria-label="Find and organise tasks">
        <div class="toolbar__search">
          <label class="visually-hidden" for="search-input">Search tasks</label>
          <input class="field" id="search-input" type="search" placeholder="Search tasks" autocomplete="off">
        </div>

        <fieldset class="segmented">
          <legend class="visually-hidden">Show</legend>
          <input type="radio" name="status-filter" id="filter-all" value="all" checked>
          <label for="filter-all">All</label>
          <input type="radio" name="status-filter" id="filter-pending" value="pending">
          <label for="filter-pending">Pending</label>
          <input type="radio" name="status-filter" id="filter-completed" value="completed">
          <label for="filter-completed">Completed</label>
        </fieldset>

        <div class="toolbar__sort">
          <label class="toolbar__sort-label" for="sort-select">Sort by</label>
          <select class="field" id="sort-select">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority-high">Priority: high to low</option>
            <option value="priority-low">Priority: low to high</option>
          </select>
        </div>
      </section>
    `;
  }
}

customElements.define("task-toolbar", TaskToolbar);
