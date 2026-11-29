(function () {
  "use strict";

  var Api = window.GatehouseApi;
  var Ui = window.GatehouseUi;
  var Validation = window.GatehouseValidation;

  var form = Ui.byId("login-form");

  var REASON_MESSAGES = {
    expired: "Your session has expired. Please sign in again.",
    signin: "Please sign in to view that page.",
    signedout: "You have been signed out."
  };

  function showArrivalMessage() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("registered") === "1") {
      Ui.showMessage("notice", "Account created. You can now sign in.");
    } else if (REASON_MESSAGES[params.get("reason")]) {
      Ui.showMessage("notice", REASON_MESSAGES[params.get("reason")]);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    Ui.clearFieldErrors(form);
    Ui.clearMessages();

    var values = { email: form.elements.email.value, password: form.elements.password.value };
    var problems = Validation.validateLoginForm(values);
    if (Object.keys(problems).length > 0) {
      Ui.showFieldErrors(form, problems);
      return;
    }

    Ui.setBusy(form, true, "Signing in\u2026");
    var result = await Api.login(values);
    Ui.setBusy(form, false);

    if (result.ok) {
      window.location.assign("/dashboard");
      return;
    }

    Ui.showMessage("error", result.data.message || "We could not sign you in. Please try again.");
    if (result.status === 401) {
      form.elements.password.value = "";
      form.elements.password.focus();
    }
  }

  Ui.bindPasswordToggle("show-password", ["password"]);
  form.addEventListener("submit", handleSubmit);
  showArrivalMessage();
})();
