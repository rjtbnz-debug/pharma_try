const EMAIL_REGEX =
  /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

export const isValidEmail = (value: string) => EMAIL_REGEX.test(value.trim());

export const hasMinLength = (value: string, minLength: number) =>
  value.trim().length >= minLength;

export const isStrongPassword = (value: string) =>
  /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value) && hasMinLength(value, 8);
