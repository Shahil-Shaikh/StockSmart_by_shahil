// Mirrors server/src/utils/validators.js so users get instant feedback.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRegister(v) {
  const e = {};
  if (!v.name.trim()) e.name = 'Full name is required.';
  if (!v.shopName.trim()) e.shopName = 'Shop name is required.';
  if (!v.email.trim()) e.email = 'Email address is required.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address.';
  if (!v.password) e.password = 'Password is required.';
  else if (v.password.length < 8) e.password = 'Password must be at least 8 characters.';
  else if (v.password.length > 72) e.password = 'Password must be 72 characters or fewer.';
  else if (!/[A-Za-z]/.test(v.password) || !/\d/.test(v.password))
    e.password = 'Password must include at least one letter and one number.';
  if (!e.password && v.password !== v.confirmPassword) e.confirmPassword = 'Passwords do not match.';
  return e;
}

export function validateLogin(v) {
  const e = {};
  if (!v.email.trim()) e.email = 'Email address is required.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address.';
  if (!v.password) e.password = 'Password is required.';
  return e;
}
