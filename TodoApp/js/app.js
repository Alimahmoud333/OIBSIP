(function () {
  "use strict";

  var Core = window.TaskCore;
  var Store = window.TaskStorage;
  var createElement = DomUtils.createElement;

  var TOAST_LIFETIME_MS = 3500;
  var ERROR_TOAST_LIFETIME_MS = 7000;
  var MAX_TOASTS = 2;

  var tasks = [];
  var preferences = { status: "all", sort: "newest" };
  var searchQuery = "";
  var editingTaskId = null;
  var taskIdToDelete = null;

  function byId(id) {
    return document.getElementById(id);
  }
  var addForm = byId("add-form");
  var taskInput = byId("task-input");
  var priorityInput = byId("priority-input");
  var addError = byId("task-error");
  var searchInput = byId("search-input");
  var sortSelect = byId("sort-select");
  var statusRadios = document.querySelectorAll('input[name="status-filter"]');
  var pendingSection = byId("pending-section");
  var completedSection = byId("completed-section");
  var pendingList = byId("pending-list");
  var completedList = byId("completed-list");
  var pendingEmpty = byId("pending-empty");
  var completedEmpty = byId("completed-empty");
  var confirmDialog = byId("confirm-dialog");
  var confirmTaskTitle = byId("confirm-task-title");
  var toastRegion = byId("toast-region");

  function findTask(taskId) {
    for (var i = 0; i < tasks.length; i++) {
      if (tasks[i].id === taskId) {
        return i;
      }
    }
    return -1;
  }

  function findCard(taskId) {
    var cards = document.querySelectorAll(".task-card");
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].dataset.id === taskId) {
        return cards[i];
      }
    }
    return null;
  }

  function focusInCard(taskId, selector) {
    var card = findCard(taskId);
    var target = card ? card.querySelector(selector) : null;
    if (target) {
      target.focus();
    }
  }

  function notify(message, kind) {
    var toast = createElement("div", "toast toast--" + (kind || "info"), message);
    toastRegion.appendChild(toast);
    while (toastRegion.children.length > MAX_TOASTS) {
      toastRegion.removeChild(toastRegion.firstChild);
    }
    window.setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, kind === "error" ? ERROR_TOAST_LIFETIME_MS : TOAST_LIFETIME_MS);
  }

  function showFieldError(errorElement, inputElement, message) {
    errorElement.textContent = message;
    errorElement.hidden = false;
    inputElement.setAttribute("aria-invalid", "true");
  }

  function clearFieldError(errorElement, inputElement) {
    errorElement.textContent = "";
    errorElement.hidden = true;
    inputElement.removeAttribute("aria-invalid");
  }

  function persistTasks() {
    if (!Store.saveTasks(tasks)) {
      notify(
        "Your changes could not be saved in this browser. They will be lost when you close the page.",
        "error"
      );
    }
  }

  function fillList(listElement, items) {
    var fragment = document.createDocumentFragment();
    items.forEach(function (task) {
      fragment.appendChild(TaskCard.create(task, task.id === editingTaskId));
    });
    listElement.textContent = "";
    listElement.appendChild(fragment);
  }

  function setEmptyMessage(element, message) {
    element.textContent = message;
    element.hidden = message === "";
  }

  function render() {
    var counts = Core.countByStatus(tasks);
    var percent = counts.total === 0 ? 0 : Math.round((counts.completed / counts.total) * 100);

    byId("stat-pending").textContent = counts.pending;
    byId("stat-completed").textContent = counts.completed;
    byId("stat-percent").textContent = percent + "%";
    byId("pending-count").textContent = counts.pending;
    byId("completed-count").textContent = counts.completed;
    byId("progress").setAttribute("aria-valuenow", String(percent));
    byId("progress-bar").style.width = percent + "%";

    var visible = Core.filterTasks(tasks, { status: "all", query: searchQuery });
    var pendingItems = Core.sortTasks(
      visible.filter(function (task) { return !task.completed; }),
      preferences.sort,
      "createdAt"
    );
    var completedItems = Core.sortTasks(
      visible.filter(function (task) { return task.completed; }),
      preferences.sort,
      "completedAt"
    );

    pendingSection.hidden = preferences.status === "completed";
    completedSection.hidden = preferences.status === "pending";

    fillList(pendingList, pendingItems);
    fillList(completedList, completedItems);

    var query = Core.normalizeTitle(searchQuery);

    var pendingMessage = "";
    if (pendingItems.length === 0) {
      if (query !== "" && counts.pending > 0) {
        pendingMessage = "No pending tasks match \u201c" + query + "\u201d.";
      } else if (counts.total === 0) {
        pendingMessage = "No tasks yet. Add your first task above to get started.";
      } else {
        pendingMessage = "All caught up. Every task is done.";
      }
    }
    setEmptyMessage(pendingEmpty, pendingMessage);

    var completedMessage = "";
    if (completedItems.length === 0) {
      if (query !== "" && counts.completed > 0) {
        completedMessage = "No completed tasks match \u201c" + query + "\u201d.";
      } else {
        completedMessage = "Nothing completed yet. Finished tasks will show up here.";
      }
    }
    setEmptyMessage(completedEmpty, completedMessage);
  }

  function addTask(event) {
    event.preventDefault();
    var result = Core.validateTitle(taskInput.value);
    if (!result.valid) {
      showFieldError(addError, taskInput, result.message);
      taskInput.focus();
      return;
    }

    var task = Core.createTask(result.value, priorityInput.value);
    tasks.push(task);
    persistTasks();

    taskInput.value = "";
    clearFieldError(addError, taskInput);

    var hiddenByFilter =
      preferences.status === "completed" ||
      Core.filterTasks([task], { status: "all", query: searchQuery }).length === 0;
    notify(
      hiddenByFilter
        ? "Task added, but your current filter or search is hiding it."
        : "Task added.",
      "success"
    );
    render();
    taskInput.focus();
  }

  function toggleTask(taskId) {
    var index = findTask(taskId);
    if (index === -1) {
      return;
    }
    var nowCompleted = !tasks[index].completed;
    tasks[index] = Core.setCompleted(tasks[index], nowCompleted);
    persistTasks();
    notify(nowCompleted ? "Task completed. Nice work." : "Task moved back to pending.", "success");
    render();
    focusInCard(taskId, 'input[data-action="toggle"]');
  }

  function startEditing(taskId) {
    editingTaskId = taskId;
    render();
    focusInCard(taskId, '[data-role="edit-title"]');
  }

  function stopEditing(taskId) {
    editingTaskId = null;
    render();
    focusInCard(taskId, '[data-action="edit"]');
  }

  function saveEdit(form) {
    var card = form.closest(".task-card");
    var taskId = card ? card.dataset.id : null;
    var index = taskId ? findTask(taskId) : -1;
    if (index === -1) {
      return;
    }
    var titleInput = form.querySelector('[data-role="edit-title"]');
    var prioritySelect = form.querySelector('[data-role="edit-priority"]');
    var errorElement = form.querySelector('[data-role="edit-error"]');

    var result = Core.validateTitle(titleInput.value);
    if (!result.valid) {
      showFieldError(errorElement, titleInput, result.message);
      titleInput.focus();
      return;
    }

    tasks[index] = Core.updateTask(tasks[index], {
      title: result.value,
      priority: prioritySelect.value
    });
    persistTasks();
    notify("Task updated.", "success");
    stopEditing(taskId);
  }

  function requestDelete(taskId) {
    var index = findTask(taskId);
    if (index === -1) {
      return;
    }
    taskIdToDelete = taskId;
    confirmTaskTitle.textContent = tasks[index].title;

    if (typeof confirmDialog.showModal === "function") {
      confirmDialog.returnValue = "";
      confirmDialog.showModal();
      byId("confirm-cancel").focus();
    // browsers without <dialog> fall back to confirm()
    } else if (window.confirm("Delete \u201c" + tasks[index].title + "\u201d permanently?")) {
      deleteTask(taskId);
    } else {
      taskIdToDelete = null;
    }
  }

  function deleteTask(taskId) {
    var index = findTask(taskId);
    if (index === -1) {
      return;
    }
    tasks.splice(index, 1);
    if (editingTaskId === taskId) {
      editingTaskId = null;
    }
    persistTasks();
    notify("Task deleted.", "success");
    render();
    taskInput.focus();
  }

  addForm.addEventListener("submit", addTask);
  taskInput.addEventListener("input", function () {
    clearFieldError(addError, taskInput);
  });

  function handleListClick(event) {
    var button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    var card = button.closest(".task-card");
    var taskId = card ? card.dataset.id : null;
    var action = button.dataset.action;

    if (action === "edit") {
      startEditing(taskId);
    } else if (action === "delete") {
      requestDelete(taskId);
    } else if (action === "toggle") {
      toggleTask(taskId);
    } else if (action === "cancel-edit") {
      stopEditing(taskId);
    }
  }

  function handleListChange(event) {
    var checkbox = event.target.closest('input[data-action="toggle"]');
    if (!checkbox) {
      return;
    }
    var card = checkbox.closest(".task-card");
    if (card) {
      toggleTask(card.dataset.id);
    }
  }

  function handleListSubmit(event) {
    var form = event.target.closest(".edit-form");
    if (!form) {
      return;
    }
    event.preventDefault();
    saveEdit(form);
  }

  function handleListKeydown(event) {
    if (event.key !== "Escape") {
      return;
    }
    var form = event.target.closest(".edit-form");
    if (!form) {
      return;
    }
    var card = form.closest(".task-card");
    stopEditing(card.dataset.id);
  }

  function handleEditInput(event) {
    var form = event.target.closest(".edit-form");
    if (!form) {
      return;
    }
    var titleInput = form.querySelector('[data-role="edit-title"]');
    var errorElement = form.querySelector('[data-role="edit-error"]');
    clearFieldError(errorElement, titleInput);
  }

  [pendingList, completedList].forEach(function (list) {
    list.addEventListener("click", handleListClick);
    list.addEventListener("change", handleListChange);
    list.addEventListener("submit", handleListSubmit);
    list.addEventListener("keydown", handleListKeydown);
    list.addEventListener("input", handleEditInput);
  });

  confirmDialog.addEventListener("close", function () {
    var taskId = taskIdToDelete;
    taskIdToDelete = null;
    if (confirmDialog.returnValue === "confirm" && taskId) {
      deleteTask(taskId);
    } else if (taskId) {
      focusInCard(taskId, '[data-action="delete"]');
    }
  });

  searchInput.addEventListener("input", function () {
    searchQuery = searchInput.value;
    render();
  });

  statusRadios.forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (radio.checked) {
        preferences.status = radio.value;
        Store.savePreferences(preferences);
        render();
      }
    });
  });

  sortSelect.addEventListener("change", function () {
    preferences.sort = sortSelect.value;
    Store.savePreferences(preferences);
    render();
  });

  function start() {
    var loaded = Store.loadTasks();
    tasks = Core.sanitizeLoadedTasks(loaded.tasks);
    preferences = Store.loadPreferences();

    statusRadios.forEach(function (radio) {
      radio.checked = radio.value === preferences.status;
    });
    sortSelect.value = preferences.sort;

    byId("today-date").textContent = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

    render();

    if (loaded.problem === "corrupt") {
      notify(
        "Your saved tasks could not be read, so the list started empty. A copy of the old data was kept in your browser.",
        "error"
      );
    } else if (loaded.problem === "unavailable") {
      notify(
        "Your browser is blocking storage, so tasks will not be saved after you close this page.",
        "error"
      );
    }
  }

  start();
})();
