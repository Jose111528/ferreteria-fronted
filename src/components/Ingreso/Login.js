import React, { useState } from "react";
import axios from "axios";

// ─── Inline SVG Icons con tamaños fijos ───────────────────────
const UserIcon = () => (
  <svg width="20" height="20" stroke="#94a3b8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
  </svg>
);

const LockIcon = () => (
  <svg width="20" height="20" stroke="#94a3b8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
  </svg>
);

const ShieldIcon = () => (
  <svg width="64" height="64" stroke="#ea580c" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" style={{ marginBottom: '10px' }}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
  </svg>
);

const EyeIcon = () => (
  <svg width="20" height="20" stroke="#94a3b8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.964-7.178Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
  </svg>
);

const EyeOffIcon = () => (
  <svg width="20" height="20" stroke="#94a3b8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
  </svg>
);
// ─────────────────────────────────────────────────────────────────────────────

function Login({ onLogin }) {
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    setErrorMessage("");
    setIsLoading(true);

    try {
      const BASE_URL = window.location.hostname === "localhost" || window.location.hostname.includes("192.168")
        ? `http://${window.location.hostname}:4000` : "";

      const url = BASE_URL + "/api/user/login";
      const response = await axios.post(url, formData);

      if (response.data.token) localStorage.setItem("token", response.data.token);

      if (response.data.message === "Login exitoso") {
        onLogin(response.data.role);
        localStorage.setItem("usuarioLogueado", "true");
      }
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Error en la solicitud");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => { if (e.key === "Enter") handleSubmit(); };

  return (
    <div className="login-wrapper">
      <style>{`
        /* Reset básico de caja para el login */
        .login-wrapper { display: flex; min-height: 100vh; width: 100%; font-family: 'Segoe UI', system-ui, sans-serif; background-color: #f8fafc; }
        .login-panel-left { flex: 1; display: none; background-color: #0f172a; flex-direction: column; justify-content: center; align-items: center; position: relative; overflow: hidden; padding: 40px; }
        .login-panel-right { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 24px; }
        
        @media (min-width: 768px) { .login-panel-left { display: flex; } }

        /* Estilos del Panel Izquierdo */
        .login-bg-pattern { position: absolute; inset: 0; opacity: 0.05; background-image: linear-gradient(rgba(251,146,60,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(251,146,60,0.5) 1px, transparent 1px); background-size: 48px 48px; }
        .login-brand-title { font-size: 3rem; font-weight: 900; color: white; letter-spacing: 0.3em; margin: 10px 0; }
        .login-divider { width: 60px; height: 2px; background-color: #ea580c; margin-bottom: 16px; }
        .login-subtitle { color: #94a3b8; font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 600; }
        .login-badge { display: flex; align-items: center; gap: 12px; background: rgba(30, 41, 59, 0.6); border: 1px solid #334155; border-radius: 12px; padding: 12px 16px; margin-top: 12px; width: 100%; max-width: 300px; }
        .login-dot { width: 8px; height: 8px; border-radius: 50%; background-color: #ea580c; }
        .login-badge-text { color: #94a3b8; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
        
        /* Estilos del Formulario */
        .login-card { width: 100%; max-width: 420px; background: white; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); padding: 40px; }
        .login-header-mobile { display: flex; flex-direction: column; align-items: center; margin-bottom: 30px; }
        @media (min-width: 768px) { .login-header-mobile { display: none; } }
        
        .login-form-title { font-size: 1.8rem; font-weight: 700; color: #1e293b; margin: 0 0 4px 0; }
        .login-form-subtitle { color: #64748b; font-size: 0.875rem; margin-bottom: 30px; }
        
        .login-input-group { margin-bottom: 20px; position: relative; }
        .login-label { display: block; font-size: 0.75rem; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; }
        .login-icon-left { position: absolute; left: 16px; top: 38px; }
        .login-icon-right { position: absolute; right: 16px; top: 38px; cursor: pointer; background: none; border: none; padding: 0; display: flex; }
        
        .login-input { width: 100%; height: 50px; padding: 0 45px; border-radius: 10px; border: 1.5px solid #cbd5e1; background-color: #f8fafc; font-size: 0.95rem; color: #0f172a; outline: none; transition: border-color 0.2s, background-color 0.2s; box-sizing: border-box;}
        .login-input:focus { border-color: #ea580c; background-color: white; }
        
        .login-btn { width: 100%; height: 50px; background-color: #ea580c; color: white; border: none; border-radius: 10px; font-size: 1.1rem; font-weight: 700; cursor: pointer; transition: background-color 0.2s, transform 0.1s; margin-top: 10px; display: flex; justify-content: center; align-items: center; gap: 10px; }
        .login-btn:hover:not(:disabled) { background-color: #c2410c; }
        .login-btn:active:not(:disabled) { transform: scale(0.98); }
        .login-btn:disabled { opacity: 0.7; cursor: not-allowed; }
        
        .login-error { background-color: #fef2f2; border: 1px solid #fecaca; color: #dc2626; padding: 12px; border-radius: 10px; font-size: 0.875rem; font-weight: 600; margin-bottom: 20px; text-align: center; }
        .login-footer-text { text-align: center; font-size: 0.75rem; color: #94a3b8; font-weight: 600; margin-top: 30px; padding-top: 20px; border-top: 1px solid #f1f5f9; }
      `}</style>

      {/* ── PANEL IZQUIERDO DECORATIVO (oculto en móvil) ── */}
      <div className="login-panel-left">
        <div className="login-bg-pattern" />
        <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <ShieldIcon />
          <h1 className="login-brand-title">JOSCIAN</h1>
          <div className="login-divider" />
          <p className="login-subtitle">Sistema de Gestión y Punto de Venta</p>

          <div style={{ marginTop: '50px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {["Acceso cifrado TLS", "Sistema de acceso controlado", "Sesiones auditadas"].map((label) => (
              <div key={label} className="login-badge">
                <span className="login-dot" />
                <span className="login-badge-text">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── PANEL DERECHO — FORMULARIO ── */}
      <div className="login-panel-right">

        <div className="login-header-mobile">
          <ShieldIcon />
          <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#0f172a', letterSpacing: '0.2em', margin: '0' }}>JOSCIAN</h1>
          <p style={{ color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px' }}>Punto de Venta</p>
        </div>

        <div className="login-card">
          <h2 className="login-form-title">Iniciar Sesión</h2>
          <p className="login-form-subtitle">Ingresa tus credenciales para continuar</p>

          <div className="login-input-group">
            <label className="login-label">Nombre de Usuario</label>
            <div className="login-icon-left"><UserIcon /></div>
            <input
              type="text"
              name="username"
              placeholder="Ingresa tu usuario"
              value={formData.username}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              autoComplete="username"
              className="login-input"
            />
          </div>

          <div className="login-input-group">
            <label className="login-label">Contraseña</label>
            <div className="login-icon-left"><LockIcon /></div>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              autoComplete="current-password"
              className="login-input"
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="login-icon-right" tabIndex={-1}>
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>

          {errorMessage && <div className="login-error">{errorMessage}</div>}

          <button onClick={handleSubmit} disabled={isLoading} className="login-btn">
            {isLoading ? "Verificando..." : "Ingresar al Sistema"}
          </button>

          <div className="login-footer-text">
            Sistema de acceso restringido · Solo personal autorizado
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;