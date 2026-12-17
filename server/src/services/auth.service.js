import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

const bcryptRounds = 12;
const authCookie = "teamflow_token";
const csrfCookie = "teamflow_csrf";
const cookieMaxAge = 60 * 60 * 1000;
const dummyPasswordHash = bcrypt.hashSync(randomBytes(32).toString("hex"), bcryptRounds);

function cookieOptions(httpOnly) {
  return {
    httpOnly,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    path: "/",
    maxAge: cookieMaxAge,
  };
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function register({ name, email, password }, response) {
  const passwordHash = await bcrypt.hash(password, bcryptRounds);
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "An account with that email already exists", "EMAIL_TAKEN");
    }
    throw error;
  }

  establishSession(user, response);
  return publicUser(user);
}

export async function login({ email, password }, response) {
  const user = await User.findOne({ email }).select("+passwordHash");
  const hashToCompare = user?.passwordHash ?? dummyPasswordHash;
  const passwordMatches = await bcrypt.compare(password, hashToCompare);
  if (!user || !passwordMatches) {
    throw new ApiError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }

  establishSession(user, response);
  return publicUser(user);
}

export function establishSession(user, response) {
  if (env.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters");
  }

  const token = jwt.sign({}, env.jwtSecret, {
    algorithm: "HS256",
    subject: user._id.toString(),
    expiresIn: env.jwtExpiresIn,
  });
  const csrfToken = randomBytes(32).toString("hex");

  response.cookie(authCookie, token, cookieOptions(true));
  response.cookie(csrfCookie, csrfToken, cookieOptions(false));
  return csrfToken;
}

export function clearSession(response) {
  const clearOptions = {
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    path: "/",
  };
  response.clearCookie(authCookie, { ...clearOptions, httpOnly: true });
  response.clearCookie(csrfCookie, { ...clearOptions, httpOnly: false });
}

export { publicUser };
