import React from "react";
import { TENANT } from "../../config/tenant";
import { useVentasOrquestador } from "../../hooks/useVentasOrquestador";

// Componentes UI extraídos
import { BuscadorProductos } from "./BuscadorProductos";
import { EscanerModal } from "./EscanerModal";
import { ProductoSeleccionadoCard } from "./ProductoSeleccionadoCard";
import { CarritoLista } from "./CarritoLista";
import { FooterVentas } from "./FooterVentas";

const Ventas = () => {
  const logic = useVentasOrquestador();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: TENANT.colores.fondo, fontFamily: 'Segoe UI, sans-serif' }}>

      <BuscadorProductos
        busqueda={logic.busqueda}
        handleBusquedaChange={logic.handleBusquedaChange}
        manejarEnter={(e) => e.key === "Enter" && logic.productosFiltrados.length === 1 && logic.seleccionarProducto(logic.productosFiltrados[0])}
        setEscanerActivo={logic.setEscanerActivo}
        productosFiltrados={logic.productosFiltrados}
        handleSeleccionarProducto={logic.seleccionarProducto}
      />

      {logic.escanerActivo && (
        <EscanerModal
          setEscanerActivo={logic.setEscanerActivo}
          setCodigoEscaneado={logic.setCodigoEscaneado}
        />
      )}

      <div style={{ padding: '12px 12px 160px 12px', backgroundColor: '#ffffff' }}>
        <ProductoSeleccionadoCard
          producto={logic.productoSeleccionado}
          conversiones={logic.conversiones}
          presentacionSeleccionada={logic.presentacionSeleccionada}
          setPresentacionSeleccionada={logic.setPresentacionSeleccionada}
          cantidad={logic.cantidad}
          setCantidad={logic.setCantidad}
          onAgregar={logic.agregarAlCarritoLogica}
          error={logic.error}
        />

        <CarritoLista
          carrito={logic.carrito}
          eliminarDelCarrito={logic.eliminarDelCarritoLogica}
          sumarCantidad={logic.sumarCantidadItem}
        />
      </div>

      <FooterVentas
        cliente={logic.cliente}
        handleSeleccionarCliente={logic.handleSeleccionarCliente}
        ultimoCarrito={logic.ultimoCarrito}
        ultimoTotal={logic.ultimoTotal}
        ultimoIdVenta={logic.ultimoIdVenta}
        total={logic.total}
        carrito={logic.carrito}
        finalizarCompra={logic.finalizarCompra}
      />
    </div>
  );
};

export default Ventas;