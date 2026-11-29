(function (root) {
  "use strict";

  function byId(id) {
    return document.getElementById(id);
  }

  function clearFieldErrors(form) {
    Array.prototype.forEach.call(form.elements, function (field) {
      if (!field.name) {
        return;
      }
      field.removeAttribute("aria-invalid");
      var errorElement = byId(field.name + "-error");
      if (errorElement) {
        errorElement.textContent = "";
        errorElement.hidden = true;
      }
    });
  }

  function showFieldErrors(form, errors) {
    var firstInvalid = null;
    Array.prototype.forEach.call(form.elements, function (field) {
      if (!field.name || !errors[field.name]) {
        return;
      }
      field.setAttribute("aria-invalid", "true");
      var errorElement = byId(field.name + "-error");
      if (errorElement) {
        errorElement.textContent = errors[field.name];
        errorElement.hidden = false;
      }
      if (!firstInvalid) {
        firstInvalid = field;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
    }
    return firstInvalid !== null;
  }

  function clearMessages() {
    ["form-error", "form-notice"].forEach(function (id) {
      var element = byId(id);
      if (element) {
        element.textContent = "";
        element.hidden = true;
      }
    });
  }

  function showMessage(kind, text) {
    clearMessages();
    var element = byId(kind === "error" ? "form-error" : "form-notice");
    if (element) {
      element.textContent = text;
      element.hidden = false;
    }
  }

  function setBusy(form, busy, busyLabel) {
    var button = form.querySelector('button[type="submit"]');
    form.setAttribute("aria-busy", busy ? "true" : "false");
    if (!button) {
      return;
    }
    if (!button.dataset.label) {
      button.dataset.label = button.textContent;
    }
    button.disabled = busy;
    button.textContent = busy ? busyLabel : button.dataset.label;
    button.classList.toggle("is-loading", busy);
  }

  function bindPasswordToggle(checkboxId, inputIds) {
    var checkbox = byId(checkboxId);
    if (!checkbox) {
      return;
    }
    checkbox.addEventListener("change", function () {
      inputIds.forEach(function (id) {
        byId(id).type = checkbox.checked ? "text" : "password";
      });
    });
  }

  root.GatehouseUi = {
    byId: byId,
    clearFieldErrors: clearFieldErrors,
    showFieldErrors: showFieldErrors,
    clearMessages: clearMessages,
    showMessage: showMessage,
    setBusy: setBusy,
    bindPasswordToggle: bindPasswordToggle
  };
})(window);
