import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { FaSearch, FaCalendarAlt, FaBan, FaPrint } from "react-icons/fa";
import { TENANT } from "../../config/tenant";
import { PrinterService } from "../../services/printerService";
import { api } from "../../services/api";

const HistorialVentas = () => {
    const [ventas, setVentas] = useState([]);
    const [busquedaFolio, setBusquedaFolio] = useState("");
    const [fecha, setFecha] = useState(""); // 🔥 Solo una fecha
    const [cargando, setCargando] = useState(false);

    // Obtener la fecha de hoy por defecto al cargar la pantalla
    useEffect(() => {
        const hoy = new Date().toISOString().split("T")[0];
        setFecha(hoy);
    }, []);

    // Buscar automáticamente cuando cambie la fecha
    useEffect(() => {
        if (fecha) {
            fetchVentas();
        }
    }, [fecha]);

    const fetchVentas = async () => {
        setCargando(true);
        try {
            // 🔥 Le mandamos la misma fecha en 'desde' y 'hasta' para que busque solo ese día
            const { data } = await api.get(`/ventas/historial?desde=${fecha}&hasta=${fecha}`);
            setVentas(data || []);
        } catch (error) {
            console.error("Error al obtener historial:", error);
            Swal.fire("Error", "No se pudo cargar el historial de ventas.", "error");
        } finally {
            setCargando(false);
        }
    };

    const ventasFiltradas = ventas.filter((v) =>
        String(v.id_venta).includes(busquedaFolio.trim())
    );

    const handleReimprimir = async (venta) => {
        try {
            const { data: detalle } = await api.get(`/ventas/${venta.id_venta}/detalle`);

            // 🔥 FIX IMPRESORA: Mapeamos exactamente con los nombres de variables que usa tu PrinterService
            const carritoImpresion = detalle.map(d => ({
                id_producto: d.id_producto,
                nombre_producto: d.nombre_producto || "Producto",
                cantidad: Number(d.cantidad) || 1,             // Aseguramos que sea número
                cantidad_en_piezas: Number(d.cantidad) || 1,   // Por si la impresora usa este
                presentacion: d.unidad_venta || "pieza",       // Evita el error 'toString' de undefined
                precio_venta: Number(d.precio_unitario) || 0,
                subtotal: Number(d.subtotal) || 0
            }));

            const esCelular = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

            const clienteData = { nombre_completo: venta.nombre_cliente || "Público General" };

            if (esCelular) {
                PrinterService.imprimirCelular(carritoImpresion, venta.total, venta.id_venta, clienteData);
            } else {
                PrinterService.imprimirEscritorio(carritoImpresion, venta.total, venta.id_venta, clienteData);
            }
        } catch (error) {
            console.error("Error reimprimiendo:", error);
            Swal.fire("Error", "No se pudo obtener el detalle para reimprimir.", "error");
        }
    };

    const handleCancelarVenta = async (venta) => {
        const confirm = await Swal.fire({
            title: `¿Cancelar Venta #${venta.id_venta}?`,
            text: "El stock de los productos regresará al inventario y el dinero se restará de la caja.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            confirmButtonText: "Sí, Cancelar Venta",
            cancelButtonText: "Salir"
        });

        if (confirm.isConfirmed) {
            try {
                await api.put(`/ventas/${venta.id_venta}/cancelar`);
                Swal.fire("Cancelada", "La venta ha sido cancelada y el stock restaurado.", "success");
                fetchVentas();
            } catch (error) {
                Swal.fire("Error", "Ocurrió un problema al cancelar la venta.", "error");
            }
        }
    };

    const formatearFechaHora = (fechaString) => {
        if (!fechaString) return "--:--";
        return new Date(fechaString).toLocaleString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true, day: "2-digit", month: "2-digit", year: "numeric" });
    };

    const fmt = (n) => parseFloat(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2 });

    return (
        <div style={{ minHeight: "100vh", backgroundColor: "#f8fafc", padding: "24px 16px", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
            <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>

                {/* HEADER */}
                <div>
                    <h2 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: "#0f2354", letterSpacing: "-0.5px" }}>Historial de Ventas</h2>
                    <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Consulta ventas pasadas, reimprime tickets y gestiona devoluciones.</p>
                </div>

                {/* BARRA DE BÚSQUEDA Y FILTROS */}
                <div style={{ backgroundColor: "#ffffff", borderRadius: 16, padding: "16px 24px", border: "1px solid #e2e8f0", boxShadow: "0 2px 10px rgba(0,0,0,0.03)", display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>

                    <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "1 1 300px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, backgroundColor: "#f1f5f9", padding: "10px 16px", borderRadius: 12, flex: 1 }}>
                            <FaSearch color="#94a3b8" />
                            <input
                                type="text"
                                placeholder="Buscar por # Folio..."
                                value={busquedaFolio}
                                onChange={(e) => setBusquedaFolio(e.target.value)}
                                style={{ border: "none", background: "transparent", outline: "none", width: "100%", fontSize: 15, color: "#1e293b", fontFamily: "inherit" }}
                            />
                        </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#64748b", fontWeight: 700, fontSize: 14 }}>
                            <FaCalendarAlt color={TENANT.colores.primario} />
                            <span>Fecha:</span>
                        </div>
                        {/* 🔥 Un solo input de fecha */}
                        <input
                            type="date"
                            value={fecha}
                            onChange={(e) => setFecha(e.target.value)}
                            style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #e2e8f0", outline: "none", fontFamily: "inherit", color: "#1e293b", fontWeight: 600 }}
                        />
                    </div>
                </div>

                {/* TABLA DE RESULTADOS */}
                <div style={{ backgroundColor: "#ffffff", borderRadius: 16, border: "1px solid #e2e8f0", boxShadow: "0 2px 10px rgba(0,0,0,0.03)", overflow: "hidden" }}>
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
                            <thead style={{ backgroundColor: "#0f2354", color: "#ffffff" }}>
                                <tr>
                                    <th style={{ padding: "14px 20px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>Folio</th>
                                    <th style={{ padding: "14px 20px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>Hora</th>
                                    <th style={{ padding: "14px 20px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>Cliente</th>
                                    <th style={{ padding: "14px 20px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>Total</th>
                                    <th style={{ padding: "14px 20px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>Estatus</th>
                                    <th style={{ padding: "14px 20px", fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px", textAlign: "center" }}>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cargando ? (
                                    <tr><td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "#94a3b8" }}>Cargando ventas...</td></tr>
                                ) : ventasFiltradas.length > 0 ? (
                                    ventasFiltradas.map((venta, idx) => (
                                        <tr key={venta.id_venta} style={{ borderBottom: "1px solid #f1f5f9", backgroundColor: idx % 2 === 0 ? "#ffffff" : "#f8fafc" }}>
                                            <td style={{ padding: "14px 20px", fontWeight: 800, color: "#1e293b" }}>#{venta.id_venta}</td>
                                            <td style={{ padding: "14px 20px", color: "#64748b" }}>{formatearFechaHora(venta.fecha_venta)}</td>
                                            <td style={{ padding: "14px 20px", color: "#475569", fontWeight: 600 }}>{venta.nombre_cliente || "Público General"}</td>
                                            <td style={{ padding: "14px 20px", fontWeight: 900, color: "#0f2354" }}>${fmt(venta.total)}</td>
                                            <td style={{ padding: "14px 20px" }}>
                                                <span style={{
                                                    padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800, textTransform: "uppercase",
                                                    backgroundColor: venta.estatus === "cancelada" ? "#fef2f2" : "#ecfdf5",
                                                    color: venta.estatus === "cancelada" ? "#dc2626" : "#059669"
                                                }}>
                                                    {venta.estatus || "Completada"}
                                                </span>
                                            </td>
                                            <td style={{ padding: "14px 20px", textAlign: "center" }}>
                                                <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                                                    {venta.estatus !== "cancelada" && (
                                                        <>
                                                            <button
                                                                onClick={() => handleReimprimir(venta)}
                                                                title="Reimprimir Ticket"
                                                                style={{ width: 36, height: 36, borderRadius: 10, border: "none", backgroundColor: "#eff6ff", color: "#2563eb", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                                                            >
                                                                <FaPrint size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleCancelarVenta(venta)}
                                                                title="Cancelar Venta"
                                                                style={{ width: 36, height: 36, borderRadius: 10, border: "none", backgroundColor: "#fef2f2", color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                                                            >
                                                                <FaBan size={16} />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "#94a3b8" }}>No se encontraron ventas en esta fecha.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default HistorialVentas;