
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Handle expired or invalid sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || "";

      const publicAuthRequests = [
        "/auth/login",
        "/auth/register",
        "/auth/google",
        "/auth/logout",
        "/auth/me",
      ];

      const isPublicAuthRequest = publicAuthRequests.some((route) =>
        requestUrl.includes(route)
      );

      if (
        !isPublicAuthRequest &&
        !window.location.pathname.includes("/login")
      ) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
