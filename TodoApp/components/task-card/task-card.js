const TaskCard = (function () {
  const PRIORITY_LABELS = { low: "Low", medium: "Medium", high: "High" };
  const createElement = DomUtils.createElement;
  const formatTimestamp = DomUtils.formatTimestamp;

  function create(task, isEditing) {
    if (isEditing) {
      return buildEditItem(task);
    }

    const item = createElement(
      "li",
      "task-card task-card--" + task.priority + (task.completed ? " is-completed" : "")
    );
    item.dataset.id = task.id;

    const checkLabel = createElement("label", "task-card__check");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.dataset.action = "toggle";
    checkbox.setAttribute(
      "aria-label",
      (task.completed ? "Move back to pending: " : "Mark as completed: ") + task.title
    );
    const checkBox = createElement("span", "task-card__check-box");
    checkBox.setAttribute("aria-hidden", "true");
    checkLabel.appendChild(checkbox);
    checkLabel.appendChild(checkBox);

    const body = createElement("div", "task-card__body");
    // createElement uses textContent, so a title like <b>x</b> shows as text
    body.appendChild(createElement("p", "task-card__title", task.title));

    const meta = createElement("div", "task-card__meta");
    meta.appendChild(
      createElement("span", "badge badge--" + task.priority, PRIORITY_LABELS[task.priority] + " priority")
    );
    const created = createElement("time", "task-card__time", "Created " + formatTimestamp(task.createdAt));
    created.dateTime = task.createdAt;
    meta.appendChild(created);
    if (task.completed && task.completedAt) {
      const completed = createElement(
        "time",
        "task-card__time task-card__time--done",
        "Completed " + formatTimestamp(task.completedAt)
      );
      completed.dateTime = task.completedAt;
      meta.appendChild(completed);
    }
    body.appendChild(meta);

    const actions = createElement("div", "task-card__actions");
    actions.appendChild(buildActionButton("edit", "Edit", "Edit task: " + task.title));
    if (task.completed) {
      actions.appendChild(buildActionButton("toggle", "Restore", "Restore to pending: " + task.title));
    }
    actions.appendChild(buildActionButton("delete", "Delete", "Delete task: " + task.title, "button--danger-text"));

    item.appendChild(checkLabel);
    item.appendChild(body);
    item.appendChild(actions);
    return item;
  }

  function buildActionButton(action, label, ariaLabel, extraClass) {
    const button = createElement("button", "button button--small " + (extraClass || ""), label);
    button.type = "button";
    button.dataset.action = action;
    button.setAttribute("aria-label", ariaLabel);
    return button;
  }

  function buildEditItem(task) {
    const item = createElement("li", "task-card task-card--editing task-card--" + task.priority);
    item.dataset.id = task.id;

    const form = createElement("form", "edit-form");
    form.noValidate = true;

    const inputId = "edit-input-" + Date.now();
    const label = createElement("label", "visually-hidden", "Edit task title");
    label.htmlFor = inputId;
    const input = createElement("input", "field edit-form__input");
    input.type = "text";
    input.id = inputId;
    input.value = task.title;
    input.autocomplete = "off";
    input.dataset.role = "edit-title";

    const select = createElement("select", "field edit-form__priority");
    select.setAttribute("aria-label", "Priority");
    select.dataset.role = "edit-priority";
    TaskCore.PRIORITIES.forEach(function (priority) {
      const option = createElement("option", "", PRIORITY_LABELS[priority] + " priority");
      option.value = priority;
      option.selected = priority === task.priority;
      select.appendChild(option);
    });

    const buttons = createElement("div", "edit-form__buttons");
    const save = createElement("button", "button button--primary button--small", "Save");
    save.type = "submit";
    const cancel = createElement("button", "button button--small", "Cancel");
    cancel.type = "button";
    cancel.dataset.action = "cancel-edit";
    buttons.appendChild(save);
    buttons.appendChild(cancel);

    const error = createElement("p", "field-error");
    error.setAttribute("role", "alert");
    error.hidden = true;
    error.dataset.role = "edit-error";

    form.appendChild(label);
    form.appendChild(input);
    form.appendChild(select);
    form.appendChild(buttons);
    form.appendChild(error);
    item.appendChild(form);
    return item;
  }

  return { create };
})();
