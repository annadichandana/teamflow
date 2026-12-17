import {
  clearSession,
  login as loginUser,
  publicUser,
  register as registerUser,
} from "../services/auth.service.js";
import { validateLogin, validateRegistration } from "../validators/auth.js";

export async function register(request, response) {
  const user = await registerUser(validateRegistration(request.body), response);
  response.status(201).json({ data: user });
}

export async function login(request, response) {
  const user = await loginUser(validateLogin(request.body), response);
  response.status(200).json({ data: user });
}

export function logout(_request, response) {
  clearSession(response);
  response.status(204).end();
}

export function me(request, response) {
  response.json({ data: publicUser(request.user) });
}
