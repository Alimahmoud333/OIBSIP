(function () {
  "use strict";

  var Api = window.GatehouseApi;
  var Ui = window.GatehouseUi;
  var Validation = window.GatehouseValidation;

  var form = Ui.byId("register-form");

  async function handleSubmit(event) {
    event.preventDefault();
    Ui.clearFieldErrors(form);
    Ui.clearMessages();

    var values = {
      fullName: form.elements.fullName.value,
      email: form.elements.email.value,
      password: form.elements.password.value,
      confirmPassword: form.elements.confirmPassword.value
    };

    var problems = Validation.validateRegistrationForm(values);
    if (Object.keys(problems).length > 0) {
      Ui.showFieldErrors(form, problems);
      return;
    }

    Ui.setBusy(form, true, "Creating account\u2026");
    var result = await Api.register(values);
    Ui.setBusy(form, false);

    if (result.ok) {
      window.location.assign("/login.html?registered=1");
      return;
    }

    var serverErrors = result.data && result.data.errors;
    if (serverErrors && Ui.showFieldErrors(form, serverErrors)) {
      return;
    }
    Ui.showMessage("error", result.data.message || "We could not create your account. Please try again.");
  }

  Ui.bindPasswordToggle("show-password", ["password", "confirmPassword"]);
  form.addEventListener("submit", handleSubmit);
})();
