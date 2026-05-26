import React, { useEffect, useState } from "react";
import axios from "axios";
import { AiTwotoneDollar } from "react-icons/ai";
import {
  FaChartLine, FaCalendarAlt, FaUserTie,
  FaEye, FaEyeSlash, FaTrophy, FaSearch,
  FaWarehouse, FaShoppingCart, FaExclamationTriangle,
  FaFilePdf, FaCheckCircle,
} from "react-icons/fa";
import jsPDF from "jspdf";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line,
} from "recharts";

// ─── Design Tokens ──────────────────────────────────────────────────────────
const C = {
  pageBg: "#f1f5f9",
  white: "#ffffff",
  border: "#e2e8f0",
  borderLight: "#f1f5f9",
  orange: "#ea580c",
  orangeDark: "#c2410c",
  orangeLight: "#fff7ed",
  slate800: "#1e293b",
  slate700: "#334155",
  slate600: "#475569",
  slate500: "#64748b",
  slate400: "#94a3b8",
  slate100: "#f1f5f9",
  slate50: "#f8fafc",
  emerald: "#059669",
  emeraldLight: "#ecfdf5",
  red: "#dc2626",
  redLight: "#fef2f2",
  blue: "#2563eb",
  blueLight: "#eff6ff",
  violet: "#7c3aed",
  violetLight: "#f5f3ff",
  amber: "#d97706",
};

const card = {
  background: "#ffffff",
  borderRadius: 16,
  border: "1px solid #e2e8f0",
  boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
};

// ─── Custom Recharts Tooltip ────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10,
      padding: "10px 14px", boxShadow: "0 4px 16px rgba(0,0,0,0.1)", fontSize: 13,
    }}>
      <p style={{ color: "#64748b", margin: "0 0 4px", fontWeight: 600 }}>{label}</p>
      {payload.map((e, i) => (
        <p key={i} style={{ color: "#1e293b", fontWeight: 700, margin: 0 }}>
          {e.name}: <span style={{ color: "#ea580c" }}>${parseFloat(e.value).toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
        </p>
      ))}
    </div>
  );
};

// ─── KPI Card ───────────────────────────────────────────────────────────────
const KPICard = ({ icon, label, value, sub, subColor, iconBg, iconColor }) => (
  <div style={{
    ...card, padding: "20px 22px", display: "flex", alignItems: "center",
    gap: 16, flex: "1 1 200px",
  }}>
    <div style={{
      flexShrink: 0, width: 50, height: 50, borderRadius: 14,
      background: iconBg, display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <span style={{ fontSize: 22, color: iconColor, display: "flex" }}>{icon}</span>
    </div>
    <div style={{ minWidth: 0 }}>
      <p style={{ margin: "0 0 3px", fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</p>
      <p style={{ margin: "0 0 2px", fontSize: 22, fontWeight: 800, color: "#1e293b", lineHeight: 1.2 }}>{value}</p>
      {sub && <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: subColor }}>{sub}</p>}
    </div>
  </div>
);

// ─── Section Header ─────────────────────────────────────────────────────────
const SectionHeader = ({ icon, title, action }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ color: "#ea580c", fontSize: 16, display: "flex" }}>{icon}</span>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#334155" }}>{title}</h3>
    </div>
    {action}
  </div>
);

