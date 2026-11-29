'use strict';

const MIN_PASSWORD_LENGTH = 8;
// bcrypt ignores anything after 72 bytes
const MAX_PASSWORD_BYTES = 72;
const MAX_EMAIL_LENGTH = 254;
const MAX_EMAIL_LOCAL_PART_LENGTH = 64;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

function asObject(body) {
  return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
}

function asText(value) {
  return typeof value === 'string' ? value : null;
}

function normalizeFullName(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

function validateFullName(raw) {
  if (raw === null || raw.trim() === '') {
    return { error: 'Enter your full name.', value: '' };
  }
  const value = normalizeFullName(raw);
  if (value.length < MIN_NAME_LENGTH) {
    return { error: `Your name must be at least ${MIN_NAME_LENGTH} characters.`, value };
  }
  if (value.length > MAX_NAME_LENGTH) {
    return { error: `Your name must be ${MAX_NAME_LENGTH} characters or fewer.`, value };
  }
  if (CONTROL_CHARACTERS.test(value)) {
    return { error: 'Your name contains characters that are not allowed.', value };
  }
  return { error: null, value };
}

function validateEmail(raw) {
  if (raw === null || raw.trim() === '') {
    return { error: 'Enter your email address.', value: '' };
  }
  const value = normalizeEmail(raw);
  const localPart = value.split('@')[0];
  const looksValid =
    EMAIL_PATTERN.test(value) &&
    value.length <= MAX_EMAIL_LENGTH &&
    localPart.length <= MAX_EMAIL_LOCAL_PART_LENGTH &&
    !CONTROL_CHARACTERS.test(value);
  return looksValid
    ? { error: null, value }
    : { error: 'Enter a valid email address.', value };
}

function validatePassword(raw) {
  if (raw === null || raw === '') {
    return 'Enter a password.';
  }
  if (raw.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!/\d/.test(raw)) {
    return 'Include at least one number.';
  }
  if (Buffer.byteLength(raw, 'utf8') > MAX_PASSWORD_BYTES) {
    return `That password is too long. Use ${MAX_PASSWORD_BYTES} bytes or fewer.`;
  }
  return null;
}

function validateRegistration(body) {
  const input = asObject(body);
  const errors = {};

  const name = validateFullName(asText(input.fullName));
  if (name.error) {
    errors.fullName = name.error;
  }

  const email = validateEmail(asText(input.email));
  if (email.error) {
    errors.email = email.error;
  }

  const password = asText(input.password);
  const passwordError = validatePassword(password);
  if (passwordError) {
    errors.password = passwordError;
  }

  const confirmPassword = asText(input.confirmPassword);
  if (!passwordError) {
    if (confirmPassword === null || confirmPassword === '') {
      errors.confirmPassword = 'Confirm your password.';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: { fullName: name.value, email: email.value, password: password || '' }
  };
}

function validateLogin(body) {
  const input = asObject(body);
  const email = asText(input.email);
  const password = asText(input.password);
  const valid = email !== null && email.trim() !== '' && password !== null && password !== '';
  return {
    valid,
    values: { email: email === null ? '' : normalizeEmail(email), password: password || '' }
  };
}

module.exports = {
  validateRegistration,
  validateLogin,
  normalizeEmail,
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_BYTES
};
