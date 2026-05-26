import React, { useState, useEffect } from "react";
import { Routes, Route, Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaHome, FaBox, FaPlus, FaShoppingCart, FaChartBar, FaUser, FaSignOutAlt,
  FaBars, FaTimes, FaTags, FaExternalLinkAlt, FaReceipt
} from "react-icons/fa";
import Productos from "../GestionProductos/GestionProductos";
import NuevosElementos from "../DistribuidoresMarcas/DistribuidoresMarcas";
import Venta from "../Ventas/Venta";
import Categorias from "../Categorias/Categorias";
import TrabajadoresLogin from "../Trabajadores/TrabajadoresLogin";
import DashboardInicio from "../DashboardInicio/DashboardInicio";
import HistorialVentas from "../HistorialVentas/HistorialVentas";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";

// ─── DESIGN TOKENS ───────────────────────────────────────────
const T = {
  sidebar: "#0c1526",
  sidebarBorder: "rgba(255,255,255,0.06)",
  navItem: "rgba(255,255,255,0)",
  navItemHover: "rgba(255,255,255,0.06)",
  navItemActive: "#ea580c",
  navTextMuted: "#94a3b8",
  navTextActive: "#ffffff",
  logoAccent: "#f97316",
  content: "#f0f4f8",
  headerBg: "#0c1526",
  divider: "rgba(148,163,184,0.12)",
};

// ─── INLINE STYLES ───────────────────────────────────────────
const S = {
  // App shell
  appShell: {
    display: "flex",
    height: "100vh",
    width: "100%",
    backgroundColor: T.content,
    overflow: "hidden",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
  },

  // ── Sidebar (desktop: always visible, mobile: drawer) ──────
  sidebarBase: {
    display: "flex",
    flexDirection: "column",
    width: 256,
    backgroundColor: T.sidebar,
    height: "100%",
    flexShrink: 0,
    borderRight: `1px solid ${T.sidebarBorder}`,
    transition: "transform 300ms cubic-bezier(0.4,0,0.2,1)",
    zIndex: 50,
  },
  sidebarDesktop: {
    // Visible in md+, hidden in mobile via inline media logic (handled with state + style below)
  },

  // ── Logo area ──────────────────────────────────────────────
  logoWrap: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "22px 20px 18px",
    borderBottom: `1px solid ${T.sidebarBorder}`,
    flexShrink: 0,
  },
  logoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: `linear-gradient(135deg, ${T.logoAccent} 0%, #c2410c 100%)`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    fontSize: 16,
    flexShrink: 0,
    boxShadow: "0 4px 12px rgba(234,88,12,0.35)",
  },
  logoText: {
    fontSize: 17,
    fontWeight: 800,
    color: "#f1f5f9",
    letterSpacing: "-0.3px",
    lineHeight: 1.15,
  },
  logoSub: {
    fontSize: 11,
    fontWeight: 500,
    color: T.navTextMuted,
    letterSpacing: "0.4px",
    textTransform: "uppercase",
  },

  // ── Nav links ──────────────────────────────────────────────
  navList: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    padding: "12px 10px",
    flex: 1,
    overflowY: "auto",
  },
  navSectionLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: "rgba(148,163,184,0.5)",
    textTransform: "uppercase",
    letterSpacing: "1.2px",
    padding: "12px 10px 6px",
  },
  navLinkBase: {
    display: "flex",
    alignItems: "center",
    gap: 11,
    padding: "10px 14px",
    borderRadius: 9,
    fontWeight: 500,
    fontSize: 13.5,
    color: T.navTextMuted,
    textDecoration: "none",
    transition: "background 0.15s, color 0.15s",
    cursor: "pointer",
    border: "none",
    width: "100%",
    textAlign: "left",
    background: "transparent",
  },
  navLinkHover: {
    background: T.navItemHover,
    color: "#e2e8f0",
  },
  navLinkActive: {
    background: T.navItemActive,
    color: T.navTextActive,
    fontWeight: 700,
    boxShadow: "0 4px 14px rgba(234,88,12,0.30)",
  },
  navIcon: {
    fontSize: 14,
    flexShrink: 0,
    opacity: 0.85,
  },
  navIconActive: {
    opacity: 1,
  },

  // ── Sidebar footer ─────────────────────────────────────────
  sidebarFooter: {
    padding: "10px 10px 16px",
    borderTop: `1px solid ${T.sidebarBorder}`,
    flexShrink: 0,
  },
  logoutBtn: {
    display: "flex",
    alignItems: "center",
    gap: 11,
    padding: "10px 14px",
    borderRadius: 9,
    fontWeight: 600,
    fontSize: 13.5,
    color: "#fca5a5",
    background: "transparent",
    border: "none",
    width: "100%",
    textAlign: "left",
    cursor: "pointer",
    transition: "background 0.15s, color 0.15s",
  },
  truperLink: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    padding: "9px 14px",
    borderRadius: 9,
    fontSize: 12,
    fontWeight: 600,
    color: T.navTextMuted,
    textDecoration: "none",
    border: `1px solid ${T.sidebarBorder}`,
    margin: "8px 0 0",
    transition: "background 0.15s, color 0.15s, border-color 0.15s",
  },

  // ── Mobile header ──────────────────────────────────────────
  mobileHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: 56,
    backgroundColor: T.headerBg,
    padding: "0 16px",
    flexShrink: 0,
    borderBottom: `1px solid ${T.sidebarBorder}`,
    boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
  },
  mobileLogoText: {
    fontSize: 16,
    fontWeight: 800,
    color: "#f1f5f9",
    letterSpacing: "-0.2px",
  },
  mobileLogoAccent: {
    color: T.logoAccent,
  },
  hamburgerBtn: {
    background: "transparent",
    border: "none",
    color: "#94a3b8",
    fontSize: 20,
    cursor: "pointer",
    padding: "6px",
    borderRadius: 7,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.15s",
  },
  closeBtn: {
    background: "transparent",
    border: "none",
    color: "#94a3b8",
    fontSize: 18,
    cursor: "pointer",
    padding: "6px",
    borderRadius: 7,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Overlay ────────────────────────────────────────────────
  overlay: {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
    zIndex: 40,
    backdropFilter: "blur(2px)",
  },

  // ── Content area ───────────────────────────────────────────
  contentCol: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    height: "100%",
    overflow: "hidden",
  },
  contentScroll: {
    flex: 1,
    overflowY: "auto",
    padding: 16,
    backgroundColor: T.content,
  },
};

