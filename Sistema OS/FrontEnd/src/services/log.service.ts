import api from "./api";
import { startFlush, addLog, getClientLogs, clearClientLogs } from "../lib/error-capture";

export const logService = {
  init() {
    startFlush("/api/v1/logs/client");
  },

  sendToBackend(entry: {
    level: "error" | "warn" | "info";
    message: string;
    source?: string;
    stack?: string;
  }) {
    addLog(entry);
  },

  async fetchServerLogs(params?: { page?: number; limit?: number; modulo?: string }) {
    const res = await api.get("/logs", { params });
    return res.data?.data ?? res.data;
  },

  getLocalLogs() {
    return getClientLogs();
  },

  clearLocal() {
    clearClientLogs();
  },
};
