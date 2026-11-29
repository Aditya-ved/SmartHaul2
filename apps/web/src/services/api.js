
import axios from "axios";

const configuredApiUrl = (import.meta.env.API_URL || "").replace(/\/+$/, "");

const api = axios.create({
    baseURL: configuredApiUrl
        ? `${configuredApiUrl}/api`
        : "http://localhost:5000/api",
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("smarthaul_token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error.config;
        const shouldRetry = !config?._retried && (!error.response || error.response.status >= 500);
        if (shouldRetry) {
            config._retried = true;
            await new Promise((resolve) => setTimeout(resolve, 400));
            return api(config);
        }
        if (error.response?.status === 401) {
            localStorage.removeItem("smarthaul_token");
            window.dispatchEvent(new CustomEvent("session-expired"));
        }
        return Promise.reject(error);
    }
);

export default api;
