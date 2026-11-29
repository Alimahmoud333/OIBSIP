(function (root) {
  "use strict";

  var MIN_PASSWORD_LENGTH = 8;
  var MAX_PASSWORD_BYTES = 72;
  var MAX_EMAIL_LENGTH = 254;
  var MAX_EMAIL_LOCAL_PART_LENGTH = 64;
  var MIN_NAME_LENGTH = 2;
  var MAX_NAME_LENGTH = 100;

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

  function byteLength(text) {
    return new TextEncoder().encode(text).length;
  }

  function fullNameError(raw) {
    if (typeof raw !== "string" || raw.trim() === "") {
      return "Enter your full name.";
    }
    var value = raw.replace(/\s+/g, " ").trim();
    if (value.length < MIN_NAME_LENGTH) {
      return "Your name must be at least " + MIN_NAME_LENGTH + " characters.";
    }
    if (value.length > MAX_NAME_LENGTH) {
      return "Your name must be " + MAX_NAME_LENGTH + " characters or fewer.";
    }
    if (CONTROL_CHARACTERS.test(value)) {
      return "Your name contains characters that are not allowed.";
    }
    return null;
  }

  function emailError(raw) {
    if (typeof raw !== "string" || raw.trim() === "") {
      return "Enter your email address.";
    }
    var value = raw.trim().toLowerCase();
    var localPart = value.split("@")[0];
    var looksValid =
      EMAIL_PATTERN.test(value) &&
      value.length <= MAX_EMAIL_LENGTH &&
      localPart.length <= MAX_EMAIL_LOCAL_PART_LENGTH &&
      !CONTROL_CHARACTERS.test(value);
    return looksValid ? null : "Enter a valid email address.";
  }

  function passwordError(raw) {
    if (typeof raw !== "string" || raw === "") {
      return "Enter a password.";
    }
    if (raw.length < MIN_PASSWORD_LENGTH) {
      return "Use at least " + MIN_PASSWORD_LENGTH + " characters.";
    }
    if (!/\d/.test(raw)) {
      return "Include at least one number.";
    }
    if (byteLength(raw) > MAX_PASSWORD_BYTES) {
      return "That password is too long. Use " + MAX_PASSWORD_BYTES + " bytes or fewer.";
    }
    return null;
  }

  function validateRegistrationForm(values) {
    var errors = {};
    var nameProblem = fullNameError(values.fullName);
    if (nameProblem) {
      errors.fullName = nameProblem;
    }
    var emailProblem = emailError(values.email);
    if (emailProblem) {
      errors.email = emailProblem;
    }
    var passwordProblem = passwordError(values.password);
    if (passwordProblem) {
      errors.password = passwordProblem;
    }
    if (!passwordProblem) {
      if (typeof values.confirmPassword !== "string" || values.confirmPassword === "") {
        errors.confirmPassword = "Confirm your password.";
      } else if (values.confirmPassword !== values.password) {
        errors.confirmPassword = "Passwords do not match.";
      }
    }
    return errors;
  }

  function validateLoginForm(values) {
    var errors = {};
    if (typeof values.email !== "string" || values.email.trim() === "") {
      errors.email = "Enter your email address.";
    }
    if (typeof values.password !== "string" || values.password === "") {
      errors.password = "Enter your password.";
    }
    return errors;
  }

  var api = {
    validateRegistrationForm: validateRegistrationForm,
    validateLoginForm: validateLoginForm
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.GatehouseValidation = api;
  }
})(typeof window !== "undefined" ? window : this);
