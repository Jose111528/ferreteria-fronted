import React from "react";
import { FaBox, FaBarcode, FaWarehouse, FaPlus } from "react-icons/fa";
import { TENANT } from "../../config/tenant";

export const ProductoSeleccionadoCard = ({
    producto,
    conversiones,
    presentacionSeleccionada,
    setPresentacionSeleccionada,
    cantidad,
    setCantidad,
    onAgregar,
    error
}) => {
    if (!producto) return null;

    return (
        <div style={{ backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', marginBottom: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
            <div style={{ backgroundColor: TENANT.colores.secundario, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FaBox size={14} color="white" />
                    <span style={{ color: '#fff', fontWeight: 700, fontSize: 14, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{producto.nombre_producto}</span>
                </div>
                <span style={{ color: '#ffffff', fontWeight: 900, fontSize: 18 }}>${producto.precio_venta}</span>
            </div>

            <div style={{ padding: '10px 16px', display: 'flex', flexWrap: 'wrap', gap: 8, borderBottom: '1px solid #f0f0f0' }}>
                <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20, display: 'flex', alignItems: 'center', gap: 4 }}><FaBarcode size={9} /> {producto.codigo_producto}</span>
                <span style={{ backgroundColor: '#f0fdf4', color: '#16a34a', fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20, display: 'flex', alignItems: 'center', gap: 4 }}><FaWarehouse size={9} /> Stock: {producto.stock}</span>
                {producto.descripcion && <span style={{ color: '#888', fontSize: 11, padding: '3px 0' }}>{producto.descripcion}</span>}
            </div>

            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: 1, display: 'block', marginBottom: 4 }}>Presentación</label>
                    <select value={presentacionSeleccionada} onChange={(e) => setPresentacionSeleccionada(e.target.value)} style={{ width: '100%', height: 44, padding: '0 12px', borderRadius: 10, border: '2px solid #f0f0f0', backgroundColor: '#fff', color: TENANT.colores.secundario, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                        <option value="pieza">Pieza — ${producto.precio_venta}</option>
                        {conversiones.map((conv) => (
                            <option key={conv.id_conversion} value={conv.nombre_presentacion}>{conv.nombre_presentacion} — ${conv.precio_venta}</option>
                        ))}
                    </select>
                </div>

                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', border: `2px solid ${TENANT.colores.secundario}`, borderRadius: 12, overflow: 'hidden', flexShrink: 0 }}>
                        <button onClick={() => setCantidad(prev => Math.max(1, parseInt(prev || 1) - 1))} style={{ width: 44, height: 44, border: 'none', backgroundColor: '#f0f4ff', fontSize: 22, fontWeight: 900, color: TENANT.colores.primario, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
                        <input type="number" value={cantidad} onChange={(e) => setCantidad(e.target.value)} min="1" max={producto.stock} style={{ width: 52, height: 44, border: 'none', textAlign: 'center', fontSize: 18, fontWeight: 900, color: '#111', backgroundColor: '#fff', outline: 'none' }} />
                        <button onClick={() => setCantidad(prev => Math.min(producto.stock, parseInt(prev || 1) + 1))} style={{ width: 44, height: 44, border: 'none', backgroundColor: '#f0f4ff', fontSize: 22, fontWeight: 900, color: TENANT.colores.secundario, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                    </div>
                    <button onClick={() => onAgregar()} style={{ flex: 1, height: 44, backgroundColor: TENANT.colores.primario, color: '#fff', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><FaPlus size={13} /> Agregar al carrito</button>
                </div>
                {error && <p style={{ margin: 0, color: TENANT.colores.peligro, fontSize: 13, fontWeight: 600, textAlign: 'center' }}>{error}</p>}
            </div>
        </div>
    );
};