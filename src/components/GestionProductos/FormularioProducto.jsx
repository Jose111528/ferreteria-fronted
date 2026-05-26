// src/components/Productos/FormularioProducto.jsx
import React from "react";
import Input from "../Input/Input";
import Select from "react-select";
import styles from "./Productos.module.css";

const FormularioProducto = ({
    nuevoProducto,
    distribuidores,
    categoriaRelaciones,
    handleChange,
    setNuevoProducto,
    categoriaRelacionSeleccionada,
    setCategoriaRelacionSeleccionada,
}) => {
    return (
        <form className={styles["form-grid1"]}>
            <Input
                type="text"
                name="codigo_barras"
                value={nuevoProducto.codigo_barras}
                onChange={handleChange}
                label="Código de Barras"
            />
            <Input
                type="text"
                name="nombre_producto"
                value={nuevoProducto.nombre_producto}
                onChange={handleChange}
                label="Nombre del Producto"
            />
            <Input
                type="text"
                name="descripcion"
                value={nuevoProducto.descripcion}
                onChange={handleChange}
                label="Descripción"
            />
            <Input
                type="text"
                name="codigo_producto"
                value={nuevoProducto.codigo_producto}
                onChange={handleChange}
                label="Código de Producto"
            />
            <Input
                type="number"
                name="precio_compra"
                value={nuevoProducto.precio_compra}
                onChange={handleChange}
                label="Precio de Compra"
            />
            <Input
                type="number"
                name="precio_venta"
                value={nuevoProducto.precio_venta}
                onChange={handleChange}
                label="Precio de Venta"
            />
            <Input
                type="number"
                name="stock"
                value={nuevoProducto.stock}
                onChange={handleChange}
                label="Stock"
            />
            <Input
                type="number"
                name="stock_minimo"
                value={nuevoProducto.stock_minimo}
                onChange={handleChange}
                label="Stock Mínimo"
            />
            <Input
                type="text"
                name="imagen"
                value={nuevoProducto.imagen}
                onChange={handleChange}
                label="Nombre Imagen"
            />


            <Select
                name="id_distribuidor"
                options={distribuidores.map((d) => ({
                    value: d.id_distribuidor,
                    label: d.nombre_distribuidor,
                }))}
                value={
                    nuevoProducto.id_distribuidor
                        ? {
                            value: nuevoProducto.id_distribuidor,
                            label:
                                distribuidores.find(
                                    (d) => d.id_distribuidor === nuevoProducto.id_distribuidor
                                )?.nombre_distribuidor || "",
                        }
                        : null
                }
                onChange={(selected) =>
                    setNuevoProducto((prev) => ({
                        ...prev,
                        id_distribuidor: selected ? selected.value : null,
                    }))
                }
                placeholder="Selecciona un distribuidor"
                isClearable
                menuPortalTarget={document.body}
                styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                }}
            />

            <Select
                className={styles["select2"]}
                options={categoriaRelaciones.map((rel) => ({
                    value: rel.id_categorias_relaciones,
                    label: `${rel.nombre_categoria}${rel.padre_id ? ` (padre: ${rel.padre_id})` : ""
                        }`,
                }))}
                value={categoriaRelaciones
                    .map((rel) => ({
                        value: rel.id_categorias_relaciones,
                        label: `${rel.nombre_categoria}${rel.padre_id ? ` (padre: ${rel.padre_id})` : ""
                            }`,
                    }))
                    .find((opt) => opt.value === categoriaRelacionSeleccionada)}
                onChange={(selected) =>
                    setCategoriaRelacionSeleccionada(selected ? selected.value : "")
                }
                placeholder="Seleccione una categoría"
                isClearable
                menuPortalTarget={document.body}
                styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                }}
            />

        </form>

    );
};

export default FormularioProducto;
