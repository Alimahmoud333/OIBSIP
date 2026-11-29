(function (root) {
  "use strict";

  var NETWORK_ERROR_MESSAGE = "We could not reach the server. Check your connection and try again.";

  async function request(method, path, body) {
    try {
      var options = {
        method: method,
        credentials: "same-origin",
        headers: { Accept: "application/json" }
      };
      if (method !== "GET") {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body === undefined ? {} : body);
      }
      var response = await fetch(path, options);
      var data = {};
      try {
        data = await response.json();
      } catch (parseError) {
        data = {};
      }
      return { ok: response.ok, status: response.status, data: data };
    } catch (networkError) {
      return { ok: false, status: 0, data: { message: NETWORK_ERROR_MESSAGE } };
    }
  }

  root.GatehouseApi = {
    register: function (values) {
      return request("POST", "/api/auth/register", values);
    },
    login: function (values) {
      return request("POST", "/api/auth/login", values);
    },
    logout: function () {
      return request("POST", "/api/auth/logout", {});
    },
    getCurrentUser: function () {
      return request("GET", "/api/auth/me");
    }
  };
})(window);
