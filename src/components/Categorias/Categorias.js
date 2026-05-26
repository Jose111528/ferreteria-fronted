import React, { useState, useEffect } from "react";
import axios from "axios";
import styles from "./Categorias.module.css";
import Select from "react-select";
import Swal from "sweetalert2";
import { Plus, Minus, ImagePlus } from "lucide-react";

// Cambia esto:
const CATEGORIA_API = "/api/categorias";


const Categorias = () => {
    const [categorias, setCategorias] = useState([]);
    const [nombre, setNombre] = useState("");
    const [parentIds, setParentIds] = useState([]);
    const [relaciones, setRelaciones] = useState([]);
    const [expandidoPorId, setExpandidoPorId] = useState({});
    const [modoEdicion, setModoEdicion] = useState(false);
    const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null);
    const [nombreEdicion, setNombreEdicion] = useState("");
    const [cargando, setCargando] = useState(false); // Nuevo para controlar botones
    // 🔥 NUEVOS ESTADOS PARA LA IMAGEN
    const [archivoSeleccionado, setArchivoSeleccionado] = useState(null);
    const [idCategoriaImagen, setIdCategoriaImagen] = useState(null);
    const toggleExpandido = (id) => {
        setExpandidoPorId((prev) => ({
            ...prev,
            [id]: !prev[id],
        }));
    };

    useEffect(() => {
        fetchCategorias();
        fetchRelaciones();
    }, []);

    const seleccionarParaEditar = (categoria) => {
        setModoEdicion(true);
        setCategoriaSeleccionada(categoria);
        setNombreEdicion(categoria.nombre);
        const padres = relaciones
            .filter((rel) => rel.categoria_id === categoria.id_categorias)
            .map((rel) => rel.padre_id);
        setParentIds(padres);

        // Limpiar formulario de agregar para evitar confusión
        setNombre("");
    };

    const editarCategoria = async (id, datos) => {
        if (!datos.nombre_categoria.trim()) {
            Swal.fire("Error", "El nombre no puede estar vacío.", "error");
            return;
        }
        setCargando(true);
        console.log("ID usado para actualizar:", id);
        try {
            const response = await axios.put(
                `/api/categorias/${id}`,
                datos
            );

            Swal.fire({
                icon: "success",
                title: "Categoría actualizada",
                text: "La categoría se ha actualizado correctamente.",
                confirmButtonColor: "#3085d6",
            });

            // Refrescar datos para que se vean los cambios en UI sin recargar
            await fetchCategorias();
            await fetchRelaciones();

            // Salir del modo edición y limpiar formulario
            setModoEdicion(false);
            setCategoriaSeleccionada(null);
            setNombre("");
            setParentIds([]);
            setNombreEdicion("");
        } catch (error) {
            console.error("Error al editar categoría:", error);

            const mensajeError =
                error?.response?.data?.message ||
                error?.response?.data?.error ||
                "Ocurrió un error inesperado al editar la categoría.";

            Swal.fire({
                icon: "error",
                title: "Error al editar",
                text: mensajeError,
                confirmButtonColor: "#d33",
            });
        } finally {
            setCargando(false);
        }
    };

    const borrarCategoria = async (id) => {
        Swal.fire({
            title: "¿Estás seguro?",
            text: "Esta acción eliminará la categoría y todas sus relaciones.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#aaa",
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
        }).then(async (result) => {
            if (result.isConfirmed) {
                setCargando(true);
                try {
                    await axios.delete(`/api/categorias/${id}`);

                    Swal.fire({
                        icon: "success",
                        title: "Eliminado",
                        text: "La categoría ha sido eliminada correctamente.",
                        confirmButtonColor: "#3085d6",
                    });

                    // Recarga datos para que la UI se actualice sin recargar la página
                    await fetchCategorias();
                    await fetchRelaciones();

                    // Si estabas en modo edición con esa categoría, salimos de modo edición
                    if (modoEdicion && categoriaSeleccionada?.id_categorias === id) {
                        setModoEdicion(false);
                        setCategoriaSeleccionada(null);
                        setNombre("");
                        setParentIds([]);
                        setNombreEdicion("");
                    }
                } catch (error) {
                    Swal.fire({
                        icon: "error",
                        title: "Error al eliminar",
                        text: "No se pudo eliminar la categoría. Es posible que tenga relaciones activas.",
                        confirmButtonColor: "#d33",
                    });
                } finally {
                    setCargando(false);
                }
            }
        });
    };

    const fetchCategorias = async () => {
        try {
            const res = await axios.get(CATEGORIA_API);
            setCategorias(res.data);
        } catch (error) {
            console.error("Error al obtener categorías:", error);
        }
    };

    const fetchRelaciones = async () => {
        try {
            const res = await axios.get(`${CATEGORIA_API}/relaciones`);
            setRelaciones(res.data);
        } catch (error) {
            console.error("Error al obtener relaciones:", error);
        }
    };

    const agregarCategoria = async () => {
        if (!nombre.trim()) {
            Swal.fire("Error", "El nombre no puede estar vacío.", "error");
            return;
        }
        setCargando(true);
        try {
            await axios.post(CATEGORIA_API, {
                nombre_categoria: nombre,
                parent_ids: parentIds,
            });
            await fetchCategorias();
            await fetchRelaciones();
            setNombre("");
            setParentIds([]);
        } catch (error) {
            console.error("Error al agregar categoría:", error);
            Swal.fire({
                icon: "error",
                title: "Error al agregar categoría",
                text:
                    error?.response?.data?.message ||
                    "No se pudo agregar la categoría.",
                confirmButtonColor: "#d33",
            });
        } finally {
            setCargando(false);
        }
    };


    // 🔥 NUEVA FUNCIÓN: Subir la foto al backend
    const subirIconoCategoria = async (idCategoria) => {
        if (!archivoSeleccionado) {
            Swal.fire("Atención", "Por favor, selecciona una imagen primero.", "warning");
            return;
        }

        setCargando(true);
        const formData = new FormData();
        formData.append('imagen', archivoSeleccionado);

        try {
            // Nota: Usamos la URL completa local por ahora. 
            // Si la app React ya corre bajo localhost:3000 y hace proxy al 4000, 
            // podrías usar solo `/api/categorias/${idCategoria}/imagen`.
            const url = `/api/categorias/${idCategoria}/imagen`;

            await axios.put(url, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            Swal.fire("¡Éxito!", "Icono de categoría actualizado.", "success");

            // Limpiamos estados
            setArchivoSeleccionado(null);
            setIdCategoriaImagen(null);

            // Refrescamos (aunque para ver la foto dependes de Angular, es buena práctica)
            await fetchCategorias();

        } catch (error) {
            console.error("Error al subir el icono:", error);
            Swal.fire("Error", "Hubo un problema al subir la imagen.", "error");
        } finally {
            setCargando(false);
        }
    };

    const construirJerarquia = () => {
        const mapaNombres = {};
        categorias.forEach(({ id_categorias, nombre }) => {
            mapaNombres[id_categorias] = nombre;
        });

        const mapa = {};

        categorias.forEach(({ id_categorias }) => {
            mapa[id_categorias] = {
                id: id_categorias,
                nombre: mapaNombres[id_categorias],
                padres: new Set(),
                hijos: new Set(),
            };
        });

        relaciones.forEach(({ categoria_id, padre_id }) => {
            if (padre_id !== null) {
                if (!mapa[categoria_id]) {
                    mapa[categoria_id] = {
                        id: categoria_id,
                        nombre: mapaNombres[categoria_id] || "(sin nombre)",
                        padres: new Set(),
                        hijos: new Set(),
                    };
                }
                if (!mapa[padre_id]) {
                    mapa[padre_id] = {
                        id: padre_id,
                        nombre: mapaNombres[padre_id] || "(sin nombre)",
                        padres: new Set(),
                        hijos: new Set(),
                    };
                }
                mapa[categoria_id].padres.add(padre_id);
                mapa[padre_id].hijos.add(categoria_id);
            }
        });

        return mapa;
    };

    const renderNodo = (id, mapa) => {
        const nodo = mapa[id];
        if (!nodo) return null;

        const expandido = expandidoPorId[id] || false;

        // Verificamos si este es el nodo al que le estamos intentando subir foto
        const isSubiendoFoto = idCategoriaImagen === id;

        return (
            <li key={id} className={styles["ListaCate"]}>
                <div className={styles["nodoHeader"]}> {/* Usaremos CSS para flexbox */}

                    <div
                        onClick={() => toggleExpandido(id)}
                        className={styles["nodoTitulo"]}
                    >
                        {nodo.nombre}
                        {nodo.hijos.size > 0 && (expandido ? <Minus size={16} /> : <Plus size={16} />)}
                    </div>

                    <div className={styles["nodoAcciones"]}> {/* Contenedor de botones */}
                        {/* 🔥 INTERFAZ PARA SUBIR FOTO */}
                        {isSubiendoFoto ? (
                            <div className={styles["cajaSubirFoto"]}>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setArchivoSeleccionado(e.target.files[0])}
                                    className={styles["inputArchivoMin"]}
                                />
                                <button
                                    onClick={() => subirIconoCategoria(id)}
                                    disabled={cargando}
                                    className={styles["btnGuardarFoto"]}
                                >
                                    Guardar
                                </button>
                                <button
                                    onClick={() => { setIdCategoriaImagen(null); setArchivoSeleccionado(null); }}
                                    className={styles["btnCancelarFoto"]}
                                >
                                    X
                                </button>
                            </div>
                        ) : (
                            // Botón para activar el input de subir foto
                            <button
                                onClick={() => setIdCategoriaImagen(id)}
                                disabled={cargando}
                                title="Subir Icono"
                                className={styles["btnIcono"]}
                            >
                                <ImagePlus size={16} />
                            </button>
                        )}

                        <button
                            onClick={() => seleccionarParaEditar({ id_categorias: nodo.id, nombre: nodo.nombre })}
                            disabled={cargando}
                            className={styles["btnEditar"]}
                        >
                            Editar
                        </button>

                        <button
                            onClick={() => borrarCategoria(nodo.id)}
                            disabled={cargando}
                            className={styles["btnEliminar"]}
                        >
                            Eliminar
                        </button>
                    </div>
                </div>

                {expandido && nodo.hijos.size > 0 && (
                    <ul id={`children-${id}`}>
                        {[...nodo.hijos].map((hijoId) => renderNodo(hijoId, mapa))}
                    </ul>
                )}
            </li>
        );
    };

    const renderJerarquia = () => {
        const mapa = construirJerarquia();
        const raices = Object.values(mapa).filter((n) => n.padres.size === 0);
        return <ul>{raices.map((nodo) => renderNodo(nodo.id, mapa))}</ul>;
    };

    return (
        <div className={styles["gridCategorias"]}>
            {/* Parte superior: formulario */}
            <div className={styles["formularioCategoria"]}>
                <h3 style={{ marginBottom: "1rem", color: "#333" }}>AGREGAR CATEGORIAS</h3>
                <label>
                    Nombre de la Categoría:
                    <input
                        type="text"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        style={{
                            display: "block",
                            width: "100%",
                            marginTop: "0.5rem",
                            padding: "0.5rem",
                            borderRadius: "8px",
                            border: "1px solid #ccc",
                            backgroundColor: "#f0f8ff",
                        }}
                        disabled={modoEdicion || cargando}
                    />
                </label>

                <label>
                    Categorías Padre (múltiples):
                    <Select
                        className={styles["SelectCat"]}
                        isMulti
                        options={categorias.map((cat) => ({
                            value: cat.id_categorias,
                            label: cat.nombre,
                        }))}
                        value={categorias
                            .filter((cat) => parentIds.includes(cat.id_categorias))
                            .map((cat) => ({
                                value: cat.id_categorias,
                                label: cat.nombre,
                            }))}
                        onChange={(selectedOptions) =>
                            setParentIds(selectedOptions.map((opt) => opt.value))
                        }
                        isDisabled={modoEdicion || cargando}
                    />
                </label>

                <button onClick={agregarCategoria} disabled={modoEdicion || cargando}>
                    Agregar Categoría
                </button>
            </div>

            {/* Parte inferior: lista jerárquica */}
            <div className={styles["listaCategoria"]}>
                <h3 style={{ marginBottom: "1rem", color: "#333" }}>Jerarquía de Categorías</h3>
                {renderJerarquia()}
            </div>

            <div className={styles["formularioEditar"]}>
                <h3 style={{ marginBottom: "1rem", color: "#333" }}>
                    {modoEdicion ? "EDITAR CATEGORÍA SELECCIONADA" : "SELECCIONA UNA CATEGORÍA PARA EDITAR"}
                </h3>
                {modoEdicion && (
                    <>
                        <label>
                            Nombre:
                            <input
                                type="text"
                                value={nombreEdicion}
                                onChange={(e) => setNombreEdicion(e.target.value)}
                                style={{
                                    display: "block",
                                    width: "100%",
                                    marginTop: "0.5rem",
                                    padding: "0.5rem",
                                    borderRadius: "8px",
                                    border: "1px solid #ccc",
                                    backgroundColor: "#fffbe6",
                                }}
                                disabled={cargando}
                            />
                        </label>
                        <label>
                            Categorías Padre:
                            <Select
                                className={styles["SelectCat"]}
                                isMulti
                                options={categorias
                                    // Evitar seleccionar a sí misma como padre
                                    .filter(
                                        (cat) =>
                                            !categoriaSeleccionada ||
                                            cat.id_categorias !== categoriaSeleccionada.id_categorias
                                    )
                                    .map((cat) => ({
                                        value: cat.id_categorias,
                                        label: cat.nombre,
                                    }))}
                                value={categorias
                                    .filter((cat) => parentIds.includes(cat.id_categorias))
                                    .map((cat) => ({
                                        value: cat.id_categorias,
                                        label: cat.nombre,
                                    }))}
                                onChange={(selectedOptions) =>
                                    setParentIds(selectedOptions.map((opt) => opt.value))
                                }
                                isDisabled={cargando}
                            />
                        </label>
                        <button
                            onClick={() =>
                                editarCategoria(categoriaSeleccionada.id_categorias, {
                                    nombre_categoria: nombreEdicion,
                                    parent_ids: parentIds,
                                })
                            }
                            disabled={cargando}
                        >
                            Guardar Cambios
                        </button>

                        <button
                            style={{ marginLeft: "1rem", backgroundColor: "#ccc" }}
                            onClick={() => {
                                setModoEdicion(false);
                                setCategoriaSeleccionada(null);
                                setNombre("");
                                setParentIds([]);
                                setNombreEdicion("");
                            }}
                            disabled={cargando}
                        >
                            Cancelar
                        </button>
                    </>
                )}
            </div>

            <div className={styles["formularioBorrar"]}>
                <h3 style={{ marginBottom: "1rem", color: "#333" }}>
                    BORRAR CATEGORÍAS DESDE LA JERARQUÍA
                </h3>
            </div>
        </div>
    );
};

export default Categorias;
