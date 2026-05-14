export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

export function getToken() {
  return localStorage.getItem("token");
}

export function getStoredUser() {
  const raw = localStorage.getItem("user");
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

export function setStoredUser(user) {
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export async function apiRequest(path, options = {}) {
  const token = getToken();

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers
    });
  } catch (error) {
    console.error("Network error:", error);
    throw new Error("Cannot connect to backend. Make sure Flask is running on http://127.0.0.1:5000");
  }

  let data = {};

  try {
    data = await response.json();
  } catch (error) {
    console.error("Invalid JSON response:", error);
    throw new Error("Backend returned an invalid response. Check the Flask terminal for errors.");
  }

  if (!response.ok) {
    console.error("API error:", data);
    throw new Error(data.error || data.message || `Request failed with status ${response.status}`);
  }

  return data;
}
