// src/components/Productos/TablaProductos.jsx
import React from "react";
import Button from "../Button/Button";
import {
    FaHashtag,
    FaTag,
    FaAlignLeft,
    FaDollarSign,
    FaHandHoldingUsd,
    FaBarcode,
    FaQrcode,
    FaIndustry,
    FaTruck,
    FaBoxes,
    FaCogs,
} from "react-icons/fa";
import styles from "./Productos.module.css";

const TablaProductos = ({ productos, onEdit, onDelete }) => {
    return (
        <div className={styles["tabla-container"]}>
            <table className="tabla-productos">
                <thead>
                    <tr>
                        <th><FaHashtag /> ID</th>
                        <th><FaTag /> Nombre</th>
                        <th><FaAlignLeft /> Descripción</th>
                        <th><FaDollarSign /> Compra</th>
                        <th><FaHandHoldingUsd /> Venta</th>
                        <th><FaBarcode /> Cód. Barras</th>
                        <th><FaQrcode /> Cód. Producto</th>
                        <th><FaIndustry /> Categoría</th>
                        <th><FaTruck /> Distribuidor</th>
                        <th><FaBoxes /> Stock</th>
                        <th><FaBoxes /> Mínimo</th>
                        <th><FaCogs /> Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {productos.map((producto) => (
                        <tr key={producto.id_producto}>
                            <td>{producto.id_producto}</td>
                            <td>{producto.nombre_producto}</td>
                            <td>{producto.descripcion}</td>
                            <td>{producto.precio_compra}</td>
                            <td>{producto.precio_venta}</td>
                            <td>{producto.codigo_barras}</td>
                            <td>{producto.codigo_producto}</td>
                            <td>{producto.nombre_categoria}</td>
                            <td>{producto.nombre_distribuidor}</td>
                            <td>{producto.stock}</td>
                            <td>{producto.stock_minimo}</td>
                            <td>
                                <Button onClick={() => onEdit(producto)}>Editar</Button>
                                <Button onClick={() => onDelete(producto.id_producto)}>Eliminar</Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default TablaProductos;
