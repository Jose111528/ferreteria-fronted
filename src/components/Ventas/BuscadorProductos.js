import React from "react";
import { FaBarcode, FaBox } from "react-icons/fa";
import Input from "../Input/Input";
import { TENANT } from "../../config/tenant";

export const BuscadorProductos = ({
    busqueda,
    handleBusquedaChange,
    manejarEnter,
    setEscanerActivo,
    productosFiltrados,
    handleSeleccionarProducto
}) => {
    return (
        <div style={{ position: 'sticky', top: 0, zIndex: 50, backgroundColor: '#fff', padding: '10px 12px', boxShadow: '0 2px 8px rgba(208, 208, 208, 0.15)' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <Input
                    type="text"
                    value={busqueda}
                    onChange={handleBusquedaChange}
                    onKeyPress={manejarEnter}
                    label="Buscar producto o código"
                    placeholder="🔍 Buscar producto o código..."
                    style={{
                        flex: 1, height: '48px', fontSize: '16px', padding: '0 14px',
                        borderRadius: '12px', border: `2px solid ${TENANT.colores.secundario}`, outline: 'none', color: '#000', backgroundColor: '#fff'
                    }}
                />
                <button
                    onClick={() => setEscanerActivo(true)}
                    style={{
                        flexShrink: 0, width: '48px', height: '48px', borderRadius: '12px',
                        backgroundColor: TENANT.colores.primario, border: 'none', display: 'flex',
                        alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                    }}
                >
                    <FaBarcode size={22} color="white" />
                </button>
            </div>

            {productosFiltrados.length > 0 && (
                <div style={{ position: 'absolute', left: 0, right: 0, top: '100%', backgroundColor: '#fff', borderTop: '1px solid #eee', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', borderRadius: '0 0 16px 16px', zIndex: 100, maxHeight: '55vh', overflowY: 'auto' }}>
                    {productosFiltrados.map(producto => (
                        <div key={producto.id_producto} onClick={() => handleSeleccionarProducto(producto)} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}>
                            <div style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: TENANT.colores.primario, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <FaBox size={14} color="white" />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: '#000', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{producto.nombre_producto}</p>
                                <p style={{ margin: 0, fontSize: 12, color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{producto.descripcion}</p>
                            </div>
                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                <p style={{ margin: 0, fontWeight: 900, fontSize: 15, color: '#0c0c0c' }}>${producto.precio_venta}</p>
                                <p style={{ margin: 0, fontSize: 11, fontWeight: 600, color: producto.stock > 0 ? TENANT.colores.exito : TENANT.colores.peligro }}>{producto.stock > 0 ? `${producto.stock} disp.` : 'Sin stock'}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};