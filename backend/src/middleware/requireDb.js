import mongoose from "mongoose";
import { AppError } from "../utils/AppError.js";

// The starter can run without MONGODB_URI; auth cannot, so fail clearly instead of hanging.
export function requireDb(_req, _res, next) {
  if (mongoose.connection.readyState !== 1)
    return next(new AppError("The database is not connected. Set MONGODB_URI and restart the backend.", 503));
  next();
}
