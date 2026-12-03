export const EMAIL_MAX_LENGTH = 255;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

const EMAIL_LOCAL_MAX_LENGTH = 64;
const EMAIL_DOMAIN_MAX_LENGTH = 253;

// Pragmatic RFC-style address check: dot-atom local part and a hostname that
// contains at least one dot. It intentionally rejects addresses without a
// domain (for example "user.invalid") before they reach the database.
const EMAIL_PATTERN =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getEmailValidationError(email: string): string | null {
  if (email.length === 0) {
    return "email is required";
  }

  if (email.length > EMAIL_MAX_LENGTH) {
    return `email must be at most ${EMAIL_MAX_LENGTH} characters`;
  }

  if (!EMAIL_PATTERN.test(email)) {
    return "email must be a valid email address";
  }

  const separator = email.lastIndexOf("@");
  const localPart = email.slice(0, separator);
  const domain = email.slice(separator + 1);
  const domainLabels = domain.split(".");
  const topLevelDomain = domainLabels[domainLabels.length - 1];

  if (localPart.length > EMAIL_LOCAL_MAX_LENGTH || domain.length > EMAIL_DOMAIN_MAX_LENGTH) {
    return "email must be a valid email address";
  }

  if (topLevelDomain.length < 2 || /^\d+$/.test(topLevelDomain)) {
    return "email must be a valid email address";
  }

  return null;
}

export function getPasswordValidationError(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  }

  // bcrypt silently truncates inputs after 72 bytes, so accept only full
  // passwords that fit in that limit. Buffer.byteLength measures UTF-8.
  if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    return `password must be at most ${PASSWORD_MAX_BYTES} bytes`;
  }

  return null;
}
