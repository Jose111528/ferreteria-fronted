import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Ingreso/Login";
import Menu from "./components/Menu/Menu";

import "./App.css";

function App() {
  // Leemos la memoria desde el inicio
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("estaAutenticado") === "true";
  });

  const [userRole, setUserRole] = useState(() => {
    return localStorage.getItem("rolUsuario") || null;
  });

  const handleLogin = (role) => {
    setIsAuthenticated(true);
    setUserRole(role);
    localStorage.setItem("estaAutenticado", "true");
    localStorage.setItem("rolUsuario", role);
  };

  return (
    // BrowserRouter es el motor que lee las URLs (joscian.com/pos)
    <BrowserRouter basename="/pos">
      {/* ⚠️ ELIMINAMOS los divs 'app-container' y 'app-box'. Dejamos solo las rutas puras */}
      <Routes>

        {/* RUTA PÚBLICA: El Login */}
        <Route
          path="/login"
          element={
            !isAuthenticated ? (
              // Llamamos al Login directamente. Él ya sabe cómo dibujar toda su pantalla.
              <Login onLogin={handleLogin} />
            ) : (
              // Si ya inició sesión y trata de ir al login, lo mandamos al inicio
              <Navigate to="/" />
            )
          }
        />

        {/* RUTAS PRIVADAS: Todo lo demás (/*) pasa por el Menú */}
        <Route
          path="/*"
          element={
            isAuthenticated ? (
              // El Menú también ya tiene su propio diseño de pantalla completa
              <Menu role={userRole} />
            ) : (
              // Si no ha iniciado sesión, lo mandamos al login
              <Navigate to="/login" />
            )
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;