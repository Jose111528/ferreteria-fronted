// src/hooks/useCarrito.js
import { useState, useEffect } from "react";
import Swal from "sweetalert2";

export const useCarrito = () => {
    const [carrito, setCarrito] = useState(() => {
        const carritoGuardado = localStorage.getItem("carritoGuardado");
        return carritoGuardado ? JSON.parse(carritoGuardado) : [];
    });

    const [total, setTotal] = useState(() => {
        const totalGuardado = localStorage.getItem("totalGuardado");
        return totalGuardado ? parseFloat(totalGuardado) : 0;
    });

    // Autoguardado silencioso
    useEffect(() => {
        localStorage.setItem("carritoGuardado", JSON.stringify(carrito));
        localStorage.setItem("totalGuardado", total.toString());
    }, [carrito, total]);

    const agregarItem = (producto, presentacion, cantidadAAgregar, factor, precioVenta) => {
        const cantidadEnPiezas = cantidadAAgregar * factor;

        setCarrito(prevCarrito => {
            const index = prevCarrito.findIndex(p => p.id_producto === producto.id_producto && p.presentacion === presentacion);
            let nuevoCarrito = [...prevCarrito];

            if (index !== -1) {
                nuevoCarrito[index].cantidad += cantidadAAgregar;
                nuevoCarrito[index].cantidad_en_piezas += cantidadEnPiezas;
                nuevoCarrito[index].subtotal = nuevoCarrito[index].cantidad * precioVenta;
            } else {
                nuevoCarrito.push({
                    id_producto: producto.id_producto,
                    nombre_producto: producto.nombre_producto,
                    cantidad: cantidadAAgregar,
                    presentacion,
                    factor,
                    cantidad_en_piezas: cantidadEnPiezas,
                    precio_venta: precioVenta,
                    subtotal: precioVenta * cantidadAAgregar
                });
            }
            return nuevoCarrito;
        });

        setTotal(prev => prev + (precioVenta * cantidadAAgregar));
    };

    const eliminarItemTotalmente = (id_producto, presentacion) => {
        const productoAEliminar = carrito.find(p => p.id_producto === id_producto && p.presentacion === presentacion);
        if (!productoAEliminar) return;

        setCarrito(prev => prev.filter(p => !(p.id_producto === id_producto && p.presentacion === presentacion)));
        setTotal(prev => prev - productoAEliminar.subtotal);
        return productoAEliminar.cantidad_en_piezas; // Devolvemos esto por si Ventas necesita regresarlo al stock visual
    };

    const vaciarCarrito = () => {
        setCarrito([]);
        setTotal(0);
        localStorage.removeItem("carritoGuardado");
        localStorage.removeItem("totalGuardado");
    };

    return { carrito, setCarrito, total, setTotal, agregarItem, eliminarItemTotalmente, vaciarCarrito };
};