// ─── HOOK: Window width ──────────────────────────────────────
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
};

// ─── NAV LINK with hover state ───────────────────────────────
const NavLink = ({ to, icon, name, active, onClick }) => {
  const [hovered, setHovered] = useState(false);
  const style = {
    ...S.navLinkBase,
    ...(active ? S.navLinkActive : hovered ? S.navLinkHover : {}),
  };
  return (
    <Link
      to={to}
      style={style}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <span style={{ ...S.navIcon, ...(active ? S.navIconActive : {}) }}>
        {icon}
      </span>
      <span>{name}</span>
      {active && (
        <span style={{
          marginLeft: "auto",
          width: 6, height: 6,
          borderRadius: "50%",
          background: "rgba(255,255,255,0.7)",
          flexShrink: 0,
        }} />
      )}
    </Link>
  );
};

// ─── SIDEBAR CONTENT (reutilizado en desktop y en drawer móvil)
const SidebarContent = ({ location, menuOptions, onNavClick, onLogout }) => {
  const [logoutHovered, setLogoutHovered] = useState(false);
  const [truperHovered, setTruperHovered] = useState(false);

  return (
    <>
      {/* Logo */}
      <div style={S.logoWrap}>
        <div style={S.logoIcon}><FaHome /></div>
        <div>
          <div style={S.logoText}>
            JOSCIAN <span style={{ color: T.logoAccent }}>HOGAR</span>
          </div>
          <div style={S.logoSub}>Panel Administrativo</div>
        </div>
      </div>

      {/* Nav links */}
      <nav style={S.navList}>
        <div style={S.navSectionLabel}>Navegación</div>
        {menuOptions.map(({ name, path, icon }) => (
          <NavLink
            key={name}
            to={path}
            icon={icon}
            name={name}
            active={location.pathname === path}
            onClick={onNavClick}
          />
        ))}
      </nav>

      {/* Footer */}
      <div style={S.sidebarFooter}>
        <button
          style={{
            ...S.logoutBtn,
            ...(logoutHovered ? { background: "rgba(239,68,68,0.12)", color: "#f87171" } : {}),
          }}
          onClick={onLogout}
          onMouseEnter={() => setLogoutHovered(true)}
          onMouseLeave={() => setLogoutHovered(false)}
        >
          <FaSignOutAlt style={{ fontSize: 14 }} />
          <span>Cerrar sesión</span>
        </button>

        <a
          href="https://www.truper.com/CatVigente/"
          target="_blank"
          rel="noreferrer"
          style={{
            ...S.truperLink,
            ...(truperHovered ? { background: T.navItemHover, color: "#e2e8f0", borderColor: "rgba(255,255,255,0.15)" } : {}),
          }}
          onMouseEnter={() => setTruperHovered(true)}
          onMouseLeave={() => setTruperHovered(false)}
        >
          <FaExternalLinkAlt style={{ fontSize: 11 }} />
          Catálogo Truper
        </a>
      </div>
    </>
  );
};

