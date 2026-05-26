import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import axios from 'axios'; // 👈 1. IMPORTAMOS AXIOS

// 👇 2. EL INTERCEPTOR MAESTRO (Enseña la pulsera VIP) 👇
axios.interceptors.request.use(
  (config) => {
    // Buscamos el token guardado en el navegador
    const token = localStorage.getItem('token');

    // Si existe, lo agregamos a los encabezados (Headers)
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 3. Renderizamos la aplicación normalmente
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);