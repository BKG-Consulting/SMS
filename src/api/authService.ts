import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL  || "http://auth-mfby.onrender.com:4000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken");
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const response = await api.post("/auth/refresh-token", {}, { withCredentials: true });
        const { accessToken } = response.data;
        localStorage.setItem("accessToken", accessToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem("accessToken");
        sessionStorage.removeItem("accessToken");
        if (window.location.pathname !== "/sign-in") {
          window.location.href = "/sign-in";
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export const loginApi = async (email: string, password: string) => {
  return api.post("/auth/login", { email, password }, { withCredentials: true });
};

export const logoutApi = async () => {
  return api.post("/auth/logout", {}, { withCredentials: true });
};

export const getMeApi = async () => {
  return api.get("/users/me", { withCredentials: true });
};
