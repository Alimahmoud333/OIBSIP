class TaskForm extends HTMLElement {
  connectedCallback() {
    if (this.hasChildNodes()) return;

    this.innerHTML = `
      <form class="add-form" id="add-form" novalidate>
        <label class="add-form__label" for="task-input">New task</label>
        <div class="add-form__row">
          <input class="field add-form__input" id="task-input" name="title" type="text" autocomplete="off" placeholder="What needs doing?" aria-describedby="task-error">
          <label class="visually-hidden" for="priority-input">Priority</label>
          <select class="field add-form__priority" id="priority-input" name="priority">
            <option value="low">Low priority</option>
            <option value="medium" selected>Medium priority</option>
            <option value="high">High priority</option>
          </select>
          <button class="button button--primary" type="submit">Add task</button>
        </div>
        <p class="field-error" id="task-error" role="alert" hidden></p>
      </form>
    `;
  }
}

customElements.define("task-form", TaskForm);
