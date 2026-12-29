import { getAccessToken } from "../lib/supabase";

export const USERS_API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:3001"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, { signal, method = "GET", data } = {}) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = window.setTimeout(() => controller.abort(), 15_000);
  try {
    const token = await getAccessToken();
    if (!token) throw new ApiError("Sign in to continue.", 401);
    const response = await fetch(`${USERS_API_URL}${path}`, {
      signal: controller.signal,
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(data ? { "Content-Type": "application/json" } : {}),
      },
      ...(data
        ? {
            body: JSON.stringify(data),
          }
        : {}),
    });
    if (response.status === 204) return null;
    const body = await response.json();
    if (!response.ok)
      throw new ApiError(
        body.error ||
          `The API returned an error (${response.status}). Please try again.`,
        response.status,
      );
    return body;
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) throw error;
    throw new ApiError(
      error.name === "AbortError"
        ? "The API took too long to respond. Please try again."
        : "We could not reach the SideQuest API. Make sure the local API and database are running, then try again.",
    );
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}

// PostgreSQL column names stay in the API; React components use camelCase.
function normalizeUser(user) {
  if (!user || !Number.isSafeInteger(user.id) || user.id < 1)
    throw new ApiError(
      "The API returned an unexpected profile. Please try again.",
    );
  const text = (value) => (typeof value === "string" ? value.trim() : "");
  const firstName = text(user.first_name);
  const lastName = text(user.last_name);
  const profile = user.user_profiles || {};
  return {
    id: String(user.id),
    authUserId: text(user.auth_user_id),
    firstName,
    lastName,
    name: [firstName, lastName].filter(Boolean).join(" ") || "Campus student",
    email: text(profile.contact_email),
    contactEmail: text(profile.contact_email),
    accountEmail: text(user.email),
    dateOfBirth: text(profile.date_of_birth),
    interests: Array.isArray(profile.interests)
      ? profile.interests.filter((value) => typeof value === "string")
      : [],
    bio: text(profile.bio),
    major: text(user.major),
    graduationYear:
      user.graduation_year == null ? "" : String(user.graduation_year),
  };
}

function userPath(id) {
  if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 2147483647)
    throw new ApiError("This student profile could not be found.", 404);
  return `/users/${encodeURIComponent(id)}`;
}
function payload(form) {
  return {
    first_name: form.firstName,
    last_name: form.lastName,
    contact_email: form.contactEmail || "",
    date_of_birth: form.dateOfBirth || null,
    interests: Array.isArray(form.interests) ? form.interests : [],
    major: form.major,
    bio: form.bio,
    graduation_year: form.graduationYear || null,
  };
}
export async function getAllUsers({ signal } = {}) {
  const data = await request("/users/profiles", { signal });
  if (!Array.isArray(data))
    throw new ApiError(
      "The API returned an unexpected list. Please try again.",
    );
  return data.map(normalizeUser);
}
export async function getUserByID(id, options) {
  return normalizeUser(await request(userPath(id), options));
}
export async function getMyProfile(options) {
  try {
    return normalizeUser(await request("/users/me", options));
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}
export async function createUser(form) {
  return normalizeUser(
    await request("/users", { method: "POST", data: payload(form) }),
  );
}
export async function updateUser(id, form) {
  return normalizeUser(
    await request(userPath(id), { method: "PUT", data: payload(form) }),
  );
}
export async function deleteUser(id) {
  await request(userPath(id), { method: "DELETE" });
}
