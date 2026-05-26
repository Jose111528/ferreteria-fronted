import React, { useState, useEffect } from "react";
import Input from "../Input/Input";
import Button from "../Button/Button";
import Select from "react-select";
import Swal from "sweetalert2";
import styles from "./Productos.module.css";
import { Plus, Save } from "lucide-react";
import axios from "axios";
// IMPORTANTE: Asegúrate de importar el componente hijo
import FormularioConversiones from "./FormularioConversiones";

const ProductoForm = ({ distribuidores, categorias, onProductoGuardado, productoEditando, setProductoEditando, onBuscar }) => {

    // Estado del producto base
    const [nuevoProducto, setNuevoProducto] = useState({
        nombre_producto: "",
        descripcion: "",
        precio_compra: "",
        precio_venta: "",
        codigo_barras: "",
        codigo_producto: "",
        stock: "",
        stock_minimo: "",
        imagen: "",
        id_distribuidor: null,
    });

    // Estado para las conversiones
    const [conversiones, setConversiones] = useState([]);
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState("");

    // 1. EFECTO DE CARGA: Aquí es donde traemos los datos al abrir "Editar"
    useEffect(() => {
        if (productoEditando) {
            // A. Cargar datos del producto
            setNuevoProducto({
                ...productoEditando,
                id_distribuidor: productoEditando.id_distribuidor || null,
            });
            setCategoriaSeleccionada(productoEditando.id_categorias_relaciones || "");

            // B. ¡OJO AQUÍ! Cargar las conversiones existentes desde la BD
            const cargarConversiones = async () => {
                try {
                    // Petición al backend para traer las cajas/bolsas de este producto
                    const res = await axios.get(`/api/productos/${productoEditando.id_producto}/conversiones`);
                    setConversiones(res.data || []);
                } catch (error) {
                    console.error("Error cargando conversiones:", error);
                    setConversiones([]);
                }
            };
            cargarConversiones();

        } else {
            // Si es producto nuevo, limpiar todo
            setNuevoProducto({
                nombre_producto: "", descripcion: "", precio_compra: "",
                precio_venta: "", codigo_barras: "", codigo_producto: "",
                stock: "", stock_minimo: "", imagen: "", id_distribuidor: null
            });
            setConversiones([]);
            setCategoriaSeleccionada("");
        }
    }, [productoEditando]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setNuevoProducto((prev) => ({ ...prev, [name]: value }));
        // Si tienes lógica de búsqueda al escribir, va aquí
        if (onBuscar && ["nombre_producto", "codigo_barras"].includes(name)) {
            onBuscar(name, value);
        }
    };

    // 2. MANEJADORES DE CONVERSIONES (Agregar, Editar, Quitar de la lista visual)
    const handleAddConversion = () => {
        setConversiones([...conversiones, { nombre_presentacion: "", factor: "", precio_venta: "" }]);
    };

    const handleRemoveConversion = (index) => {
        // Al quitarla del array, cuando guardes, el backend detectará que falta y la borrará de la BD
        setConversiones(conversiones.filter((_, i) => i !== index));
    };

    const handleChangeConversion = (index, field, value) => {
        const nuevasConversiones = [...conversiones];
        nuevasConversiones[index][field] = value;
        setConversiones(nuevasConversiones);
    };

    // 3. GUARDAR TODO (Producto + Conversiones)
    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validaciones básicas
        if (!nuevoProducto.nombre_producto || !nuevoProducto.precio_venta) {
            return Swal.fire("Atención", "Nombre y Precio de Venta son obligatorios", "warning");
        }

        // Limpiamos conversiones vacías antes de enviar
        const conversionesLimpias = conversiones.filter(c => c.nombre_presentacion && c.factor);

        const payload = {
            ...nuevoProducto,
            id_categorias_relaciones: categoriaSeleccionada || null,
            conversiones: conversionesLimpias // Aquí enviamos la lista final (editada)
        };

        try {
            if (productoEditando) {
                // UPDATE (PUT)
                await axios.put(`/api/productos/${productoEditando.id_producto}`, payload);
                Swal.fire("Éxito", "Producto actualizado correctamente", "success");
            } else {
                // CREATE (POST)
                await axios.post("/api/productos", payload);
                Swal.fire("Éxito", "Producto creado correctamente", "success");
            }

            // Limpieza y cierre
            onProductoGuardado(); // Esto refresca la tabla padre
            setProductoEditando(null); // Cierra modo edición

        } catch (error) {
            console.error(error);
            Swal.fire("Error", "No se pudo guardar el producto", "error");
        }
    };

    return (
        <div className={styles["form-container"]}> {/* Asegúrate de tener estilos para esto */}
            <form onSubmit={handleSubmit} className={styles["form-grid"]}>

                {/* --- CAMPOS DEL PRODUCTO --- */}
                <Input type="text" name="codigo_barras" value={nuevoProducto.codigo_barras} onChange={handleChange} label="Código de Barras" />
                <Input type="text" name="nombre_producto" value={nuevoProducto.nombre_producto} onChange={handleChange} label="Nombre" />
                <Input type="text" name="descripcion" value={nuevoProducto.descripcion} onChange={handleChange} label="Descripción" />
                <Input type="number" name="precio_compra" value={nuevoProducto.precio_compra} onChange={handleChange} label="P. Compra" />
                <Input type="number" name="precio_venta" value={nuevoProducto.precio_venta} onChange={handleChange} label="P. Venta" />
                <Input type="number" name="stock" value={nuevoProducto.stock} onChange={handleChange} label="Stock" />
                <Input type="text" name="imagen" value={nuevoProducto.imagen} onChange={handleChange} label="Imagen (nombre archivo)" />

                {/* Select de Distribuidor */}
                <div style={{ gridColumn: "span 1" }}>
                    <label className={styles.label}>Distribuidor</label>
                    <Select
                        options={distribuidores.map(d => ({ value: d.id_distribuidor, label: d.nombre_distribuidor }))}
                        value={nuevoProducto.id_distribuidor ? {
                            value: nuevoProducto.id_distribuidor,
                            label: distribuidores.find(d => d.id_distribuidor === nuevoProducto.id_distribuidor)?.nombre_distribuidor
                        } : null}
                        onChange={opt => setNuevoProducto({ ...nuevoProducto, id_distribuidor: opt ? opt.value : null })}
                        placeholder="Seleccionar..."
                    />
                </div>

                {/* Select de Categoría */}
                <div style={{ gridColumn: "span 1" }}>
                    <label className={styles.label}>Categoría</label>
                    <Select
                        options={categorias.map(c => ({ value: c.id_categorias_relaciones, label: c.nombre_categoria }))}
                        value={categoriaSeleccionada ? {
                            value: categoriaSeleccionada,
                            label: categorias.find(c => c.id_categorias_relaciones === categoriaSeleccionada)?.nombre_categoria
                        } : null}
                        onChange={opt => setCategoriaSeleccionada(opt ? opt.value : "")}
                        placeholder="Seleccionar..."
                    />
                </div>

                {/* --- AQUÍ INSERTAMOS EL COMPONENTE DE CONVERSIONES --- */}
                <div style={{ gridColumn: "1 / -1", marginTop: "20px", borderTop: "1px solid #eee", paddingTop: "10px" }}>
                    <FormularioConversiones
                        conversiones={conversiones}
                        handleAddConversion={handleAddConversion}
                        handleChangeConversion={handleChangeConversion}
                        handleRemoveConversion={handleRemoveConversion}
                    // Nota: No pasamos handleSubmit aquí porque el botón de guardar general está abajo
                    />
                </div>

                {/* BOTÓN GUARDAR FINAL */}
                <div style={{ gridColumn: "1 / -1", marginTop: "20px", display: "flex", justifyContent: "flex-end" }}>
                    <Button type="submit" icon={Save}>
                        {productoEditando ? "Guardar Cambios" : "Crear Producto"}
                    </Button>
                </div>

            </form>
        </div>
    );
};

export default ProductoForm;