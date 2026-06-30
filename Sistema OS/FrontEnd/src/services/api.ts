import axios from "axios";
import { addLog } from "../lib/error-capture";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor de Requisição - Adiciona o token em todas as chamadas
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("@OS-TI:token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Controle para não disparar múltiplos refreshs ao mesmo tempo
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Interceptor de Resposta - Trata erros como token expirado
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Captura erro de API para log local
    const url = originalRequest?.url || "unknown";
    const status = error.response?.status || 0;
    if (status >= 400 && url !== "/auth/login") {
      addLog({
        level: status >= 500 ? "error" : "warn",
        message: `API ${status} ${url}`,
        source: "api.interceptor",
        stack: error.message,
      });
    }

    // Se for erro 401 (Unauthorized) e não for na rota de login
    if (
      error.response &&
      error.response.status === 401 &&
      originalRequest.url !== "/auth/login" &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers["Authorization"] = "Bearer " + token;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem("@OS-TI:refreshToken");

      if (!refreshToken) {
        window.dispatchEvent(new Event("auth:unauthorized"));
        return Promise.reject(error);
      }

      try {
        const baseURL = import.meta.env.VITE_API_URL || "/api/v1";
        const response = await axios.post(`${baseURL}/auth/refresh`, {
          refreshToken: refreshToken,
        });

        const newAccessToken = response.data.data?.accessToken || response.data?.accessToken;
        const newRefreshToken = response.data.data?.refreshToken || response.data?.refreshToken;

        localStorage.setItem("@OS-TI:token", newAccessToken);
        if (newRefreshToken) localStorage.setItem("@OS-TI:refreshToken", newRefreshToken);

        api.defaults.headers.common["Authorization"] = "Bearer " + newAccessToken;
        originalRequest.headers["Authorization"] = "Bearer " + newAccessToken;

        processQueue(null, newAccessToken);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;

        localStorage.removeItem("@OS-TI:token");
        localStorage.removeItem("@OS-TI:refreshToken");
        localStorage.removeItem("@OS-TI:user");
        window.dispatchEvent(new Event("auth:unauthorized"));

        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);

export function getBaseUrl(): string {
  const apiUrl = import.meta.env.VITE_API_URL || "/api/v1";
  return apiUrl.replace("/api/v1", "");
}

export default api;
