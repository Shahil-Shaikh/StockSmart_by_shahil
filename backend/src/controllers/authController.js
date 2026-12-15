import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { validateRegister, validateLogin } from '../utils/validators.js';

const signToken = (id, remember) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: remember ? '30d' : '1d' });

export async function register(req, res, next) {
  try {
    const { errors, values } = validateRegister(req.body);
    if (Object.keys(errors).length) throw new AppError('Please fix the highlighted fields.', 400, errors);

    if (await User.exists({ email: values.email }))
      throw new AppError('An account with this email already exists.', 400, {
        email: 'An account with this email already exists.',
      });

    const user = await User.create(values);
    res.status(201).json({ token: signToken(user._id, false), user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { errors, values } = validateLogin(req.body);
    if (Object.keys(errors).length) throw new AppError('Please fix the highlighted fields.', 400, errors);

    const user = await User.findOne({ email: values.email }).select('+password');
    // Same message for unknown email and wrong password so accounts can't be enumerated.
    if (!user || !(await user.matchPassword(values.password)))
      throw new AppError('Invalid email or password.', 401);

    res.json({ token: signToken(user._id, values.remember), user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

export function me(req, res) {
  res.json({ user: req.user.toSafeObject() });
}
