(function () {
  "use strict";

  var Api = window.GatehouseApi;
  var Ui = window.GatehouseUi;

  var logoutButton = Ui.byId("logout-button");
  var retryButton = Ui.byId("retry-button");

  function goToLogin(reason) {
    window.location.replace("/login.html?reason=" + reason);
  }

  function showState(name) {
    ["loading", "content", "problem"].forEach(function (id) {
      Ui.byId("state-" + id).hidden = id !== name;
    });
  }

  function formatDate(isoString) {
    var date = new Date(isoString);
    return isNaN(date.getTime())
      ? "Unknown"
      : date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  }

  async function loadAccount() {
    showState("loading");
    var result = await Api.getCurrentUser();

    if (result.status === 401) {
      goToLogin("expired");
      return;
    }
    if (!result.ok || !result.data.user) {
      showState("problem");
      return;
    }

    var user = result.data.user;
    Ui.byId("welcome-name").textContent = user.fullName;
    Ui.byId("detail-name").textContent = user.fullName;
    Ui.byId("detail-email").textContent = user.email;
    Ui.byId("detail-since").textContent = formatDate(user.createdAt);
    showState("content");
  }

  async function recheckSession() {
    var result = await Api.getCurrentUser();
    if (result.status === 401) {
      goToLogin("expired");
    }
  }

  async function handleLogout() {
    var original = logoutButton.textContent;
    logoutButton.disabled = true;
    logoutButton.textContent = "Signing out\u2026";
    var result = await Api.logout();
    if (result.ok) {
      window.location.replace("/login.html?reason=signedout");
      return;
    }
    logoutButton.disabled = false;
    logoutButton.textContent = original;
    Ui.byId("logout-error").textContent = result.data.message || "We could not sign you out. Please try again.";
    Ui.byId("logout-error").hidden = false;
  }

  logoutButton.addEventListener("click", handleLogout);
  retryButton.addEventListener("click", loadAccount);

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      recheckSession();
    }
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      recheckSession();
    }
  });

  loadAccount();
})();
