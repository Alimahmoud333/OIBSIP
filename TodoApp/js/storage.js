(function (root) {
  "use strict";

  var TASKS_KEY = "taskboard.tasks.v1";
  var PREFS_KEY = "taskboard.prefs.v1";
  var BACKUP_KEY = TASKS_KEY + ".backup";

  var DEFAULT_PREFS = { status: "all", sort: "newest" };
  var VALID_STATUSES = ["all", "pending", "completed"];
  var VALID_SORTS = ["newest", "oldest", "priority-high", "priority-low"];

  function getStorage() {
    try {
      var storage = root.localStorage;
      var probe = "__taskboard_probe__";
      storage.setItem(probe, "1");
      storage.removeItem(probe);
      return storage;
    } catch (error) {
      return null;
    }
  }

  var storage = getStorage();

  function loadTasks() {
    if (!storage) {
      return { tasks: [], problem: "unavailable" };
    }
    var raw;
    try {
      raw = storage.getItem(TASKS_KEY);
    } catch (error) {
      return { tasks: [], problem: "unavailable" };
    }
    if (raw === null) {
      return { tasks: [], problem: null };
    }
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error("Stored tasks are not a list");
      }
      return { tasks: parsed, problem: null };
    } catch (error) {
      try {
        // keep the unreadable data instead of overwriting it
        storage.setItem(BACKUP_KEY, raw);
      } catch (ignored) {
        // ignore
      }
      return { tasks: [], problem: "corrupt" };
    }
  }

  function saveTasks(tasks) {
    if (!storage) {
      return false;
    }
    try {
      storage.setItem(TASKS_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadPreferences() {
    var prefs = { status: DEFAULT_PREFS.status, sort: DEFAULT_PREFS.sort };
    if (!storage) {
      return prefs;
    }
    try {
      var saved = JSON.parse(storage.getItem(PREFS_KEY));
      if (saved && VALID_STATUSES.indexOf(saved.status) !== -1) {
        prefs.status = saved.status;
      }
      if (saved && VALID_SORTS.indexOf(saved.sort) !== -1) {
        prefs.sort = saved.sort;
      }
    } catch (error) {
      // use the defaults
    }
    return prefs;
  }

  function savePreferences(prefs) {
    if (!storage) {
      return false;
    }
    try {
      storage.setItem(PREFS_KEY, JSON.stringify({ status: prefs.status, sort: prefs.sort }));
      return true;
    } catch (error) {
      return false;
    }
  }

  root.TaskStorage = {
    TASKS_KEY: TASKS_KEY,
    PREFS_KEY: PREFS_KEY,
    BACKUP_KEY: BACKUP_KEY,
    isAvailable: Boolean(storage),
    loadTasks: loadTasks,
    saveTasks: saveTasks,
    loadPreferences: loadPreferences,
    savePreferences: savePreferences
  };
})(typeof window !== "undefined" ? window : this);
