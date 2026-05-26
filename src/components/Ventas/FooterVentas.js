import React from "react";
import { FaUser, FaReceipt, FaCheck } from "react-icons/fa";
import { TENANT } from "../../config/tenant";
import { PrinterService } from "../../services/printerService";
import Swal from "sweetalert2";

export const FooterVentas = ({
    cliente,
    handleSeleccionarCliente,
    ultimoCarrito,
    ultimoTotal,
    ultimoIdVenta,
    total,
    carrito,
    finalizarCompra
}) => {
    return (
        <div style={{ position: 'sticky', bottom: 0, backgroundColor: '#ffffff', borderTop: '1px solid #e5e7eb', boxShadow: '0 -4px 16px rgba(0,0,0,0.12)', padding: '10px 12px', zIndex: 40 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <button onClick={handleSeleccionarCliente} style={{ flex: 1, height: 38, border: 'none', borderRadius: 10, backgroundColor: cliente ? TENANT.colores.exito : TENANT.colores.primario, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <FaUser size={11} /> {cliente ? cliente.nombre_completo.split(' ')[0] : 'Asignar Cliente'}
                </button>
                <button onClick={() => {
                    if (ultimoCarrito.length === 0) Swal.fire("Error", "No hay venta para reimprimir", "error");
                    else {
                        const esCelular = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
                        if (esCelular) PrinterService.imprimirCelular(ultimoCarrito, ultimoTotal, ultimoIdVenta, cliente);
                        else PrinterService.imprimirEscritorio(ultimoCarrito, ultimoTotal, ultimoIdVenta, cliente);
                    }
                }} style={{ flex: 1, height: 38, border: 'none', borderRadius: 10, backgroundColor: TENANT.colores.secundario, color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <FaReceipt size={11} /> Reimprimir
                </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flexShrink: 0 }}>
                    <p style={{ margin: 0, fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Total</p>
                    <p style={{ margin: 0, fontSize: 32, fontWeight: 900, color: '#111', lineHeight: 1 }}>${total.toFixed(2)}</p>
                </div>
                <button onClick={finalizarCompra} disabled={carrito.length === 0} style={{ flex: 1, height: 56, border: 'none', borderRadius: 16, backgroundColor: carrito.length === 0 ? '#d1d5db' : TENANT.colores.exito, color: '#fff', fontSize: 20, fontWeight: 900, cursor: carrito.length === 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                    <FaCheck size={18} /> Cobrar
                </button>
            </div>
        </div>
    );
};