import React from "react";
import { FaBox, FaTrash, FaShoppingCart } from "react-icons/fa";
import { MdShoppingBasket } from "react-icons/md";
import { TENANT } from "../../config/tenant"; // Ajusta la ruta de config si es necesario

export const CarritoLista = ({ carrito, eliminarDelCarrito, sumarCantidad }) => {
    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, padding: '0 4px' }}>
                <FaShoppingCart size={15} color={TENANT.colores.secundario} />
                <span style={{ color: TENANT.colores.secundario, fontWeight: 700, fontSize: 18 }}>
                    Carrito {carrito.length > 0 && <span style={{ marginLeft: 8, backgroundColor: TENANT.colores.secundario, color: '#fff', fontSize: 14, fontWeight: 900, padding: '2px 8px', borderRadius: 20 }}>{carrito.length}</span>}
                </span>
            </div>

            {carrito.length === 0 && (
                <div style={{ backgroundColor: '#f9fafb', border: '1px dashed #d1d5db', borderRadius: 16, padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <MdShoppingBasket size={52} color={TENANT.colores.primario} />
                    <p style={{ margin: 0, color: '#6b7280', fontSize: 14, textAlign: 'center' }}>Busca un producto arriba<br />para comenzar la venta</p>
                </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {carrito.map((producto) => (
                    <div key={`${producto.id_producto}-${producto.presentacion}`} style={{ backgroundColor: '#f3f4f6', borderRadius: 16, padding: '12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: TENANT.colores.primario, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><FaBox size={15} color="white" /></div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ margin: '0 0 2px', fontWeight: 700, fontSize: 13, color: '#111', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{producto.nombre_producto}</p>
                            <p style={{ margin: 0, fontSize: 11, color: '#6b7280' }}>{producto.presentacion} · ${producto.precio_venta} c/u</p>
                            <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 900, color: TENANT.colores.secundario }}>${(producto.precio_venta * producto.cantidad).toFixed(2)}</p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #d1d5db', borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                            <button onClick={() => eliminarDelCarrito(producto.id_producto, producto.presentacion)} style={{ width: 36, height: 36, border: 'none', backgroundColor: '#fff', fontSize: 20, fontWeight: 700, color: '#374151', cursor: 'pointer' }}>−</button>
                            <span style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 900, color: '#111', backgroundColor: '#e5e7eb' }}>{producto.cantidad}</span>
                            <button onClick={() => sumarCantidad(producto)} style={{ width: 36, height: 36, border: 'none', backgroundColor: '#fff', fontSize: 20, fontWeight: 700, color: '#374151', cursor: 'pointer' }}>+</button>
                        </div>
                        <button onClick={() => eliminarDelCarrito(producto.id_producto, producto.presentacion)} style={{ width: 36, height: 36, borderRadius: 10, border: 'none', backgroundColor: '#fee2e2', color: TENANT.colores.peligro, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginLeft: 4 }}><FaTrash size={13} /></button>
                    </div>
                ))}
            </div>
        </div>
    );
};