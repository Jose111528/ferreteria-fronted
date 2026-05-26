
// 📁 src/components/Productos/hooks/useProductos.js
import { useState, useEffect } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { io } from "socket.io-client";

const API_URL = "https://joscian.com/api/api/productos";
const API_DISTRIBUIDORES_URL = "https://joscian.com/api/api/distribuidores";
const CATEGORIAS_RELACIONES = "https://joscian.com/api/api/categorias/relaciones";

const useProductos = () => {
    const [productos, setProductos] = useState([]);
    const [productosFiltrados, setProductosFiltrados] = useState([]);
    const [distribuidores, setDistribuidores] = useState([]);
    const [productoEditando, setProductoEditando] = useState(null);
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
    const [conversiones, setConversiones] = useState([]);
    const [categoriaRelaciones, setCategoriaRelaciones] = useState([]);
    const [categoriaRelacionSeleccionada, setCategoriaRelacionSeleccionada] = useState("");

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [prod, dist, cats] = await Promise.all([
                    axios.get(API_URL),
                    axios.get(API_DISTRIBUIDORES_URL),
                    axios.get(CATEGORIAS_RELACIONES),
                ]);
                setProductos(prod.data);
                setProductosFiltrados(prod.data);
                setDistribuidores(dist.data);
                setCategoriaRelaciones(cats.data);
            } catch (err) {
                console.error("Error al cargar datos", err);
            }
        };
        fetchAll();

        const socket = io("https://joscian.com/api");
        socket.on("productos_actualizados", () => fetchAll());
        return () => socket.disconnect();
    }, []);

    useEffect(() => {
        if (productoEditando) {
            setNuevoProducto({
                ...productoEditando,
                id_distribuidor: productoEditando.id_distribuidor,
            });
            setCategoriaRelacionSeleccionada(productoEditando.id_categorias_relaciones || "");
        }
    }, [productoEditando]);

    const handleAddConversion = () =>
        setConversiones([...conversiones, { nombre_presentacion: "", factor: "", precio_venta: "" }]);

    const handleChangeConversion = (index, field, value) => {
        const updated = [...conversiones];
        updated[index][field] = value;
        setConversiones(updated);
    };

    const handleRemoveConversion = (index) => {
        const updated = [...conversiones];
        updated.splice(index, 1);
        setConversiones(updated);
    };

    const handleEdit = (producto) => setProductoEditando(producto);

    const handleDelete = async (id) => {
        const confirm = await Swal.fire({
            title: "¿Estás seguro?",
            text: "No podrás revertir esta acción",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
        });
        if (!confirm.isConfirmed) return;
        try {
            await axios.delete(`${API_URL}/${id}`);
            const res = await axios.get(API_URL);
            setProductos(res.data);
            setProductosFiltrados(res.data);
            Swal.fire("Eliminado", "Producto eliminado.", "success");
        } catch (err) {
            console.error("Error al eliminar", err);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setNuevoProducto((prev) => ({
            ...prev,
            [name]: name === "id_distribuidor" ? Number(value) : value,
        }));
        if (["nombre_producto", "descripcion", "codigo_barras", "codigo_producto"].includes(name)) {
            const filtrados = productos.filter((p) =>
                String(p[name]).toLowerCase().includes(value.toLowerCase())
            );
            setProductosFiltrados(filtrados);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const conversionesValidas = conversiones
            .filter((c) => c.nombre_presentacion && c.factor && c.precio_venta)
            .map((c) => ({
                ...c,
                factor: parseFloat(c.factor),
                precio_venta: parseFloat(c.precio_venta),
            }));

        const productoData = {
            ...nuevoProducto,
            id_categorias_relaciones: categoriaRelacionSeleccionada,
            conversiones: conversionesValidas,
        };

        try {
            if (productoEditando) {
                await axios.put(`${API_URL}/${productoEditando.id_producto}`, productoData);
                Swal.fire("Actualizado", "Producto actualizado correctamente", "success");
            } else {
                await axios.post(API_URL, productoData);
                Swal.fire("Agregado", "Producto agregado correctamente", "success");
            }
            const res = await axios.get(API_URL);
            setProductos(res.data);
            setProductosFiltrados(res.data);
            setProductoEditando(null);
            setNuevoProducto({ nombre_producto: "", descripcion: "", precio_compra: "", precio_venta: "", codigo_barras: "", codigo_producto: "", stock: "", stock_minimo: "", imagen: "", id_distribuidor: null });
            setConversiones([]);
            setCategoriaRelacionSeleccionada("");
        } catch (err) {
            console.error("Error al guardar", err);
        }
    };

    return {
        nuevoProducto,
        productoEditando,
        conversiones,
        categoriaRelaciones,
        distribuidores,
        productosFiltrados,
        categoriaRelacionSeleccionada,
        handleChange,
        handleSubmit,
        handleAddConversion,
        handleChangeConversion,
        handleRemoveConversion,
        setCategoriaRelacionSeleccionada,
        setNuevoProducto,
        handleEdit,
        handleDelete,
    };
};

export default useProductos;
