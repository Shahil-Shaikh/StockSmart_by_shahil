const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

export function validateRegister(body = {}) {
  const errors = {};
  const name = clean(body.name);
  const shopName = clean(body.shopName);
  const email = clean(body.email).toLowerCase();
  const { password, confirmPassword } = body;

  if (!name) errors.name = 'Full name is required.';
  else if (name.length > 80) errors.name = 'Name must be 80 characters or fewer.';

  if (!shopName) errors.shopName = 'Shop name is required.';
  else if (shopName.length > 100) errors.shopName = 'Shop name must be 100 characters or fewer.';

  if (!email) errors.email = 'Email address is required.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';

  if (typeof password !== 'string' || !password) errors.password = 'Password is required.';
  else if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (password.length > 72) errors.password = 'Password must be 72 characters or fewer.'; // bcrypt limit
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.password = 'Password must include at least one letter and one number.';

  if (!errors.password && password !== confirmPassword)
    errors.confirmPassword = 'Passwords do not match.';

  return { errors, values: { name, shopName, email, password } };
}

export function validateLogin(body = {}) {
  const errors = {};
  const email = clean(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) errors.email = 'Email address is required.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';

  return { errors, values: { email, password, remember: body.remember === true } };
}
