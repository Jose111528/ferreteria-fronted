// src/services/api.js
import axios from "axios";

// El "truco de la mudanza" centralizado
const getBaseUrl = () => {
    if (window.location.hostname === "localhost" || window.location.hostname.includes("192.168")) {
        return `http://${window.location.hostname}:4000/api`;
    }
    return "/api"; // En Hostinger usa la ruta relativa
};

export const api = axios.create({
    baseURL: getBaseUrl(),
    headers: {
        "Content-Type": "application/json",
    }
});

// Interceptor para inyectar el Token automáticamente en todas las peticiones
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Catálogo central de llamadas
export const ProductoService = {
    buscar: (query) => api.get(`/productos/buscar?query=${encodeURIComponent(query)}`),
    obtenerConversiones: (id) => api.get(`/productos/${id}/conversiones`),
    obtenerTodos: () => api.get(`/productos`)
};

export const VentaService = {
    crear: (data) => api.post(`/ventas`, data)
};

export const ClienteService = {
    buscar: (query) => api.get(`/clientes/buscar?q=${query}`)
};