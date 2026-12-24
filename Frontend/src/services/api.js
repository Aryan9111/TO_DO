
import axios from "axios";

// Configure the backend connection
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Store the JWT temporarily in memory
let currentToken = null;

// Update the active authentication token
export const setAuthToken = (token) => {
  currentToken = token || null;
};

// Attach authentication information to outgoing requests
api.interceptors.request.use(
  (config) => {
    if (currentToken) {
      config.headers.Authorization = `Bearer ${currentToken}`;
    } else {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Authentication endpoints
export const authAPI = {
  signup: async (userDetails) => {
    return api.post("/api/auth/signup", userDetails);
  },

  login: async (loginDetails) => {
    return api.post("/api/auth/login", loginDetails);
  },
};

// Task management endpoints
export const taskAPI = {
  getAll: () => api.get("/api/tasks"),

  create: (taskDetails) => api.post("/api/tasks", taskDetails),

  update: (taskId, changes) =>
    api.patch(`/api/tasks/${taskId}`, changes),

  delete: (taskId) => api.delete(`/api/tasks/${taskId}`),
};

export default api;
