export const USERS_API_URL =
  "https://disc-assignment-5-users-api-aq7m.onrender.com";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// One place to handle HTTP errors, slow Render wake-ups, and cancellation.
async function request(path, signal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = window.setTimeout(() => controller.abort(), 310_000);

  try {
    const response = await fetch(`${USERS_API_URL}${path}`, {
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new ApiError(
        response.status === 404
          ? "This student profile could not be found."
          : `The student service returned an error (${response.status}). Please try again.`,
        response.status,
      );
    }
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      error.name === "AbortError"
        ? "The student service is taking too long to respond. Please try again."
        : "We could not reach the student service. Check your connection and try again.",
    );
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}

// The API sometimes returns graduationYear as a number. Normalize it for form filters.
function normalizeUser(user) {
  if (!user || !Number.isSafeInteger(Number(user.id)) || Number(user.id) < 1) {
    throw new ApiError(
      "The student service returned an unexpected profile. Please try again.",
    );
  }
  const text = (value) => (typeof value === "string" ? value.trim() : "");
  return {
    id: String(user.id),
    firstName: text(user.firstName),
    lastName: text(user.lastName),
    name:
      [text(user.firstName), text(user.lastName)].filter(Boolean).join(" ") ||
      "Campus student",
    email: text(user.email),
    bio: text(user.bio),
    major: text(user.major),
    graduationYear:
      user.graduationYear == null ? "" : String(user.graduationYear),
  };
}

export async function getAllUsers({ signal } = {}) {
  const data = await request("/api/users", signal);
  if (!Array.isArray(data))
    throw new ApiError(
      "The student service returned an unexpected list. Please try again.",
    );
  return data.map(normalizeUser);
}

export async function getUserByID(id, { signal } = {}) {
  if (!/^\d+$/.test(id) || Number(id) < 1)
    throw new ApiError("This student profile could not be found.", 404);
  return normalizeUser(
    await request(`/api/users/${encodeURIComponent(id)}`, signal),
  );
}