// ─── MENU COMPONENT ──────────────────────────────────────────
const Menu = () => {
  const [role, setRole] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setRole(decoded.role);
      } catch (error) {
        console.error("Token inválido", error);
      }
    }
  }, []);

  // 🔥 AQUÍ AGREGAMOS EL HISTORIAL AL ARREGLO DE OPCIONES
  const menuOptions = [
    { name: "Informes", path: "/", icon: <FaChartBar /> },
    { name: "Gestion de Productos", path: "/productos", icon: <FaBox /> },
    { name: "Gestionar Distribuidores y Marcas", path: "/distribuidores", icon: <FaPlus /> },
    { name: "Venta", path: "/ventas", icon: <FaShoppingCart /> },
    { name: "Historial de Ventas", path: "/historial", icon: <FaReceipt /> }, // <--- NUEVO BOTÓN
    { name: "Categorias", path: "/categorias", icon: <FaTags /> },
    { name: "Trabajador", path: "/trabajadores", icon: <FaUser /> },
  ];

  const handleLogout = () => {
    Swal.fire({
      title: '¿Estás seguro?',
      text: "¿Quieres salir del programa?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#aaa',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem('token');
        localStorage.removeItem("estaAutenticado");
        localStorage.removeItem("rolUsuario");
        window.location.href = "/login";
      }
    });
  };

  return (
    <>
      {/* Google Font */}
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');`}</style>

      <div style={S.appShell}>

        {/* ══════════════════════════════════════════
            SIDEBAR DESKTOP (md+): siempre visible
        ══════════════════════════════════════════ */}
        {!isMobile && (
          <aside style={S.sidebarBase}>
            <SidebarContent
              location={location}
              menuOptions={menuOptions}
              onNavClick={() => { }}
              onLogout={handleLogout}
            />
          </aside>
        )}

        {/* ══════════════════════════════════════════
            COLUMNA DERECHA (header móvil + contenido)
        ══════════════════════════════════════════ */}
        <div style={S.contentCol}>

          {/* ── Header superior (solo móvil) ─────── */}
          {isMobile && (
            <header style={S.mobileHeader}>
              <button
                style={S.hamburgerBtn}
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Abrir menú"
              >
                <FaBars />
              </button>
              <span style={S.mobileLogoText}>
                JOSCIAN <span style={S.mobileLogoAccent}>HOGAR</span>
              </span>
              {/* Placeholder derecho para centrar el logo */}
              <span style={{ width: 32 }} />
            </header>
          )}

          {/* ── Área de rutas (scroll independiente) ─ */}
          <main style={S.contentScroll}>
            <Routes>
              <Route path="/" element={<DashboardInicio />} />
              <Route path="/productos" element={<Productos />} />
              <Route path="/distribuidores" element={<NuevosElementos />} />
              <Route path="/ventas" element={<Venta />} />

              {/* 🔥 AQUÍ REGISTRAMOS LA NUEVA PANTALLA */}
              <Route path="/historial" element={<HistorialVentas />} />

              <Route path="/categorias" element={<Categorias />} />
              <Route path="/trabajadores" element={<TrabajadoresLogin />} />
              <Route path="*" element={<DashboardInicio />} />
            </Routes>
          </main>
        </div>

        {/* ══════════════════════════════════════════
            DRAWER MÓVIL (slide-in desde la izquierda)
        ══════════════════════════════════════════ */}
        {isMobile && (
          <>
            {/* Overlay */}
            {isMobileMenuOpen && (
              <div
                style={S.overlay}
                onClick={() => setIsMobileMenuOpen(false)}
              />
            )}

            {/* Drawer panel */}
            <aside
              style={{
                ...S.sidebarBase,
                position: "fixed",
                top: 0,
                left: 0,
                height: "100%",
                transform: isMobileMenuOpen ? "translateX(0)" : "translateX(-100%)",
                boxShadow: isMobileMenuOpen ? "4px 0 32px rgba(0,0,0,0.4)" : "none",
              }}
            >
              {/* Close button row */}
              <div style={{
                display: "flex",
                justifyContent: "flex-end",
                padding: "10px 12px 0",
                flexShrink: 0,
              }}>
                <button
                  style={S.closeBtn}
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Cerrar menú"
                >
                  <FaTimes />
                </button>
              </div>

              <SidebarContent
                location={location}
                menuOptions={menuOptions}
                onNavClick={() => setIsMobileMenuOpen(false)}
                onLogout={handleLogout}
              />
            </aside>
          </>
        )}

      </div>
    </>
  );
};

export default Menu;