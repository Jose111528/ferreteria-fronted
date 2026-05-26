// src/services/printerService.js
import qz from "qz-tray";
import Swal from "sweetalert2";
import { TENANT } from "../config/tenant";

const LINE_WIDTH = TENANT.impresion.anchoTicket;
const center = (text) => " ".repeat(Math.max(0, Math.floor((LINE_WIDTH - text.length) / 2))) + text;
const right = (text) => " ".repeat(Math.max(0, LINE_WIDTH - text.length)) + text;
const separator = () => "-".repeat(LINE_WIDTH);
const formatMoney = (n) => `$${n.toFixed(2)}`;

export const PrinterService = {
    imprimirEscritorio: async (carrito, total, idVenta, cliente) => {
        const nombreCliente = cliente?.nombre_completo || "PUBLICO GENERAL";
        let texto = "\x1B\x40\x1B\x61\x01";
        texto += center(TENANT.nombreEmpresa.toUpperCase()) + "\n";
        texto += center(TENANT.subtitulo) + "\n";
        texto += separator() + "\n\x1B\x61\x00";
        texto += `Fecha: ${new Date().toLocaleString("es-MX")}\nFolio: ${idVenta}\n` + separator() + "\n";
        texto += `CLIENTE:\n${nombreCliente.toUpperCase().slice(0, LINE_WIDTH)}\n` + separator() + "\n";
        texto += "CANT  PRODUCTO           IMP\n" + separator() + "\n";

        carrito.forEach(p => {
            const nombre = p.nombre_producto.toUpperCase();
            const importe = formatMoney(p.cantidad * p.precio_venta);
            texto += `${p.cantidad.toString().padEnd(5)}${nombre.slice(0, 20)}\n` + right(importe) + "\n";
        });

        texto += separator() + "\n\x1B\x45\x01";
        texto += right(`TOTAL: ${formatMoney(total)}`) + "\n\x1B\x45\x00\n";
        texto += center(TENANT.impresion.mensajeAgradecimiento) + "\n";
        texto += center(`Dudas: ${TENANT.telefonoContacto}`) + "\n\n\n\n\x1D\x56\x00";

        try {
            if (!qz.websocket.isActive()) await qz.websocket.connect();
            const config = qz.configs.create("POS-58", { encoding: "CP437" });
            await qz.print(config, [{ type: "raw", format: "plain", data: texto }]);
        } catch (err) {
            console.error("Error QZ:", err);
            Swal.fire("Error", "No se pudo imprimir el ticket", "error");
        }
    },

    imprimirCelular: (carrito, total, idVenta, cliente) => {
        const nombreCliente = cliente ? cliente.nombre_completo : "Público General";
        let textoTicket = "";
        textoTicket += center(TENANT.nombreEmpresa.toUpperCase()) + "\n";
        textoTicket += center(TENANT.subtitulo) + "\n";
        textoTicket += separator() + "\n";
        textoTicket += `Fecha: ${new Date().toLocaleString('es-MX')}\nFOLIO: ${idVenta || 'S/N'}\nCLIENTE: ${nombreCliente}\n`;
        textoTicket += separator() + "\nCANT PRODUCTO            TOTAL\n";

        carrito.forEach(p => {
            let cant = p.cantidad.toString().padEnd(4, " ");
            let nombre = p.nombre_producto.substring(0, 15).padEnd(16, " ");
            let subtotalAlineado = ("$" + (p.cantidad * p.precio_venta).toFixed(2)).padStart(10, " ");
            textoTicket += `${cant} ${nombre} ${subtotalAlineado}\n`;
        });

        textoTicket += separator() + "\n";
        textoTicket += `TOTAL: $${total.toFixed(2)}\n`.padStart(33, " ");
        textoTicket += `\n${center(TENANT.impresion.mensajeAgradecimiento)}\n`;
        textoTicket += `${center("Dudas: " + TENANT.telefonoContacto)}\n\n`;

        window.location.href = `intent:${encodeURI(textoTicket)}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;`;
    },

    enviarWhatsApp: (carrito, total, idVenta, montoPagado, cambio, numeroWA) => {
        let mensajeTexto = `*${TENANT.nombreEmpresa.toUpperCase()}* 🛠️\n`;
        mensajeTexto += `_${TENANT.impresion.mensajeAgradecimiento}_\n\n`;
        mensajeTexto += `*Folio:* #${idVenta}\n`;
        mensajeTexto += `*Fecha:* ${new Date().toLocaleDateString()}\n`;
        mensajeTexto += `----------------------------\n`;

        carrito.forEach(p => {
            const presentacion = p.presentacion === "pieza" ? "Pz" : p.presentacion;
            mensajeTexto += `${p.cantidad} ${presentacion} | ${p.nombre_producto} | $${p.subtotal.toFixed(2)}\n`;
        });

        mensajeTexto += `----------------------------\n`;
        mensajeTexto += `*Total:* $${total.toFixed(2)}\n`;
        mensajeTexto += `*Pagó con:* $${montoPagado.toFixed(2)}\n`;
        mensajeTexto += `*Su Cambio:* $${cambio.toFixed(2)}\n\n`;

        window.open(`https://wa.me/52${numeroWA}?text=${encodeURIComponent(mensajeTexto)}`, '_blank');
    }
};