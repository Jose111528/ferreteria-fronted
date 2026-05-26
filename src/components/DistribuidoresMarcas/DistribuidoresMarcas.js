import React, { useState, useEffect } from "react";
import axios from "axios";
import styles from "./NuevosElementos.css";
import Input from "../Input/Input";
import Button from "../Button/Button";
import {
  FaStore, FaTag, FaPlusCircle, FaLink, AiFillDelete
} from "react-icons/fa";
import Swal from "sweetalert2"; // Importamos SweetAlert2

const API_DISTRIBUIDORES_URL = "https://joscian.com/api/api/distribuidores";
const API_MARCAS_URL = "https://joscian.com/api/api/marcas";
const API_RELACION_URL = "https://joscian.com/api/api/distribuidoresMarcas";
const API_DIST_MARCA_URL = "https://joscian.com/api/api/distribuidoresMarcas/obtener";
const API_CONVERSION_PRODUCTOS = "  hhtp://localhost:300/api"
const NuevosElementos = () => {
  const [distribuidores, setDistribuidores] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [nuevoDistribuidor, setNuevoDistribuidor] = useState("");
  const [telefonoDistribuidor, setTelefonoDistribuidor] = useState("");
  const [nuevaMarca, setNuevaMarca] = useState("");
  const [distribuidorSeleccionado, setDistribuidorSeleccionado] = useState("");
  const [marcaSeleccionada, setMarcaSeleccionada] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [distribuidoresMarcas, setDistribuidoresMarcas] = useState([]);
  const [productoBuscado, setProductoBuscado] = useState("");
  const [conversiones, setConversiones] = useState([]);
  const [nuevaPresentacion, setNuevaPresentacion] = useState("");
  const [nuevoFactor, setNuevoFactor] = useState("");
  const [nuevoPrecio, setNuevoPrecio] = useState("");
  const [conversionEditando, setConversionEditando] = useState(null);

  const buscarProducto = async () => {
    try {
      let response;
      if (!isNaN(productoBuscado)) {
        // Buscar por ID
        response = await axios.get(`https://joscian.com/api/api/productos/${productoBuscado}/conversiones`);
      } else {
        // Buscar por Nombre
        response = await axios.get(`https://joscian.com/api/api/productos/nombre/${productoBuscado}/conversiones`);
      }
      setConversiones(response.data);
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "No se encontraron conversiones para este producto",
      });
      setConversiones([]);
    }
  };


  // Guardar (insertar o actualizar) conversión
  const guardarConversion = async () => {
    try {
      if (conversionEditando) {
        // UPDATE
        await axios.put(`https://joscian.com/api/api/conversiones/${conversionEditando.id_conversion}`, {
          nombre_presentacion: nuevaPresentacion,
          factor: nuevoFactor,
          precio_venta: nuevoPrecio,
        });
        Swal.fire("¡Éxito!", "Conversión actualizada", "success");
      } else {
        // INSERT
        await axios.post(`https://joscian.com/api/api/conversiones`, {
          id_producto: productoBuscado,
          nombre_presentacion: nuevaPresentacion,
          factor: nuevoFactor,
          precio_venta: nuevoPrecio,
        });
        Swal.fire("¡Éxito!", "Conversión agregada", "success");
      }
      buscarProducto(); // refrescar lista
      resetFormulario();
    } catch (error) {
      console.error("Error al guardar conversión:", error);
      Swal.fire("Error", "No se pudo guardar la conversión", "error");
    }
  };

  // Editar conversión
  const editarConversion = (conv) => {
    setNuevaPresentacion(conv.nombre_presentacion);
    setNuevoFactor(conv.factor);
    setNuevoPrecio(conv.precio_venta);
    setConversionEditando(conv);
  };

  // Eliminar conversión
  const eliminarConversion = async (id_conversion) => {
    const confirm = await Swal.fire({
      title: "¿Estás seguro?",
      text: "Esto eliminará la conversión permanentemente",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });
    if (!confirm.isConfirmed) return;

    try {
      await axios.delete(`https://joscian.com/api/api/conversiones/${id_conversion}`);
      Swal.fire("Eliminado", "La conversión fue eliminada", "success");
      buscarProducto();
    } catch (error) {
      Swal.fire("Error", "No se pudo eliminar la conversión", "error");
    }
  };

  // Reset form
  const resetFormulario = () => {
    setNuevaPresentacion("");
    setNuevoFactor("");
    setNuevoPrecio("");
    setConversionEditando(null);
  };


  useEffect(() => {
    fetchDistribuidores();
    fetchMarcas();
    obtenerDM();
  }, []);

  const fetchDistribuidores = async () => {
    try {
      const response = await axios.get(API_DISTRIBUIDORES_URL);
      setDistribuidores(response.data);
    } catch (error) {
      console.error("Error al obtener distribuidores:", error);
    }
  };

  const fetchMarcas = async () => {
    try {
      const response = await axios.get(API_MARCAS_URL);
      setMarcas(response.data);
    } catch (error) {
      console.error("Error al obtener marcas:", error);
    }
  };

  const agregarDistribuidor = async () => {
    if (!nuevoDistribuidor.trim() || !telefonoDistribuidor.trim()) {
      return Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Ingrese un nombre y teléfono válidos",
      });
    }

    // Validación: Verificar si el distribuidor ya existe
    const yaExiste = distribuidores.some(
      (dist) => dist.nombre_distribuidor.toLowerCase().trim() === nuevoDistribuidor.toLowerCase().trim()
    );

    if (yaExiste) {
      return Swal.fire({
        icon: "warning",
        title: "¡Advertencia!",
        text: "El distribuidor ya existe",
      });
    }

    try {
      await axios.post(API_DISTRIBUIDORES_URL, {
        nombre_distribuidor: nuevoDistribuidor.trim(),
        telefono: telefonoDistribuidor.trim(),
      });
      Swal.fire({
        icon: "success",
        title: "¡Éxito!",
        text: "Distribuidor agregado",
      });
      setNuevoDistribuidor("");
      setTelefonoDistribuidor("");
      fetchDistribuidores();
    } catch (error) {
      console.error("Error al agregar distribuidor:", error);
      Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Hubo un problema al agregar el distribuidor",
      });
    }
  };
  const agregarMarca = async () => {
    if (!nuevaMarca.trim()) {
      return Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Ingrese un nombre válido",
      });
    }

    // Validación: Verificar si la marca ya existe
    const yaExiste = marcas.some(
      (marca) => marca.nombre_marca.toLowerCase().trim() === nuevaMarca.toLowerCase().trim()
    );

    if (yaExiste) {
      return Swal.fire({
        icon: "warning",
        title: "¡Advertencia!",
        text: "La marca ya existe",
      });
    }

    try {
      await axios.post(API_MARCAS_URL, {
        nombre_marca: nuevaMarca.trim(),
      });
      Swal.fire({
        icon: "success",
        title: "¡Éxito!",
        text: "Marca agregada",
      });
      setNuevaMarca("");
      fetchMarcas();
    } catch (error) {
      console.error("Error al agregar marca:", error);
      Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Hubo un problema al agregar la marca",
      });
    }
  };


  const verificarAsociacion = async (idDistribuidor, idMarca) => {
    try {
      const response = await axios.get(`${API_RELACION_URL}/verificar`, {
        params: {
          id_distribuidor: idDistribuidor,
          id_marca: idMarca,
        },
      });
      return response.data.existe;
    } catch (error) {
      console.error("Error al verificar asociación:", error);
      return false;
    }
  };

  const asociarDistribuidorMarca = async () => {
    if (!distribuidorSeleccionado || !marcaSeleccionada) {
      return Swal.fire({
        icon: "warning",
        title: "¡Advertencia!",
        text: "Selecciona un distribuidor y una marca",
      });
    }

    const yaEstanAsociados = await verificarAsociacion(distribuidorSeleccionado, marcaSeleccionada);

    if (yaEstanAsociados) {
      setMensaje("El distribuidor y la marca ya están asociados.");
      return;
    }

    try {
      const response = await axios.post(`${API_RELACION_URL}/asociar`, {
        id_distribuidor: distribuidorSeleccionado,
        id_marca: marcaSeleccionada,
      });

      if (response.status === 201) {
        Swal.fire({
          icon: "success",
          title: "¡Exito!",
          text: "Distribuidor y Marca asociados correctamente",
        });
        setMensaje("");
      } else {
        Swal.fire({
          icon: "error",
          title: "¡Error!",
          text: "Hubo un problema al asociar",
        });
      }
    } catch (error) {
      console.error("Error al asociar distribuidor con marca:", error);
      Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Error en la asociación",
      });
    }
  };

  const eliminarDistribuidor = async (id) => {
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
      await axios.delete(`${API_DISTRIBUIDORES_URL}/${id}`);
      Swal.fire({
        icon: "success",
        title: "¡Exito!",
        text: "Distribuidor eliminado",
      });
      fetchDistribuidores();
    } catch (error) {
      console.error("Error al eliminar distribuidor:", error);
      Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Hubo un problema al eliminar el distribuidor",
      });
    }
  };

  const eliminarMarca = async (id) => {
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
      await axios.delete(`${API_MARCAS_URL}/${id}`);
      Swal.fire({
        icon: "success",
        title: "¡Exito!",
        text: "Marca eliminada",
      });
      fetchMarcas();
    } catch (error) {
      console.error("Error al eliminar marca:", error);
      Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Hubo un problema al eliminar la marca",
      });
    }
  };

  const obtenerDM = async () => {
    try {
      const response = await axios.get(API_DIST_MARCA_URL);
      setDistribuidoresMarcas(response.data);
    } catch (error) {
      console.error("Error al obtener las asociaciones de Distribuidores y Marcas:", error);
    }
  };

  const borrarDM = async (idDistribuidor, idMarca) => {
    try {
      // Verifica si hay productos asociados
      const check = await axios.get(`${API_RELACION_URL}/tieneProductos`, {
        params: {
          id_distribuidor: idDistribuidor,
          id_marca: idMarca,
        },
      });

      if (check.data.tieneProductos) {
        return Swal.fire({
          icon: "warning",
          title: "¡No se puede eliminar!",
          text: "La asociación tiene productos asociados. Elimínalos primero.",
        });
      }

      // Confirmar eliminación si no tiene productos
      const confirm = await Swal.fire({
        title: "¿Estás seguro?",
        text: "No podrás revertir esta acción",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar",
      });

      if (!confirm.isConfirmed) return;

      // Eliminar la asociación
      const response = await axios.delete(`${API_RELACION_URL}/borrar`, {
        params: {
          id_distribuidor: idDistribuidor,
          id_marca: idMarca,
        },
      });

      if (response.status === 200) {
        Swal.fire({
          icon: "success",
          title: "¡Éxito!",
          text: "Asociación eliminada correctamente",
        });
        obtenerDM(); // Refrescar lista
      } else {
        Swal.fire({
          icon: "error",
          title: "¡Error!",
          text: "No se encontró la asociación para eliminar",
        });
      }
    } catch (error) {
      console.error("Error al verificar/eliminar la asociación:", error);
      Swal.fire({
        icon: "error",
        title: "¡Error!",
        text: "Hubo un problema al eliminar la asociación , producto asociado",
      });
    }
  };


  return (
    <div class="grid-nuevos">
      <div class="cuadro cuadro1">
        <h3 className={styles["titulo"]}>Distribuidores</h3>
        <ul className={styles["listaDistribudores"]}>
          {distribuidores.map((dist) => (
            <li key={dist.id_distribuidor} className={styles["itemDistribuidor"]}>
              <div>
                <strong>{dist.nombre_distribuidor}</strong><br />
                <small>{dist.telefono}</small>
              </div>
              <button
                className={styles["eliminar-btn"]}
                onClick={() => eliminarDistribuidor(dist.id_distribuidor)}
              >
                ❌ Eliminar
              </button>
            </li>
          ))}
        </ul>

      </div>
      <div className="cuadro cuadro4">
        // --- NUEVO RECUADRO: Productos y Conversiones ---
        <div className="cuadro cuadroProductos">
          <h3><FaTag style={{ marginRight: "5px" }} /> Conversiones de Productos</h3>

          {/* Buscador de productos */}
          <Input
            type="text"
            placeholder="Buscar producto por nombre o ID"
            value={productoBuscado}
            onChange={(e) => setProductoBuscado(e.target.value)}
            label="Producto"
          />
          <Button onClick={buscarProducto}>

          </Button>

          {/* Listado de conversiones */}
          {conversiones.length > 0 ? (
            <ul className={styles["listaConversiones"]}>
              {conversiones.map((conv) => (
                <li key={conv.id_conversion} className={styles["itemConversion"]}>
                  <strong>{conv.nombre_presentacion}</strong>
                  <span>Factor: {conv.factor}</span>
                  <span>Precio: ${conv.precio_venta}</span>

                  {/* Botones de acción */}
                  <Button
                    onClick={() => editarConversion(conv)}
                    className={styles["editar-btn"]}
                  >
                    ✏️ Editar
                  </Button>
                  <Button
                    onClick={() => eliminarConversion(conv.id_conversion)}
                    className={styles["eliminar-btn"]}
                  >
                    ❌ Eliminar
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p>No hay conversiones para este producto</p>
          )}

          {/* Formulario para agregar/editar conversión */}
          <h4>{conversionEditando ? "Editar Conversión" : "Agregar Conversión"}</h4>
          <Input
            type="text"
            placeholder="Presentación"
            value={nuevaPresentacion}
            onChange={(e) => setNuevaPresentacion(e.target.value)}
          />
          <Input
            type="number"
            placeholder="Factor"
            value={nuevoFactor}
            onChange={(e) => setNuevoFactor(e.target.value)}
          />
          <Input
            type="number"
            placeholder="Precio Venta"
            value={nuevoPrecio}
            onChange={(e) => setNuevoPrecio(e.target.value)}
          />

          <Button onClick={guardarConversion}>
            <FaPlusCircle style={{ marginRight: "5px" }} />
            {conversionEditando ? "Actualizar Conversión" : "Agregar Conversión"}
          </Button>
        </div>

      </div>






      <div className="cuadro cuadro5">
        <h3><FaStore style={{ marginRight: "5px" }}></FaStore> Agregar Distribuidor</h3>
        <Input
          type="text"
          placeholder="Nuevo Distribuidor"
          value={nuevoDistribuidor}
          onChange={(e) => setNuevoDistribuidor(e.target.value)}
          label="Nuevo Distribuidor"
        />
        <Input
          type="text"
          placeholder="Teléfono"
          value={telefonoDistribuidor}
          onChange={(e) => setTelefonoDistribuidor(e.target.value)}
          label="Teléfono"
        />
        <Button onClick={agregarDistribuidor} className={styles["boton-nuevo"]}>
          <FaPlusCircle style={{ marginRight: "5px" }}></FaPlusCircle> Agregar Distribuidor
        </Button>
      </div>








    </div>
  );

};


export default NuevosElementos;
