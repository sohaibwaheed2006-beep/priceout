// Input checks for request data. A failed check throws an ApiError,
// which errorHandler.js turns into a clear 400 response.

// An error with an HTTP status code (400 bad input, 404 not found...)
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// MongoDB ids are 24 hexadecimal characters
export function isObjectId(value) {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

// Text that must exist and have a length between min and max
export function requireString(value, field, { min = 1, max = 200 } = {}) {
  if (typeof value !== 'string') throw new ApiError(400, `"${field}" is required`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new ApiError(400, `"${field}" must be between ${min} and ${max} characters`);
  }
  return trimmed;
}

// An email address, always returned in small letters ("Ali@Gmail.com" -> "ali@gmail.com")
export function requireEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  // something @ something . something, without spaces
  if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'Enter a valid email address.');
  }
  return email;
}

// A password of 8 to 100 characters. It is not trimmed, because spaces may be part of it.
export function requirePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 100) {
    throw new ApiError(400, 'The password must have 8 to 100 characters.');
  }
  return value;
}

// Optional whole number between min and max (uses `fallback` when it is missing)
export function parseIntParam(value, field, { min, max, fallback }) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ApiError(400, `"${field}" must be an integer between ${min} and ${max}`);
  }
  return n;
}

// The highest price we accept: 1 crore rupees (the most expensive TVs cost about 77 lac)
const MAX_PRICE = 10000000;

// A price in rupees: from Rs 1 up to 1 crore
export function requirePrice(value, field) {
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 1 || n > MAX_PRICE) {
    throw new ApiError(400, `"${field}" must be a number between 1 and 10,000,000`);
  }
  return Math.round(n * 100) / 100;
}

// Makes user text safe to use inside a regular expression ("c++" -> "c\+\+")
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
