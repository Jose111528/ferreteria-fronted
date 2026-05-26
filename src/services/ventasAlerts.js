// src/services/ventasAlerts.js
import Swal from "sweetalert2";
import { api, ClienteService } from "./api";

export const VentasAlerts = {
    // 1. Modal Gigante de Cobro
    solicitarMontoPago: async (total) => {
        return await Swal.fire({
            title: "Cobrar Venta",
            html: `
        <h2 style="color: #10b981; font-weight: bold; margin-bottom: 20px; font-size: 2rem;">
          Total: $${total.toFixed(2)}
        </h2>
        <p style="color: #64748b; margin-bottom: 10px; font-size: 0.9rem;">Selecciona el billete o ingresa el monto:</p>
        
        <div style="display: flex; gap: 8px; justify-content: center; margin-bottom: 20px; flex-wrap: wrap;">
          <button type="button" class="swal2-confirm swal2-styled" style="background-color: #3b82f6; margin: 0; padding: 10px 15px;" onclick="document.getElementById('swal-input-monto').value = ${total.toFixed(2)}">Exacto</button>
          <button type="button" class="swal2-confirm swal2-styled" style="background-color: #64748b; margin: 0; padding: 10px 15px;" onclick="document.getElementById('swal-input-monto').value = 50">$50</button>
          <button type="button" class="swal2-confirm swal2-styled" style="background-color: #64748b; margin: 0; padding: 10px 15px;" onclick="document.getElementById('swal-input-monto').value = 100">$100</button>
          <button type="button" class="swal2-confirm swal2-styled" style="background-color: #64748b; margin: 0; padding: 10px 15px;" onclick="document.getElementById('swal-input-monto').value = 200">$200</button>
          <button type="button" class="swal2-confirm swal2-styled" style="background-color: #64748b; margin: 0; padding: 10px 15px;" onclick="document.getElementById('swal-input-monto').value = 500">$500</button>
        </div>
        
        <input id="swal-input-monto" class="swal2-input" type="number" step="0.01" placeholder="Otro monto..." style="text-align: center; font-size: 1.5rem; max-width: 200px; margin: 0 auto;">
      `,
            showCancelButton: true,
            confirmButtonText: '<i class="fa fa-check"></i> Procesar Pago',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#10b981',
            preConfirm: () => {
                const monto = document.getElementById('swal-input-monto').value;
                if (!monto || parseFloat(monto) < total) {
                    Swal.showValidationMessage(`El pago debe ser de al menos $${total.toFixed(2)}`);
                    return false;
                }
                return parseFloat(monto);
            }
        });
    },

    // 2. Lógica Completa de Buscar/Crear Cliente
    buscarYSeleccionarCliente: async () => {
        const { value: busqueda } = await Swal.fire({
            title: 'Buscar Cliente',
            input: 'text',
            inputLabel: 'Nombre o Teléfono',
            inputPlaceholder: 'Escribe para buscar...',
            showCancelButton: true,
            confirmButtonText: 'Buscar',
            cancelButtonText: 'Cancelar'
        });

        if (!busqueda) return null;

        try {
            const response = await ClienteService.buscar(busqueda);
            const resultados = response.data;

            if (resultados.length > 0) {
                const opciones = {};
                resultados.forEach(c => { opciones[c.id_cliente] = `${c.nombre_completo} (${c.telefono || 'Sin tel'})`; });

                const { value: idSeleccionado } = await Swal.fire({
                    title: 'Selecciona el cliente',
                    input: 'radio',
                    inputOptions: opciones,
                    inputValidator: (value) => { if (!value) return 'Debes seleccionar uno'; }
                });

                if (idSeleccionado) {
                    const clienteElegido = resultados.find(c => c.id_cliente.toString() === idSeleccionado);
                    Swal.fire("Cliente Asignado", `Venta a nombre de: ${clienteElegido.nombre_completo}`, "success");
                    return clienteElegido;
                }
            } else {
                const { isConfirmed } = await Swal.fire({
                    title: 'No encontrado',
                    text: `No existe cliente con "${busqueda}". ¿Deseas registrarlo ahora?`,
                    icon: 'question',
                    showCancelButton: true,
                    confirmButtonText: 'Sí, registrar',
                    cancelButtonText: 'No'
                });

                if (isConfirmed) return await VentasAlerts.crearClienteRapido(busqueda);
            }
        } catch (error) {
            Swal.fire("Error", "Error de conexión", "error");
        }
        return null;
    },

    // 3. Crear Cliente Express
    crearClienteRapido: async (nombreSugerido) => {
        const { value: formValues } = await Swal.fire({
            title: 'Nuevo Cliente Rápido',
            html:
                `<input id="swal-nombre" class="swal2-input" placeholder="Nombre" value="${nombreSugerido}">` +
                '<input id="swal-tel" class="swal2-input" placeholder="Teléfono">' +
                '<input id="swal-email" class="swal2-input" placeholder="Email (Opcional)">',
            focusConfirm: false,
            preConfirm: () => [
                document.getElementById('swal-nombre').value,
                document.getElementById('swal-tel').value,
                document.getElementById('swal-email').value
            ]
        });

        if (formValues) {
            const [nombre, telefono, email] = formValues;
            try {
                const res = await api.post(`/clientes/registro`, {
                    nombre_completo: nombre, telefono, email: email || `cliente${Date.now()}@sinemail.com`, password: '123'
                });
                Swal.fire("Registrado", "Cliente creado y asignado a la venta", "success");
                return { id_cliente: res.data.id, nombre_completo: nombre, telefono };
            } catch (error) {
                Swal.fire("Error", "No se pudo registrar", "error");
            }
        }
        return null;
    },

    // 4. Qué hacer después de cobrar
    mostrarOpcionesPostVenta: async (folioReal, cambio, coloresTenant) => {
        return await Swal.fire({
            title: '¡Compra realizada con éxito!',
            html: `<b>Folio:</b> ${folioReal} <br/> <b>Cambio:</b> $${cambio.toFixed(2)}`,
            icon: 'success',
            showDenyButton: true,
            showCancelButton: true,
            confirmButtonText: '<i class="fa fa-print"></i> Imprimir',
            confirmButtonColor: coloresTenant.secundario,
            denyButtonText: '<i class="fa fa-whatsapp"></i> WhatsApp',
            denyButtonColor: '#25D366',
            cancelButtonText: 'Cerrar',
            cancelButtonColor: coloresTenant.peligro
        });
    },

    pedirNumeroWhatsApp: async () => {
        const { value: numeroWA } = await Swal.fire({
            title: 'Enviar Ticket Digital', input: 'tel', inputLabel: 'Número de WhatsApp (10 dígitos)', showCancelButton: true, confirmButtonText: 'Enviar'
        });
        return numeroWA;
    }
};