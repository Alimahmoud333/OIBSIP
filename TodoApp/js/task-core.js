(function (root) {
  "use strict";

  var PRIORITIES = ["low", "medium", "high"];
  var PRIORITY_RANK = { low: 1, medium: 2, high: 3 };
  var MAX_TITLE_LENGTH = 120;

  function normalizeTitle(rawTitle) {
    var text = rawTitle === null || rawTitle === undefined ? "" : String(rawTitle);
    return text.replace(/\s+/g, " ").trim();
  }

  function validateTitle(rawTitle) {
    var value = normalizeTitle(rawTitle);
    if (value === "") {
      return { valid: false, value: value, message: "Write something for the task first." };
    }
    if (value.length > MAX_TITLE_LENGTH) {
      return {
        valid: false,
        value: value,
        message:
          "Tasks can be up to " + MAX_TITLE_LENGTH + " characters. This one is " + value.length + "."
      };
    }
    return { valid: true, value: value, message: "" };
  }

  function coercePriority(value) {
    return PRIORITIES.indexOf(value) !== -1 ? value : "medium";
  }

  function generateId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return "t_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function copyTask(task, changes) {
    var next = {};
    Object.keys(task).forEach(function (key) {
      next[key] = task[key];
    });
    Object.keys(changes).forEach(function (key) {
      next[key] = changes[key];
    });
    return next;
  }

  function createTask(title, priority, now) {
    return {
      id: generateId(),
      title: normalizeTitle(title),
      priority: coercePriority(priority),
      completed: false,
      createdAt: (now || new Date()).toISOString(),
      completedAt: null
    };
  }

  function setCompleted(task, completed, now) {
    return copyTask(task, {
      completed: Boolean(completed),
      completedAt: completed ? (now || new Date()).toISOString() : null
    });
  }

  function updateTask(task, changes) {
    return copyTask(task, {
      title: normalizeTitle(changes.title),
      priority: coercePriority(changes.priority)
    });
  }

  function filterTasks(tasks, options) {
    var status = (options && options.status) || "all";
    var query = ((options && options.query) || "").trim().toLowerCase();
    return tasks.filter(function (task) {
      if (status === "pending" && task.completed) {
        return false;
      }
      if (status === "completed" && !task.completed) {
        return false;
      }
      if (query !== "" && task.title.toLowerCase().indexOf(query) === -1) {
        return false;
      }
      return true;
    });
  }

  function sortTasks(tasks, sortKey, dateField) {
    var field = dateField || "createdAt";

    function time(task) {
      var parsed = Date.parse(task[field] || task.createdAt);
      return isNaN(parsed) ? 0 : parsed;
    }
    // ties fall back to newest first, then id, so the order never jumps around
    function newestFirst(a, b) {
      return time(b) - time(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    }

    var copy = tasks.slice();
    copy.sort(function (a, b) {
      if (sortKey === "oldest") {
        return -newestFirst(a, b);
      }
      if (sortKey === "priority-high") {
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || newestFirst(a, b);
      }
      if (sortKey === "priority-low") {
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || newestFirst(a, b);
      }
      return newestFirst(a, b);
    });
    return copy;
  }

  function countByStatus(tasks) {
    var completed = tasks.filter(function (task) {
      return task.completed;
    }).length;
    return { total: tasks.length, completed: completed, pending: tasks.length - completed };
  }

  function sanitizeLoadedTasks(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    var seenIds = {};
    var cleaned = [];

    value.forEach(function (entry) {
      if (!entry || typeof entry !== "object") {
        return;
      }
      var id = typeof entry.id === "string" && entry.id !== "" ? entry.id : null;
      var title = normalizeTitle(entry.title);
      if (id === null || seenIds[id] || title === "") {
        return;
      }
      seenIds[id] = true;

      var createdValid = typeof entry.createdAt === "string" && !isNaN(Date.parse(entry.createdAt));
      var createdAt = createdValid ? entry.createdAt : new Date().toISOString();
      var completed = entry.completed === true;
      var completedValid =
        typeof entry.completedAt === "string" && !isNaN(Date.parse(entry.completedAt));

      cleaned.push({
        id: id,
        title: title.slice(0, MAX_TITLE_LENGTH),
        priority: coercePriority(entry.priority),
        completed: completed,
        createdAt: createdAt,
        completedAt: completed ? (completedValid ? entry.completedAt : createdAt) : null
      });
    });
    return cleaned;
  }

  var api = {
    PRIORITIES: PRIORITIES,
    MAX_TITLE_LENGTH: MAX_TITLE_LENGTH,
    normalizeTitle: normalizeTitle,
    validateTitle: validateTitle,
    createTask: createTask,
    setCompleted: setCompleted,
    updateTask: updateTask,
    filterTasks: filterTasks,
    sortTasks: sortTasks,
    countByStatus: countByStatus,
    sanitizeLoadedTasks: sanitizeLoadedTasks
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.TaskCore = api;
  }
})(typeof window !== "undefined" ? window : this);