// ─── Stock Crítico Panel (con buscador interno) ─────────────────────────────
// ─── Stock Crítico Panel (con buscador interno) ─────────────────────────────
const StockCriticoPanel = ({ datos, seleccionadosPDF, handleCheckboxChange, handleSelectAllDistribuidor, generarPDFStockCritico }) => {
  const [busqStock, setBusqStock] = useState("");

  // Filtra por nombre o código dentro de cada distribuidor
  const distribuidoresFiltrados = Object.entries(datos.stockPorDistribuidor)
    .map(([dist, prods]) => {
      const filtrados = busqStock.trim()
        ? prods.filter((p) =>
          String(p.nombre_producto || "").toLowerCase().includes(busqStock.toLowerCase()) ||
          String(p.codigo_producto || "").toLowerCase().includes(busqStock.toLowerCase())
        )
        : prods;
      return [dist, filtrados];
    })
    .filter(([, prods]) => prods.length > 0);

  const totalAlerta = datos.stockCritico.length;
  const totalSeleccionados = seleccionadosPDF.length;

  return (
    <div style={{
      backgroundColor: "#ffffff",
      borderRadius: 16,
      border: "1px solid #e2e8f0",
      boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
      padding: 24,
      flex: "2 1 340px",
      display: "flex",
      flexDirection: "column",
      gap: 16,
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <FaExclamationTriangle style={{ color: "#ea580c", fontSize: 16 }} />
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#334155", fontFamily: "inherit" }}>
            Alertas de Inventario — Stock Crítico
          </h3>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {totalSeleccionados > 0 && (
            <span style={{ fontSize: 12, fontWeight: 700, color: "#ea580c", backgroundColor: "#fff7ed", padding: "3px 10px", borderRadius: 20 }}>
              {totalSeleccionados} seleccionado(s)
            </span>
          )}
          <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, fontFamily: "inherit" }}>
            {totalAlerta} producto(s) en alerta
          </span>
        </div>
      </div>

      {/* Buscador interno */}
      {Array.isArray(datos.stockCritico) && datos.stockCritico.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 14px", flexShrink: 0 }}>
          <FaSearch style={{ color: "#94a3b8", fontSize: 12, flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Buscar producto o código en stock crítico..."
            value={busqStock}
            onChange={(e) => setBusqStock(e.target.value)}
            style={{ border: "none", background: "transparent", outline: "none", fontSize: 14, color: "#334155", width: "100%", fontFamily: "inherit" }}
          />
          {busqStock && (
            <button
              onClick={() => setBusqStock("")}
              style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", fontSize: 14, padding: 0, lineHeight: 1 }}
            >✕</button>
          )}
        </div>
      )}

      {/* Lista */}
      {Array.isArray(datos.stockCritico) && datos.stockCritico.length > 0 ? (
        distribuidoresFiltrados.length > 0 ? (
          // 🔥 SOLUCIÓN 1: Quitamos display flex y dejamos display block (por defecto) para que no haya aplastamiento
          <div style={{ overflowY: "auto", maxHeight: 460, paddingRight: 4 }}>
            {distribuidoresFiltrados.map(([distribuidor, productos]) => {
              const todosSeleccionados = productos.every((p) => seleccionadosPDF.includes(p.id_producto));
              return (
                // 🔥 SOLUCIÓN 2: flexShrink 0 y margin-bottom 12px para separarlos
                <div key={distribuidor} style={{ border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden", flexShrink: 0, marginBottom: 12 }}>
                  {/* Cabecera del distribuidor */}
                  <div style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "12px 16px", backgroundColor: "#f8fafc",
                    borderBottom: "1px solid #e2e8f0",
                  }}>
                    <input
                      type="checkbox"
                      style={{ width: 16, height: 16, accentColor: "#ea580c", cursor: "pointer", flexShrink: 0 }}
                      checked={todosSeleccionados}
                      onChange={(e) => handleSelectAllDistribuidor(e.target.checked, productos)}
                    />
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#334155", fontFamily: "inherit" }}>{distribuidor}</span>
                    <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, backgroundColor: "#fff7ed", color: "#ea580c", padding: "3px 10px", borderRadius: 20, whiteSpace: "nowrap" }}>
                      {productos.length} items
                    </span>
                  </div>

                  {/* Filas de productos */}
                  {productos.map((producto, idx) => {
                    const stock = producto.stock || 0;
                    const stockMinimo = producto.stock_minimo || 0;
                    const faltan = Math.max(0, stockMinimo - stock);

                    return (
                      <div
                        key={producto.id_producto}
                        style={{
                          display: "flex", alignItems: "center", gap: 12,
                          padding: "10px 16px",
                          borderLeft: "4px solid #dc2626",
                          borderBottom: idx < productos.length - 1 ? "1px solid #f1f5f9" : "none",
                          backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fffaf9",
                          color: "#334155",
                        }}
                      >
                        <input
                          type="checkbox"
                          style={{ width: 15, height: 15, accentColor: "#ea580c", cursor: "pointer", flexShrink: 0 }}
                          checked={seleccionadosPDF.includes(producto.id_producto)}
                          onChange={() => handleCheckboxChange(producto.id_producto)}
                        />
                        <div style={{ flex: 1, minWidth: 0, color: "#334155" }}>
                          {producto.codigo_producto && (
                            <span style={{ fontSize: 11, color: "#94a3b8", marginRight: 6, fontFamily: "monospace" }}>
                              [{producto.codigo_producto}]
                            </span>
                          )}
                          <span style={{ fontSize: 14, fontWeight: 600, color: "#334155", fontFamily: "inherit" }}>
                            {producto.nombre_producto}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                          <span style={{ fontSize: 12, color: "#64748b", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                            Mín: <strong style={{ color: "#334155" }}>{stockMinimo}</strong>
                          </span>
                          <span style={{ backgroundColor: "#fef2f2", color: "#dc2626", fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 20, whiteSpace: "nowrap" }}>
                            Stock: {stock}
                          </span>
                          <span style={{ backgroundColor: "#fff7ed", color: "#ea580c", fontSize: 12, fontWeight: 700, padding: "4px 10px", borderRadius: 20, whiteSpace: "nowrap" }}>
                            Faltan: {faltan}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ color: "#94a3b8", fontSize: 14, textAlign: "center", padding: "20px 0", margin: 0, fontFamily: "inherit" }}>
            No se encontraron productos para "{busqStock}".
          </p>
        )
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 0", textAlign: "center" }}>
          <FaCheckCircle style={{ color: "#059669", fontSize: 40, marginBottom: 12 }} />
          <p style={{ color: "#059669", fontWeight: 700, fontSize: 14, margin: "0 0 4px", fontFamily: "inherit" }}>¡Todo en orden!</p>
          <p style={{ color: "#94a3b8", fontSize: 13, margin: 0, fontFamily: "inherit" }}>No hay productos en nivel crítico.</p>
        </div>
      )}

      {/* Botón PDF */}
      <button
        onClick={generarPDFStockCritico}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
          gap: 8, backgroundColor: "#ea580c", color: "#ffffff",
          fontWeight: 700, fontSize: 14, borderRadius: 12,
          padding: "14px 0", border: "none", cursor: "pointer",
          boxShadow: "0 2px 8px rgba(234,88,12,0.3)",
          fontFamily: "inherit", transition: "background-color 0.2s",
          flexShrink: 0 // 🔥 Para que el botón tampoco se aplaste
        }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#c2410c")}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#ea580c")}
      >
        <FaFilePdf />
        Generar Pedido de Proveedores (PDF)
        {totalSeleccionados > 0 && (
          <span style={{ backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 20, padding: "1px 8px", fontSize: 12, marginLeft: 4 }}>
            {totalSeleccionados}
          </span>
        )}
      </button>
    </div>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
const DashboardInicio = () => {

  const [datos, setDatos] = useState({
    gananciaInventario: null,
    valorInventario: null,
    productosStock: [],
    stockCritico: [],
    stockPorDistribuidor: {},
    rendimientoVendedores: [],
    topProductos: [],
    historialVentas: [],
    detalleVentaPorDia: [],
    detalleVentaPorDiaJose: [],
    detalleVentaPorDiaFerre: [],
    detalleVentaPorMes: [],
  });

  const [error, setError] = useState(null);
  const [fechaFiltro, setFechaFiltro] = useState("dia");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [seleccionadosPDF, setSeleccionadosPDF] = useState([]);
  const [mostrarDetalles, setMostrarDetalles] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const fetchDatos = async () => {
    try {
      const BASE_URL =
        window.location.hostname === "localhost" || window.location.hostname.includes("192.168")
          ? `http://${window.location.hostname}:4000` : "";

      const fechasQuery =
        fechaInicio && fechaFin ? `?desde=${fechaInicio}&hasta=${fechaFin}` : `?filtro=${fechaFiltro}`;

      const [inventarioRes, stockRes, rendimientoRes, stockCriticoRes, topVentaRes, historialRes] =
        await Promise.all([
          axios.get(`${BASE_URL}/api/informes/valor-total-inventario`),
          axios.get(`${BASE_URL}/api/informes/productos-stock`),
          axios.get(`${BASE_URL}/api/informes/ventas-por-vendedor${fechasQuery}`),
          axios.get(`${BASE_URL}/api/informes/stock-critico`),
          axios.get(`${BASE_URL}/api/informes/top-productos${fechasQuery}`),
          axios.get(`${BASE_URL}/api/informes/historial-ventas${fechasQuery}`),
        ]);

      let detalleVentaPorDia = [], detalleVentaPorDiaJose = [], detalleVentaPorDiaFerre = [], detalleVentaPorMes = [];

      if (fechaFiltro === "dia" && fechaInicio) {
        const r1 = await axios.get(`${BASE_URL}/api/informes/ventas/detalle-dia?fecha=${fechaInicio}`);
        detalleVentaPorDia = r1.data;
        const r2 = await axios.get(`${BASE_URL}/api/informes/ventas/jose?fecha=${fechaInicio}`);
        detalleVentaPorDiaJose = r2.data;
        const r3 = await axios.get(`${BASE_URL}/api/informes/ventas/ferre?fecha=${fechaInicio}`);
        detalleVentaPorDiaFerre = r3.data;
      }

      if (fechaFiltro === "mes" && fechaInicio && fechaFin) {
        const r4 = await axios.get(`${BASE_URL}/api/informes/ventas/ventasPorMes?desde=${fechaInicio}&hasta=${fechaFin}`);
        detalleVentaPorMes = r4.data;
      }

      const inventario = inventarioRes.data;
      const stockCritico = stockCriticoRes.data;
      const stockPorDistribuidor = {};

      if (Array.isArray(stockCritico)) {
        stockCritico.forEach((p) => {
          // 🔥 CORRECCIÓN: Si el producto no tiene distribuidor, lo asignamos a una categoría por defecto
          const nombreDist = p.nombre_distribuidor || "Sin Distribuidor Asignado";
          if (!stockPorDistribuidor[nombreDist]) stockPorDistribuidor[nombreDist] = [];
          stockPorDistribuidor[nombreDist].push(p);
        });
      }

      setDatos((prev) => ({
        ...prev,
        valorInventario: inventario.valor_inventario,
        gananciaInventario: inventario.ganancia_inventario,
        productosStock: stockRes.data,
        rendimientoVendedores: rendimientoRes.data,
        topProductos: topVentaRes.data || [],
        historialVentas: historialRes.data || [],
        detalleVentaPorDia, detalleVentaPorDiaJose, detalleVentaPorDiaFerre, detalleVentaPorMes,
        stockCritico: stockCritico || [],
        stockPorDistribuidor,
      }));
    } catch (err) {
      console.error(err);
      setError("Error al cargar estadísticas");
    }
  };

  useEffect(() => { fetchDatos(); }, [fechaFiltro, fechaInicio, fechaFin]);

  const handleCheckboxChange = (idProducto) => {
    setSeleccionadosPDF((prev) =>
      prev.includes(idProducto) ? prev.filter((id) => id !== idProducto) : [...prev, idProducto]
    );
  };

  // 🔥 CORRECCIÓN: Ahora recibe la lista de productos filtrados directamente para ser más inteligente
  const handleSelectAllDistribuidor = (isChecked, productosAfectados) => {
    const ids = productosAfectados.map((p) => p.id_producto);
    if (isChecked) {
      setSeleccionadosPDF((prev) => Array.from(new Set([...prev, ...ids])));
    } else {
      setSeleccionadosPDF((prev) => prev.filter((id) => !ids.includes(id)));
    }
  };

  const generarPDFStockCritico = () => {
    if (seleccionadosPDF.length === 0) {
      alert("Por favor, selecciona al menos un producto para generar el PDF del pedido.");
      return;
    }
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Pedido de Stock Faltante", 14, 20);
    let y = 30;
    const productosAImprimir = datos.stockCritico.filter((p) => seleccionadosPDF.includes(p.id_producto));
    const distribuidores = productosAImprimir.reduce((acc, p) => {
      const dist = p.nombre_distribuidor || "Sin Distribuidor Asignado";
      if (!acc[dist]) acc[dist] = [];
      acc[dist].push(p);
      return acc;
    }, {});

    Object.entries(distribuidores).forEach(([dist, productos]) => {
      doc.setFontSize(12); doc.setTextColor(0, 48, 132);
      doc.text(`Distribuidor: ${dist}`, 14, y); y += 7; doc.setTextColor(0, 0, 0);
      productos.forEach((p) => {
        const stock = p.stock || 0;
        const stockMin = p.stock_minimo || 0;
        doc.text(`- [${p.codigo_producto || "S/C"}] ${p.nombre_producto} | Faltan: ${Math.max(0, stockMin - stock)} (Stock: ${stock})`, 20, y);
        y += 6;
        if (y > 280) { doc.addPage(); y = 20; }
      });
      y += 5;
    });
    doc.save("pedido_proveedores.pdf");
  };

  const formatearFechaHora = (fechaString) => {
    if (!fechaString) return "--:--";
    return new Date(fechaString).toLocaleString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true, day: "2-digit", month: "2-digit" });
  };

  const ventasFiltradas = datos.detalleVentaPorDia.filter((v) => {
    const t = busqueda.toLowerCase();
    return String(v.nombre_producto || "").toLowerCase().includes(t) || String(v.codigo_producto || "").toLowerCase().includes(t);
  });

  const totalDelDia = datos.detalleVentaPorDia.reduce((a, v) => a + parseFloat(v.total_linea), 0);
  const gananciaDelDia = datos.detalleVentaPorDia.reduce((a, v) => a + (parseFloat(v.precio_unitario) - parseFloat(v.precio_compra)) * v.cantidad, 0);
  const totalDelDiaJose = datos.detalleVentaPorDiaJose.reduce((a, v) => a + parseFloat(v.total_linea), 0);
  const totalDelDiaFerre = datos.detalleVentaPorDiaFerre.reduce((a, v) => a + parseFloat(v.total_linea), 0);
  const fmt = (n) => parseFloat(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });

  const inputBase = {
    padding: "8px 12px", borderRadius: 10, border: "1px solid #e2e8f0",
    fontSize: 14, color: "#334155", background: "#f8fafc", outline: "none",
    fontFamily: "inherit",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", padding: "24px 16px", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>

        {/* Error banner */}
        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", color: "#dc2626", borderRadius: 12, padding: "10px 16px", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
            <FaExclamationTriangle /> {error}
          </div>
        )}

        {/* ══ 1. FILTROS ════════════════════════════════════════════════ */}
        <div style={{ ...card, padding: "14px 20px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#64748b", fontWeight: 700, fontSize: 14 }}>
              <FaCalendarAlt style={{ color: "#ea580c" }} />
              <span>Filtrar por:</span>
            </div>
            <select value={fechaFiltro} onChange={(e) => setFechaFiltro(e.target.value)} style={{ ...inputBase, cursor: "pointer" }}>
              <option value="dia">Día</option>
              <option value="semana">Semana</option>
              <option value="mes">Mes</option>
            </select>
            {fechaFiltro === "dia" && (
              <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} style={inputBase} />
            )}
            {(fechaFiltro === "semana" || fechaFiltro === "mes") && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} style={inputBase} />
                <span style={{ color: "#94a3b8", fontSize: 13 }}>hasta</span>
                <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} style={inputBase} />
              </div>
            )}
          </div>
        </div>

        {/* ══ 2. KPI CARDS ══════════════════════════════════════════════ */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          <KPICard icon={<FaWarehouse />} label="Valor Total Inventario" value={datos.valorInventario ? `$${fmt(datos.valorInventario)}` : "—"} sub={datos.gananciaInventario ? `Ganancia potencial: $${fmt(datos.gananciaInventario)}` : "Cargando..."} subColor="#059669" iconBg="#fff7ed" iconColor="#ea580c" />
          <KPICard icon={<FaShoppingCart />} label="Ventas del Periodo" value={`$${fmt(totalDelDia)}`} sub={`Ganancia neta: $${fmt(gananciaDelDia)}`} subColor="#059669" iconBg="#ecfdf5" iconColor="#059669" />
          <KPICard icon={<AiTwotoneDollar />} label="División Ferretería" value={`$${fmt(totalDelDiaFerre)}`} sub="Total del día/periodo" subColor="#94a3b8" iconBg="#eff6ff" iconColor="#2563eb" />
          <KPICard icon={<FaUserTie />} label="División José" value={`$${fmt(totalDelDiaJose)}`} sub="Total del día/periodo" subColor="#94a3b8" iconBg="#f5f3ff" iconColor="#7c3aed" />
        </div>

        {/* ══ 3. GRÁFICAS ═══════════════════════════════════════════════ */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>

          {Array.isArray(datos.historialVentas) && datos.historialVentas.length > 0 && (
            <div style={{ ...card, padding: 24, flex: "2 1 380px" }}>
              <SectionHeader icon={<FaChartLine />} title="Historial de Ventas" />
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={datos.historialVentas}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="fecha" tickFormatter={(t) => t ? t.substring(5, 10) : ""} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="total_dia" name="Ventas ($)" stroke="#ea580c" strokeWidth={3} dot={{ r: 3, fill: "#ea580c", strokeWidth: 0 }} activeDot={{ r: 6, fill: "#ea580c" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div style={{ ...card, padding: 24, flex: "1 1 220px", display: "flex", flexDirection: "column" }}>
            <SectionHeader icon={<FaTrophy />} title="Top Productos" />
            <div style={{ flex: 1, overflowY: "auto", maxHeight: 280 }}>
              {Array.isArray(datos.topProductos) && datos.topProductos.length > 0 ? (
                datos.topProductos.map((prod, index) => (
                  <div key={prod.id_producto} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <span style={{ fontSize: 12, fontWeight: 800, width: 24, textAlign: "right", flexShrink: 0, color: index < 3 ? "#d97706" : "#94a3b8" }}>#{index + 1}</span>
                      <span style={{ fontSize: 14, color: "#334155", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{prod.nombre_producto}</span>
                    </div>
                    <span style={{ flexShrink: 0, marginLeft: 8, background: "#ecfdf5", color: "#059669", fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 20 }}>
                      {prod.veces_vendido}
                    </span>
                  </div>
                ))
              ) : (
                <p style={{ color: "#94a3b8", fontSize: 14, textAlign: "center", paddingTop: 20 }}>Sin ventas en este periodo.</p>
              )}
            </div>
          </div>
        </div>

        {/* ══ 4. RENDIMIENTO + STOCK CRÍTICO ════════════════════════════ */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>

          {Array.isArray(datos.rendimientoVendedores) && datos.rendimientoVendedores.length > 0 && (
            <div style={{ ...card, padding: 24, flex: "1 1 240px" }}>
              <SectionHeader icon={<FaUserTie />} title="Rendimiento Vendedores" />
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={datos.rendimientoVendedores} barSize={30}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="nombre" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="total_vendido" name="Vendido ($)" fill="#ea580c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <StockCriticoPanel
            datos={datos}
            seleccionadosPDF={seleccionadosPDF}
            handleCheckboxChange={handleCheckboxChange}
            handleSelectAllDistribuidor={handleSelectAllDistribuidor}
            generarPDFStockCritico={generarPDFStockCritico}
          />
        </div>

        {/* ══ 5. AUDITORÍA DE CAJA ═══════════════════════════════════════ */}
        <div style={{ ...card, overflow: "hidden" }}>
          <button
            onClick={() => setMostrarDetalles(!mostrarDetalles)}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {mostrarDetalles ? <FaEyeSlash style={{ color: "#94a3b8", fontSize: 16 }} /> : <FaEye style={{ color: "#94a3b8", fontSize: 16 }} />}
              <span style={{ fontSize: 14, fontWeight: 700, color: "#475569" }}>
                {mostrarDetalles ? "Ocultar Auditoría de Caja" : "Ver Detalles de Ventas del Día (Auditoría de Caja)"}
              </span>
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, padding: "4px 14px", borderRadius: 20, background: mostrarDetalles ? "#fff7ed" : "#f1f5f9", color: mostrarDetalles ? "#ea580c" : "#64748b" }}>
              {mostrarDetalles ? "Ocultar" : "Expandir"}
            </span>
          </button>

          {mostrarDetalles && (
            <div style={{ borderTop: "1px solid #e2e8f0", padding: "20px 24px 24px", display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Header + buscador */}
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#334155" }}>Detalle Completo de Operaciones</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: "8px 14px" }}>
                  <FaSearch style={{ color: "#94a3b8", fontSize: 12, flexShrink: 0 }} />
                  <input
                    type="text" placeholder="Buscar producto o código..." value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    style={{ border: "none", background: "transparent", outline: "none", fontSize: 14, color: "#334155", width: 220, fontFamily: "inherit" }}
                  />
                </div>
              </div>

              {/* Tabla */}
              {Array.isArray(ventasFiltradas) && ventasFiltradas.length > 0 ? (
                <div style={{ overflowX: "auto", borderRadius: 12, border: "1px solid #e2e8f0" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
                    <thead>
                      <tr style={{ background: "#1e293b" }}>
                        {["Hora / Fecha", "Código", "Producto", "Cant.", "P. Unit.", "Total"].map((h) => (
                          <th key={h} style={{ padding: "12px 16px", color: "#e2e8f0", fontWeight: 700, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ventasFiltradas.map((venta, idx) => (
                        <tr key={venta.id_detalle} style={{ borderBottom: "1px solid #f1f5f9", background: idx % 2 === 0 ? "#ffffff" : "#f8fafc" }}>
                          <td style={{ padding: "11px 16px", color: "#94a3b8", whiteSpace: "nowrap" }}>{formatearFechaHora(venta.fecha_completa)}</td>
                          <td style={{ padding: "11px 16px", color: "#64748b", fontFamily: "monospace", fontSize: 13 }}>{venta.codigo_producto}</td>
                          <td style={{ padding: "11px 16px", color: "#334155", fontWeight: 500 }}>{venta.nombre_producto}</td>
                          <td style={{ padding: "11px 16px", color: "#475569", textAlign: "center" }}>{venta.cantidad}</td>
                          <td style={{ padding: "11px 16px", color: "#475569" }}>${parseFloat(venta.precio_unitario).toFixed(2)}</td>
                          <td style={{ padding: "11px 16px", color: "#1e293b", fontWeight: 800 }}>${parseFloat(venta.total_linea).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ color: "#94a3b8", fontSize: 14, textAlign: "center", padding: "24px 0", margin: 0 }}>
                  {busqueda ? `No se encontraron resultados para "${busqueda}".` : "No hay ventas en este periodo."}
                </p>
              )}

              {/* Resumen divisiones */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
                <div style={{ flex: "1 1 180px", background: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0", padding: "16px 20px" }}>
                  <p style={{ margin: "0 0 6px", fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em" }}>División Ferretería</p>
                  <p style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#1e293b" }}>${fmt(totalDelDiaFerre)}</p>
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "#94a3b8" }}>Total del periodo</p>
                </div>
                <div style={{ flex: "1 1 180px", background: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0", padding: "16px 20px" }}>
                  <p style={{ margin: "0 0 6px", fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em" }}>División José</p>
                  <p style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#1e293b" }}>${fmt(totalDelDiaJose)}</p>
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "#94a3b8" }}>Total del periodo</p>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default DashboardInicio;