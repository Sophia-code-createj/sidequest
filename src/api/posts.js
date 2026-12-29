import { getAccessToken } from "../lib/supabase";
import { ApiError, USERS_API_URL } from "./users";

async function request(path, { method = "GET", body, signal } = {}) {
  const token = await getAccessToken();
  if (!token) throw new ApiError("Sign in to continue.", 401);
  const response = await fetch(`${USERS_API_URL}${path}`, {
    method,
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(
      data.error || "We could not load campus posts.",
      response.status,
    );
  return data;
}
export const getPosts = (signal) => request("/posts", { signal });
export const createPost = (body) =>
  request("/posts", { method: "POST", body: { body } });
export const deletePost = (id) =>
  request(`/posts/${encodeURIComponent(id)}`, { method: "DELETE" });
