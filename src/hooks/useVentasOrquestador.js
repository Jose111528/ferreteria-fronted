// src/hooks/useVentasOrquestador.js
import { useState, useEffect, useRef } from "react";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import { ProductoService, api } from "../services/api";
import { useCarrito } from "./useCarrito";
import { VentasAlerts } from "../services/ventasAlerts";
import { PrinterService } from "../services/printerService";
import { TENANT } from "../config/tenant";

export const useVentasOrquestador = () => {
    const {
        carrito, setCarrito, total, setTotal, agregarItem,
        eliminarItemTotalmente, vaciarCarrito
    } = useCarrito();

    // Estados de UI
    const [productos, setProductos] = useState([]);
    const [productosFiltrados, setProductosFiltrados] = useState([]);
    const [busqueda, setBusqueda] = useState("");
    const [productoSeleccionado, setProductoSeleccionado] = useState(null);
    const [cantidad, setCantidad] = useState(1);
    const [error, setError] = useState("");
    const [presentacionSeleccionada, setPresentacionSeleccionada] = useState("pieza");
    const [conversiones, setConversiones] = useState([]);

    // Estados de Memoria (Post-Venta)
    const [ultimoCarrito, setUltimoCarrito] = useState([]);
    const [ultimoTotal, setUltimoTotal] = useState(0);
    const [ultimoIdVenta, setUltimoIdVenta] = useState(null);
    const [cliente, setCliente] = useState(null);
    const [escanerActivo, setEscanerActivo] = useState(false);
    const [codigoEscaneado, setCodigoEscaneado] = useState(null);

    const requestId = useRef(0);

    useEffect(() => { fetchProductos(); }, []);

    const fetchProductos = async () => {
        try {
            const response = await ProductoService.obtenerTodos();
            const vistos = new Set();
            const unicos = response.data.filter(item => {
                const duplicado = vistos.has(item.id_producto);
                vistos.add(item.id_producto);
                return !duplicado;
            });
            setProductos(unicos);
        } catch (err) { setError("Error al obtener productos"); }
    };

    const handleSeleccionarCliente = async () => {
        const elegido = await VentasAlerts.buscarYSeleccionarCliente();
        if (elegido) setCliente(elegido);
    };

    const handleBusquedaChange = async (e) => {
        const valor = e.target.value;
        setBusqueda(valor);
        if (!valor.trim()) { setProductosFiltrados([]); return; }

        requestId.current++;
        const myId = requestId.current;
        try {
            const res = await ProductoService.buscar(valor);
            if (myId === requestId.current) setProductosFiltrados(res.data || []);
        } catch { if (myId === requestId.current) setProductosFiltrados([]); }
    };

    const seleccionarProducto = async (producto) => {
        if (producto.stock <= 0) {
            Swal.fire({ icon: 'warning', title: 'Sin stock', text: 'Producto agotado.' });
            return;
        }
        setProductoSeleccionado(producto);
        setCantidad(1);
        setBusqueda("");
        setProductosFiltrados([]);

        // 🔥 FIX 1: Limpiar la memoria de la presentación y errores pasados
        setPresentacionSeleccionada("pieza");
        setError("");

        try {
            const res = await ProductoService.obtenerConversiones(producto.id_producto);
            setConversiones(res.data);
        } catch { setConversiones([]); }
    };
    const agregarAlCarritoLogica = async (prodEscaneado = null, vieneDeEscaner = false) => {
        const p = vieneDeEscaner ? prodEscaneado : productoSeleccionado;
        if (!p) return;

        const cant = vieneDeEscaner ? 1 : parseInt(cantidad);
        const pres = vieneDeEscaner ? "pieza" : presentacionSeleccionada;

        let conv = pres === "pieza"
            ? { nombre_presentacion: "pieza", factor: 1, precio_venta: p.precio_venta }
            : (vieneDeEscaner ? (await ProductoService.obtenerConversiones(p.id_producto)).data : conversiones).find(c => c.nombre_presentacion === pres);

        if (!conv || (cant * conv.factor) > p.stock) {
            setError("Stock insuficiente o presentación inválida");
            return;
        }

        agregarItem(p, pres, cant, conv.factor, parseFloat(conv.precio_venta));
        setProductos(prev => prev.map(item => item.id_producto === p.id_producto ? { ...item, stock: item.stock - (cant * conv.factor) } : item));

        setProductoSeleccionado(null);
        setError("");
        // 🔥 FIX 2: Reiniciamos la presentación al agregar exitosamente
        setPresentacionSeleccionada("pieza");
    };

    const finalizarCompra = async () => {
        if (carrito.length === 0) return;
        const { userId } = jwtDecode(localStorage.getItem('token'));

        const resultPago = await VentasAlerts.solicitarMontoPago(total);
        if (resultPago.isConfirmed) {
            const monto = resultPago.value;
            const cambio = monto - total;

            const ventaData = {
                id_usuario: userId, id_cliente: cliente?.id_cliente || null,
                productos: carrito.map(p => ({ id_producto: p.id_producto, cantidad: p.cantidad_en_piezas, unidad: p.presentacion, precio_venta: p.precio_venta / p.factor, subtotal: p.subtotal })),
                monto_pagado: monto, cambio
            };

            // 🔥 EL TRUCO: Congelamos los datos exactos de esta venta en la memoria temporal
            const carritoCongelado = [...carrito];
            const totalCongelado = total;

            try {
                const res = await api.post(`/ventas`, ventaData);
                const folio = res.data.id_venta || res.data.id || "S/F";

                // Guardamos para el botón de reimprimir futuro
                setUltimoCarrito(carritoCongelado);
                setUltimoTotal(totalCongelado);
                setUltimoIdVenta(folio);

                // Vaciamos la pantalla
                vaciarCarrito(); setCliente(null); fetchProductos();

                // Mostramos el letrero de "Imprimir o WhatsApp"
                const swalRes = await VentasAlerts.mostrarOpcionesPostVenta(folio, cambio, TENANT.colores);
                const esCel = /Android|iPhone|iPad/i.test(navigator.userAgent);

                // 🔥 MANDAMOS IMPRIMIR LAS VARIABLES CONGELADAS, NO EL ESTADO
                if (swalRes.isConfirmed) {
                    esCel ? PrinterService.imprimirCelular(carritoCongelado, totalCongelado, folio, cliente)
                        : PrinterService.imprimirEscritorio(carritoCongelado, totalCongelado, folio, cliente);
                } else if (swalRes.isDenied) {
                    const wa = await VentasAlerts.pedirNumeroWhatsApp();
                    if (wa) PrinterService.enviarWhatsApp(carritoCongelado, totalCongelado, folio, monto, cambio, wa);
                }
            } catch { Swal.fire("Error", "No se pudo procesar la venta", "error"); }
        }
    };

    // 🔥 EL CEREBRO DEL ESCÁNER QUE FALTABA
    useEffect(() => {
        const procesarCodigoEscaneado = async () => {
            if (!codigoEscaneado) return;
            const codigoLimpio = String(codigoEscaneado).trim();

            try {
                const response = await ProductoService.buscar(codigoLimpio);
                const resultados = response.data || [];

                // Buscamos coincidencia exacta
                const productoEncontrado = resultados.find((p) =>
                    String(p.codigo_barras).trim() === codigoLimpio ||
                    String(p.codigo_producto).trim() === codigoLimpio
                );
                const productoFinal = productoEncontrado || (resultados.length === 1 ? resultados[0] : null);

                if (productoFinal) {
                    // Lo mandamos directo al carrito con la bandera "vieneDeEscaner = true"
                    await agregarAlCarritoLogica(productoFinal, true);
                } else {
                    Swal.fire({ toast: true, position: 'top-end', icon: 'warning', title: `Código no encontrado: ${codigoLimpio}`, showConfirmButton: false, timer: 3000 });
                }
            } catch (error) {
                console.error("Error al buscar escaneo:", error);
                Swal.fire("Error", "Fallo al buscar el producto escaneado.", "error");
            } finally {
                setCodigoEscaneado(null);
                setBusqueda("");
                setProductosFiltrados([]);
            }
        };

        procesarCodigoEscaneado();
    }, [codigoEscaneado]);

    return {
        carrito, total, busqueda, productosFiltrados, productoSeleccionado, cantidad, error, presentacionSeleccionada, conversiones,
        ultimoCarrito, ultimoTotal, ultimoIdVenta, cliente, escanerActivo, setEscanerActivo, setCodigoEscaneado,
        setCantidad, setPresentacionSeleccionada, handleSeleccionarCliente, handleBusquedaChange, seleccionarProducto,
        agregarAlCarritoLogica, eliminarDelCarritoLogica: eliminarItemTotalmente, finalizarCompra,
        sumarCantidadItem: (p) => { setCarrito(prev => prev.map(i => i.id_producto === p.id_producto && i.presentacion === p.presentacion ? { ...i, cantidad: i.cantidad + 1, subtotal: i.subtotal + i.precio_venta } : i)); setTotal(t => t + p.precio_venta); }
    };
};