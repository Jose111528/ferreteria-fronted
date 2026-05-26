import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import styles from "./Productos.module.css";
import Input from "../Input/Input";
import Button from "../Button/Button";
import { Plus, Save, Image as ImageIcon } from "lucide-react";
import Select from "react-select";
import { io } from "socket.io-client";
import {
  FaHashtag, FaTag, FaAlignLeft, FaDollarSign, FaHandHoldingUsd,
  FaBarcode, FaQrcode, FaIndustry, FaTruck, FaBoxes, FaCogs, FaCamera, FaTimes, FaSearch
} from "react-icons/fa";
import { debounce } from "lodash";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";

const BASE_URL = window.location.hostname === "localhost" ? "http://localhost:4000" : "";
const API_URL = `${BASE_URL}/api/productos`;
const API_DISTRIBUIDORES_URL = `${BASE_URL}/api/distribuidores`;
const CATEGORIAS_RELACIONES = `${BASE_URL}/api/categorias/relaciones`;

// Generador de sonido de escáner (Web Audio API)
const reproducirBeep = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = "sine"; // Tipo de onda (suave y clara)
    oscillator.frequency.value = 880; // 880 Hz es el tono clásico agudo de cajero
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime); // Volumen (0.1 para que no aturda)

    oscillator.start();
    setTimeout(() => oscillator.stop(), 150); // Se apaga después de 150 milisegundos
  } catch (error) {
    console.warn("El navegador no puede reproducir el bip", error);
  }
};

const Productos = () => {
  const [productos, setProductos] = useState([]);
  const [seBusco, setSeBusco] = useState(false);
  const [distribuidores, setDistribuidores] = useState([]);
  const [categoriaRelaciones, setCategoriaRelaciones] = useState([]);
  const [categoriaRelacionSeleccionada, setCategoriaRelacionSeleccionada] = useState("");
  const [productoEditando, setProductoEditando] = useState(null);
  const [conversiones, setConversiones] = useState([]);
  const [estaFiltrado, setEstaFiltrado] = useState(false);
  const [paginaActual, setPaginaActual] = useState(1);
  const [total, setTotal] = useState(0);
  const productosPorPagina = 20;
  const totalPaginas = Math.ceil(total / productosPorPagina);

  const [fotoSeleccionada, setFotoSeleccionada] = useState(null);
  const fileInputRef = useRef(null);

  const [escanerActivo, setEscanerActivo] = useState(false);
  const [codigoEscaneado, setCodigoEscaneado] = useState(null);
  const [fotosSugeridas, setFotosSugeridas] = useState([]);
  const [buscandoFoto, setBuscandoFoto] = useState(false);
  const [galeriaActual, setGaleriaActual] = useState([]);
  const [nuevasFotosGaleria, setNuevasFotosGaleria] = useState([]);
  const [previsualizacionesNuevas, setPrevisualizacionesNuevas] = useState([]);

  const cambiarPagina = (nuevaPagina) => {
    const offset = (nuevaPagina - 1) * productosPorPagina;
    setPaginaActual(nuevaPagina);
    fetchProductos(productosPorPagina, offset);
  };

  const VALORES_INICIALES_PRODUCTO = {
    nombre_producto: "", descripcion: "", precio_compra: "", precio_venta: "",
    codigo_barras: "", codigo_producto: "", stock: "", stock_minimo: "",
    id_distribuidor: null, es_promocion: false, precio_oferta: ""
  };

  const [nuevoProducto, setNuevoProducto] = useState(VALORES_INICIALES_PRODUCTO);
  const [busqueda, setBusqueda] = useState({ campo: "", valor: "" });

  const buscarProductoEnBackend = async (query) => {
    try {
      const { data } = await axios.get(`${API_URL}/buscar`, { params: { query } });
      return data;
    } catch (error) {
      console.error("Error al buscar productos:", error);
      return [];
    }
  };

  const opcionesDistribuidores = useMemo(() =>
    distribuidores.map((d) => ({ value: d.id_distribuidor, label: d.nombre_distribuidor })),
    [distribuidores]);

  const opcionesCategorias = useMemo(() =>
    categoriaRelaciones.map((rel) => ({
      // 🔥 CORRECCIÓN 1: Usamos el ID real de la categoría para que haga "match" con Truper
      value: rel.id_categorias || rel.categoria_id || rel.id,
      // 🔥 CORRECCIÓN 2: Mostramos el nombre limpio, priorizando el "nombre_completo" (Padre > Hijo) si tu backend ya lo manda
      label: rel.nombre_completo || rel.nombre_categoria || rel.nombre || "Sin nombre"
    })),
    [categoriaRelaciones]);

  const fetchProductos = useCallback(async (limit = 20, offset = 0) => {
    try {
      const { data } = await axios.get(`${API_URL}/paginados`, { params: { limit, offset } });
      setProductos(data.productos);
      setTotal(data.total);
      setEstaFiltrado(false);
    } catch (error) {
      console.error("Error al obtener productos:", error);
    }
  }, []);

  useEffect(() => {
    const fetchInicial = async () => {
      try {
        const [distRes, catRes] = await Promise.all([
          axios.get(API_DISTRIBUIDORES_URL),
          axios.get(CATEGORIAS_RELACIONES)
        ]);
        setDistribuidores(distRes.data);
        setCategoriaRelaciones(catRes.data);
        fetchProductos(20, 0);
      } catch (err) {
        console.error("Error inicial:", err);
      }
    };
    fetchInicial();
  }, [fetchProductos]);

  useEffect(() => {
    const socket = io(BASE_URL || "/");
    socket.on("productos_actualizados", () => {
      if (!estaFiltrado) fetchProductos();
    });
    return () => socket.disconnect();
  }, [fetchProductos, estaFiltrado]);

  // 👇 AQUI ESTÁ LA PRIMERA CORRECCIÓN (Carga limpia)
  useEffect(() => {
    if (productoEditando) {
      // Leemos exactamente qué nos manda MySQL
      const promoDb = productoEditando.es_promocion;
      // Verificamos estrictamente que sea verdadero (filtra Buffers, Nulls y "0")
      const esPromoVerdadera = promoDb === 1 || promoDb === "1" || promoDb === true || (promoDb && promoDb.data && promoDb.data[0] === 1);

      setNuevoProducto({
        ...productoEditando,
        id_distribuidor: productoEditando.id_distribuidor ? Number(productoEditando.id_distribuidor) : null,
        es_promocion: esPromoVerdadera,
        precio_oferta: productoEditando.precio_oferta !== null ? productoEditando.precio_oferta : ""
      });
      // Le decimos que lea la categoria_id real de la base de datos
      setCategoriaRelacionSeleccionada(productoEditando.categoria_id || "");
      setFotoSeleccionada(null);

      axios.get(`${API_URL}/${productoEditando.id_producto}/conversiones`)
        .then((res) => setConversiones(Array.isArray(res.data) ? res.data : []))
        .catch((err) => console.error(err));
    } else {
      setConversiones([]);
      setFotoSeleccionada(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [productoEditando, distribuidores]);

  useEffect(() => {
    return () => filtrarProductos.cancel();
  }, []);

  useEffect(() => {
    if (escanerActivo) {
      const scanner = new Html5QrcodeScanner("lector-barras-productos", {
        qrbox: { width: 250, height: 120 },
        fps: 10,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.QR_CODE
        ]
      });

      scanner.render(
        (codigoLeido) => {
          reproducirBeep();
          scanner.clear();
          setEscanerActivo(false);
          setCodigoEscaneado(String(codigoLeido).trim());

        },
        (error) => { }
      );

      return () => {
        scanner.clear().catch(error => console.error("Fallo al limpiar", error));
      };
    }
  }, [escanerActivo]);

  useEffect(() => {
    const procesarCodigoInventario = async () => {
      if (!codigoEscaneado) return;
      const codigoLimpio = codigoEscaneado;
      try {
        const resultados = await buscarProductoEnBackend(codigoLimpio);
        const productoEncontrado = resultados.find((p) =>
          String(p.codigo_barras).trim() === codigoLimpio ||
          String(p.codigo_producto).trim() === codigoLimpio
        );

        if (productoEncontrado) {
          Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '¡Producto encontrado!', showConfirmButton: false, timer: 2000 });
          handleEdit(productoEncontrado);
        } else {
          // 🔥 MAGIA AQUI: Si no lo tienes tú, le preguntamos a Truper

          try {
            const resTruper = await axios.get(`${API_URL}/truper/${codigoLimpio}`);
            const dataTruper = resTruper.data;

            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '¡Encontrado en Truper! Autocompletando...', showConfirmButton: false, timer: 2500 });

            setProductoEditando(null);
            setNuevoProducto(prev => ({
              ...VALORES_INICIALES_PRODUCTO,
              codigo_barras: dataTruper.codigo_barras || codigoLimpio,
              codigo_producto: dataTruper.codigo || codigoLimpio,
              nombre_producto: dataTruper.nombre,
              precio_compra: dataTruper.precio_compra,
              precio_venta: dataTruper.precio_venta,
              id_distribuidor: distribuidores.find(d => d.nombre_distribuidor.toLowerCase().includes('sunego'))?.id_distribuidor || null
            }));
          } catch (errTruper) {
            // No está ni en tu tienda ni en Truper
            Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: 'Código nuevo.', showConfirmButton: false, timer: 2500 });
            setProductoEditando(null);
            setNuevoProducto(prev => ({ ...prev, codigo_barras: codigoLimpio }));
          }
        }
      } catch (error) {
        console.error("Error al procesar escaneo de inventario:", error);
      } finally {
        setCodigoEscaneado(null);
      }
    };
    procesarCodigoInventario();
  }, [codigoEscaneado]);

  const buscarFotoEnML = async () => {
    const codigo = nuevoProducto.codigo_producto || nuevoProducto.codigo_barras;
    if (!codigo) {
      return Swal.fire("Falta el código", "Escribe un código de producto o de barras primero.", "warning");
    }

    setBuscandoFoto(true);
    setFotosSugeridas([]);

    try {
      const response = await axios.get(`${API_URL}/buscar-foto/${codigo}`);
      const resultados = response.data.results;

      if (resultados.length === 0) {
        Swal.fire("Sin resultados", "No hay fotos en internet. Tendrás que agregarla manualmente.", "info");
        setBuscandoFoto(false);
        return;
      }

      const marcasPermitidas = ["truper", "pretul", "foset", "fiero", "hermex", "volteck"];
      const resultadosFiltrados = resultados.filter(item => {
        const titulo = item.title.toLowerCase();
        return marcasPermitidas.some(marca => titulo.includes(marca));
      });

      if (resultadosFiltrados.length === 0) {
        Swal.fire("Código no es Truper", "Parece un producto propio o de otra marca. Agrega la foto manualmente.", "info");
        setBuscandoFoto(false);
        return;
      }

      const mejoresFotos = resultadosFiltrados.slice(0, 3).map(item => item.thumbnail.replace('-I.jpg', '-F.jpg'));
      setFotosSugeridas(mejoresFotos);

    } catch (error) {
      console.error("Error buscando en ML:", error);
      Swal.fire("Error", "Falló la conexión con Mercado Libre.", "error");
    }
    setBuscandoFoto(false);
  };

  // 🔥 NUEVA FUNCIÓN: Autocompletar a mano (Con Inteligencia de Categorías)
  const autocompletarDesdeTruper = async () => {
    const codigoABuscar = nuevoProducto.codigo_producto || nuevoProducto.codigo_barras;
    if (!codigoABuscar) return Swal.fire("Falta el código", "Escribe el Código de Producto o Barras primero.", "warning");

    try {
      const { data } = await axios.get(`${API_URL}/truper/${codigoABuscar}`);

      setNuevoProducto(prev => ({
        ...prev,
        nombre_producto: data.nombre,
        precio_compra: data.precio_compra,
        precio_venta: data.precio_venta,
        codigo_producto: data.codigo || prev.codigo_producto,
        codigo_barras: data.codigo_barras || prev.codigo_barras,
        // Seleccionamos Sunego automáticamente
        id_distribuidor: distribuidores.find(d => d.nombre_distribuidor.toLowerCase().includes('sunego'))?.id_distribuidor || null
      }));

      // 🔥 MAGIA: Autoseleccionar la Categoría en el Select
      if (data.id_categoria_sugerida) {
        setCategoriaRelacionSeleccionada(data.id_categoria_sugerida);
      }

      Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '¡Categoría y datos cargados!', showConfirmButton: false, timer: 2000 });
    } catch (error) {
      Swal.fire("No encontrado", "Ese código no está en el catálogo oficial de Truper.", "info");
    }
  };
  const seleccionarFotoSugerida = async (urlFoto) => {
    try {
      Swal.fire({ title: 'Descargando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      const res = await fetch(urlFoto);
      const blob = await res.blob();
      const file = new File([blob], `${nuevoProducto.codigo_producto || nuevoProducto.codigo_barras}.jpg`, { type: 'image/jpeg' });

      setFotoSeleccionada(file);
      setFotosSugeridas([]);
      Swal.fire("¡Foto Lista!", "La foto se ha seleccionado correctamente y está lista para guardar.", "success");
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "No se pudo procesar la foto, intenta subirla manual.", "error");
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const valor = name === "id_distribuidor" ? Number(value) : value;

    setNuevoProducto(prev => ({ ...prev, [name]: valor }));

    if (["nombre_producto", "descripcion", "codigo_barras", "codigo_producto"].includes(name)) {
      setBusqueda({ campo: name, valor });
      filtrarProductos(name, valor);
    }
  };

  const handleFotoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFotoSeleccionada(e.target.files[0]);
    }
  };

  const handleGaleriaChange = (e) => {
    if (e.target.files) {
      const archivos = Array.from(e.target.files);
      setNuevasFotosGaleria(archivos);
      const urls = archivos.map(archivo => URL.createObjectURL(archivo));
      setPrevisualizacionesNuevas(urls);
    }
  };

  const handleBorrarFoto = async (id_galeria) => {
    const confirmar = await Swal.fire({
      title: '¿Borrar foto de la galería?',
      text: "Se eliminará permanentemente.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, borrar',
      cancelButtonText: 'Cancelar'
    });

    if (confirmar.isConfirmed) {
      try {
        await axios.delete(`${API_URL}/galeria/${id_galeria}`);
        setGaleriaActual(galeriaActual.filter(foto => foto.id_galeria !== id_galeria));
        Swal.fire('¡Borrada!', 'La foto ha sido eliminada.', 'success');
      } catch (error) {
        console.error(error);
        Swal.fire('Error', 'No se pudo borrar la foto.', 'error');
      }
    }
  };

  const filtrarProductos = useMemo(() =>
    debounce(async (campo, valor) => {
      setSeBusco(true);
      setEstaFiltrado(true);
      const resultados = await buscarProductoEnBackend(valor);
      setProductos(resultados);
    }, 300), []);

  const handleAddConversion = () => {
    setConversiones(prev => [...prev, { nombre_presentacion: "", factor: "", precio_venta: "" }]);
  };

  const handleChangeConversion = (index, field, value) => {
    const actualizadas = [...conversiones];
    actualizadas[index][field] = value;
    setConversiones(actualizadas);
  };

  const handleRemoveConversion = (index) => {
    setConversiones(prev => prev.filter((_, i) => i !== index));
  };

  const handleEdit = async (producto) => {
    setProductoEditando(producto);
    try {
      const idParaBuscar = producto.id_producto || producto.id;
      const response = await axios.get(`${API_URL}/${idParaBuscar}/galeria`);
      setGaleriaActual(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error cargando la galería", error);
      setGaleriaActual([]);
    }
  };

  const handleDelete = async (id) => {
    const confirm = await Swal.fire({
      title: "¿Estás seguro?", text: "No podrás revertir esto", icon: "warning",
      showCancelButton: true, confirmButtonText: "Sí, eliminar", cancelButtonText: "Cancelar"
    });

    if (!confirm.isConfirmed) return;

    try {
      await axios.delete(`${API_URL}/${id}`);
      fetchProductos();
      Swal.fire("Eliminado", "Producto eliminado", "success");
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "No se pudo eliminar", "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!categoriaRelacionSeleccionada || !nuevoProducto.nombre_producto || !nuevoProducto.precio_compra || !nuevoProducto.precio_venta) {
      return Swal.fire("Campos faltantes", "Completa los campos obligatorios", "warning");
    }

    const codigoBarrasDuplicado = productos.some(p =>
      p.codigo_barras === nuevoProducto.codigo_barras &&
      (!productoEditando || p.id_producto !== productoEditando.id_producto)
    );

    if (codigoBarrasDuplicado) {
      return Swal.fire("Código duplicado", "Ya existe un producto con ese código", "error");
    }

    const formData = new FormData();
    formData.append("nombre_producto", nuevoProducto.nombre_producto);
    formData.append("descripcion", nuevoProducto.descripcion || "");
    formData.append("precio_compra", nuevoProducto.precio_compra);
    formData.append("precio_venta", nuevoProducto.precio_venta);
    formData.append("codigo_barras", nuevoProducto.codigo_barras || "");
    formData.append("codigo_producto", nuevoProducto.codigo_producto || "");
    formData.append("stock", nuevoProducto.stock || 0);
    formData.append("stock_minimo", nuevoProducto.stock_minimo || 0);
    formData.append("id_categorias_relaciones", categoriaRelacionSeleccionada);

    // 👇 LA SEGUNDA CORRECCIÓN (Envío Limpio)
    const estaEnPromocion = !!nuevoProducto.es_promocion;
    formData.append("es_promocion", estaEnPromocion ? "1" : "0");
    formData.append("precio_oferta", estaEnPromocion ? (nuevoProducto.precio_oferta || "") : "");

    if (nuevoProducto.id_distribuidor) formData.append("id_distribuidor", nuevoProducto.id_distribuidor);
    if (fotoSeleccionada) formData.append("imagen", fotoSeleccionada);

    const conversionesValidas = conversiones.filter(c => c.nombre_presentacion && c.factor && c.precio_venta)
      .map(c => ({ nombre_presentacion: c.nombre_presentacion, factor: parseFloat(c.factor), precio_venta: parseFloat(c.precio_venta) }));
    formData.append("conversiones", JSON.stringify(conversionesValidas));

    try {
      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      let idProductoActual = null;

      if (productoEditando) {
        await axios.put(`${API_URL}/${productoEditando.id_producto}`, formData, config);
        idProductoActual = productoEditando.id_producto;
        Swal.fire("Actualizado", "Producto actualizado correctamente", "success");
      } else {
        const respuesta = await axios.post(API_URL, formData, config);
        idProductoActual = respuesta.data.id_producto || respuesta.data.id || respuesta.data.insertId;
        Swal.fire("Agregado", "Producto agregado correctamente", "success");
      }

      if (nuevasFotosGaleria.length > 0 && idProductoActual) {
        const galeriaData = new FormData();
        nuevasFotosGaleria.forEach(foto => {
          galeriaData.append('fotosGaleria', foto);
        });
        await axios.post(`${API_URL}/${idProductoActual}/galeria`, galeriaData, config);
      }

      setNuevoProducto(VALORES_INICIALES_PRODUCTO);
      setCategoriaRelacionSeleccionada("");
      setConversiones([]);
      setProductoEditando(null);
      setFotoSeleccionada(null);
      setNuevasFotosGaleria([]);
      setPrevisualizacionesNuevas([]);
      setGaleriaActual([]);

      if (fileInputRef.current) fileInputRef.current.value = "";

      if (busqueda.valor && busqueda.valor.trim() !== "") {
        const resultados = await buscarProductoEnBackend(busqueda.valor);
        setProductos(resultados);
        setEstaFiltrado(true);
      } else {
        await fetchProductos();
        setEstaFiltrado(false);
      }

    } catch (err) {
      console.error("Error al guardar:", err);
      Swal.fire("Error", "No se pudo guardar el producto", "error");
    }
  };


  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', fontFamily: "'DM Sans', 'Segoe UI', sans-serif", background: '#f0f4f8', minHeight: '100vh' }}>

      {/* ═══════════════════════════════════════════════
          ESTILOS SCOPED — Mobile-First Enterprise
      ═══════════════════════════════════════════════ */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');

        /* ── VARIABLES ── */
        :root {
          --navy:      #0f2354;
          --navy-mid:  #1e3a8a;
          --blue:      #2563eb;
          --blue-lt:   #3b82f6;
          --orange:    #f97316;
          --green:     #16a34a;
          --green-lt:  #22c55e;
          --red:       #dc2626;
          --yellow:    #ca8a04;
          --slate:     #475569;
          --muted:     #94a3b8;
          --border:    #e2e8f0;
          --surface:   #ffffff;
          --bg:        #f0f4f8;
          --radius-sm: 8px;
          --radius:    12px;
          --radius-lg: 18px;
          --shadow-sm: 0 1px 3px rgba(15,35,84,0.08);
          --shadow:    0 4px 16px rgba(15,35,84,0.10);
          --shadow-lg: 0 8px 32px rgba(15,35,84,0.14);
        }

        /* ── RESET & BASE ── */
        * { box-sizing: border-box; }

        /* ── INPUT BASE ── */
        .ep-input {
          width: 100%;
          height: 48px;
          padding: 0 14px;
          border: 1.5px solid var(--border);
          border-radius: var(--radius-sm);
          font-size: 15px;
          font-family: inherit;
          color: #1e293b;
          background: var(--surface);
          transition: border-color 0.15s, box-shadow 0.15s;
          appearance: none;
        }
        .ep-input:focus {
          outline: none;
          border-color: var(--blue-lt);
          box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
        }
        .ep-input::placeholder { color: var(--muted); }
        textarea.ep-input { height: auto; padding: 12px 14px; resize: vertical; }

        /* ── LABEL ── */
        .ep-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: var(--slate);
          text-transform: uppercase;
          letter-spacing: 0.6px;
          margin-bottom: 5px;
        }
        .ep-label-required::after {
          content: ' *';
          color: var(--red);
        }

        /* ── FIELD GROUP ── */
        .ep-field { margin-bottom: 0; }

        /* ── SECTION DIVIDER ── */
        .ep-section-title {
          font-size: 11px;
          font-weight: 800;
          color: var(--slate);
          text-transform: uppercase;
          letter-spacing: 0.8px;
          padding-bottom: 8px;
          margin: 20px 0 14px;
          border-bottom: 1.5px solid var(--border);
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .ep-section-title:first-of-type { margin-top: 0; }

        /* ── GRID ── */
        .ep-grid-2 { display: grid; grid-template-columns: 1fr; gap: 14px; }
        .ep-grid-4 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        @media (min-width: 600px) {
          .ep-grid-2 { grid-template-columns: 1fr 1fr; }
        }
        @media (min-width: 900px) {
          .ep-grid-4 { grid-template-columns: repeat(4, 1fr); }
        }

        /* ── BOTONES ── */
        .ep-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 44px;
          padding: 0 18px;
          border: none;
          border-radius: var(--radius-sm);
          font-size: 13px;
          font-weight: 700;
          font-family: inherit;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.1s, box-shadow 0.15s;
          white-space: nowrap;
          line-height: 1;
        }
        .ep-btn:active { transform: scale(0.97); }
        .ep-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .ep-btn-blue     { background: var(--blue);       color: #fff; }
        .ep-btn-blue:hover:not(:disabled) { background: var(--navy-mid); }
        .ep-btn-orange   { background: var(--orange);     color: #fff; }
        .ep-btn-orange:hover:not(:disabled) { opacity: 0.88; }
        .ep-btn-yellow   { background: #fef08a;           color: #78350f; border: 1.5px solid #fde047; }
        .ep-btn-yellow:hover:not(:disabled) { background: #fde047; }
        .ep-btn-red      { background: var(--red);        color: #fff; }
        .ep-btn-red:hover:not(:disabled) { opacity: 0.88; }
        .ep-btn-gray     { background: #e2e8f0;           color: var(--slate); }
        .ep-btn-gray:hover:not(:disabled) { background: #cbd5e1; }
        .ep-btn-ghost    { background: transparent; color: var(--blue); border: 1.5px solid var(--blue-lt); }
        .ep-btn-ghost:hover:not(:disabled) { background: #eff6ff; }

        /* GUARDAR — Botón principal grande */
        .ep-btn-save {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: 100%;
          height: 60px;
          border: none;
          border-radius: var(--radius);
          background: linear-gradient(135deg, #15803d 0%, #16a34a 60%, #22c55e 100%);
          color: #fff;
          font-size: 18px;
          font-weight: 800;
          font-family: inherit;
          cursor: pointer;
          box-shadow: 0 4px 20px rgba(22,163,74,0.35);
          transition: transform 0.12s, box-shadow 0.15s;
          letter-spacing: 0.3px;
        }
        .ep-btn-save:hover { transform: translateY(-1px); box-shadow: 0 6px 26px rgba(22,163,74,0.45); }
        .ep-btn-save:active { transform: scale(0.98); }

        /* ── TOOLBAR (barra herramientas) ── */
        .ep-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }
        .ep-toolbar .ep-btn { flex: 1 1 140px; }
        @media (min-width: 768px) {
          .ep-toolbar .ep-btn { flex: 0 0 auto; }
        }

        /* ── BANNER EDICIÓN ── */
        .ep-edit-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #fffbeb;
          border: 1.5px solid #fde68a;
          border-left: 4px solid var(--orange);
          border-radius: var(--radius-sm);
          padding: 10px 14px;
          margin-bottom: 14px;
          font-size: 13px;
          font-weight: 600;
          color: #92400e;
        }
        .ep-edit-banner strong { color: var(--navy-mid); }

        /* ── SCANNER OVERLAY ── */
        .ep-scanner-wrap {
          background: var(--surface);
          border: 1.5px solid var(--border);
          border-radius: var(--radius);
          padding: 14px;
          margin-bottom: 14px;
          box-shadow: var(--shadow-sm);
        }

        /* ── FOTO SUGERIDAS ── */
        .ep-fotos-strip {
          display: flex;
          gap: 10px;
          overflow-x: auto;
          padding-bottom: 6px;
        }
        .ep-fotos-strip img {
          flex: 0 0 auto;
          width: 88px;
          height: 88px;
          object-fit: contain;
          cursor: pointer;
          border: 2px solid var(--green-lt);
          border-radius: var(--radius-sm);
          padding: 4px;
          background: white;
          transition: transform 0.12s, box-shadow 0.12s;
        }
        .ep-fotos-strip img:hover { transform: scale(1.06); box-shadow: var(--shadow); }

        /* ── FORM CARD ── */
        .ep-form-card {
          background: var(--surface);
          border-radius: var(--radius-lg);
          padding: 20px;
          box-shadow: var(--shadow-sm);
          border: 1px solid var(--border);
          margin-bottom: 24px;
        }

        /* ── PROMO BOX ── */
        .ep-promo-toggle {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #0f2354;
          border-radius: var(--radius-sm);
          padding: 14px 16px;
          cursor: pointer;
          user-select: none;
          transition: background 0.15s;
        }
        .ep-promo-toggle:hover { background: #1e3a8a; }
        .ep-promo-toggle span { color: white; font-weight: 700; font-size: 14px; }
        .ep-promo-inner {
          background: #f8fafc;
          border: 1.5px solid var(--border);
          border-radius: 0 0 var(--radius-sm) var(--radius-sm);
          padding: 14px 16px;
        }

        /* ── CHIPS ── */
        .ep-chip {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          font-weight: 600;
          padding: 3px 9px;
          border-radius: 20px;
          white-space: nowrap;
        }
        .ep-chip-blue   { background: #eff6ff; color: #1d4ed8; }
        .ep-chip-green  { background: #f0fdf4; color: var(--green); }
        .ep-chip-red    { background: #fef2f2; color: var(--red); }
        .ep-chip-gray   { background: #f1f5f9; color: var(--slate); }
        .ep-chip-orange { background: #fff7ed; color: #c2410c; }

        /* ── PRODUCT CARD (lista) ── */
        .ep-product-card {
          display: flex;
          flex-direction: column;
          gap: 10px;
          background: var(--surface);
          border-radius: var(--radius);
          border: 1px solid var(--border);
          padding: 14px;
          margin-bottom: 10px;
          box-shadow: var(--shadow-sm);
          transition: box-shadow 0.15s, border-color 0.15s;
        }
        .ep-product-card:hover { box-shadow: var(--shadow); border-color: #bfdbfe; }

        .ep-card-top {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }
        .ep-card-img {
          flex: 0 0 64px;
          width: 64px;
          height: 64px;
          border-radius: var(--radius-sm);
          object-fit: cover;
          border: 1px solid var(--border);
          background: #f8fafc;
        }
        .ep-card-img-placeholder {
          flex: 0 0 64px;
          width: 64px;
          height: 64px;
          border-radius: var(--radius-sm);
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          color: var(--blue-lt);
        }
        .ep-card-info { flex: 1; min-width: 0; }
        .ep-card-name {
          font-weight: 800;
          font-size: 14px;
          color: #1e293b;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          margin: 0 0 3px;
          line-height: 1.35;
        }
        .ep-card-desc {
          font-size: 12px;
          color: var(--muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          margin: 0 0 6px;
        }
        .ep-card-price {
          font-size: 18px;
          font-weight: 900;
          color: var(--navy-mid);
          flex-shrink: 0;
          letter-spacing: -0.3px;
        }

        .ep-card-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
        }

        .ep-card-actions {
          display: flex;
          gap: 8px;
        }
        .ep-card-actions .ep-btn {
          flex: 1;
          height: 44px;
          font-size: 13px;
        }

        /* ── BÚSQUEDA STICKY ── */
        .ep-search-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          background: var(--surface);
          border: 1.5px solid var(--border);
          border-radius: var(--radius);
          padding: 6px 14px;
          box-shadow: var(--shadow-sm);
          margin-bottom: 12px;
        }
        .ep-search-bar input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 16px;
          font-family: inherit;
          color: #1e293b;
          background: transparent;
          height: 40px;
        }
        .ep-search-bar input::placeholder { color: var(--muted); }
        .ep-search-icon { color: var(--muted); font-size: 18px; flex-shrink: 0; }

        /* ── TABLE (desktop) ── */
        .ep-table-wrap {
          overflow-x: auto;
          border-radius: var(--radius);
          border: 1px solid var(--border);
          box-shadow: var(--shadow-sm);
        }
        .ep-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 900px;
          font-size: 13px;
        }
        .ep-table thead tr { background: var(--navy); }
        .ep-table th {
          padding: 13px 12px;
          text-align: left;
          font-size: 11px;
          font-weight: 700;
          color: rgba(255,255,255,0.85);
          white-space: nowrap;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .ep-table tbody tr:nth-child(even) { background: #f8fafc; }
        .ep-table tbody tr:hover { background: #eff6ff; }
        .ep-table td {
          padding: 11px 12px;
          border-bottom: 1px solid var(--border);
          color: #334155;
          vertical-align: middle;
        }
        .ep-table .ep-td-name { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
        .ep-table .ep-td-desc { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
        .ep-table .ep-td-price { font-weight: 800; color: var(--navy-mid); }
        .ep-table .ep-td-mono { font-family: 'Courier New', monospace; font-size: 11px; }

        /* ── GALERÍA ── */
        .ep-gallery {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
          gap: 10px;
          margin-top: 12px;
        }
        .ep-gallery-item {
          position: relative;
          border-radius: var(--radius-sm);
          overflow: hidden;
          border: 1px solid var(--border);
          height: 88px;
          background: var(--surface);
        }
        .ep-gallery-item img { width: 100%; height: 100%; object-fit: contain; }
        .ep-gallery-del {
          position: absolute;
          top: 4px; right: 4px;
          background: rgba(220,38,38,0.9);
          color: white;
          border: none;
          border-radius: 50%;
          width: 22px; height: 22px;
          font-size: 12px;
          font-weight: bold;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }

        /* ── CONVERSIONES ── */
        .ep-conv-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr auto;
          gap: 8px;
          align-items: end;
          background: #f8fafc;
          padding: 12px;
          border-radius: var(--radius-sm);
          border: 1px solid #e0f2fe;
          margin-bottom: 10px;
        }
        @media (max-width: 600px) {
          .ep-conv-row { grid-template-columns: 1fr 1fr; }
          .ep-conv-row .ep-btn-red { grid-column: 1 / -1; }
        }

        /* ── PAGINACIÓN ── */
        .ep-pagination {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          padding: 20px 0;
          flex-wrap: wrap;
        }
        .ep-page-btn {
          padding: 9px 20px;
          border-radius: var(--radius-sm);
          border: 1.5px solid var(--border);
          background: var(--surface);
          font-weight: 700;
          font-size: 13px;
          font-family: inherit;
          cursor: pointer;
          color: #334155;
          transition: background 0.15s, border-color 0.15s;
        }
        .ep-page-btn:hover:not(:disabled) { background: #eff6ff; border-color: var(--blue-lt); color: var(--blue); }
        .ep-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        /* ── RESPONSIVE VISIBILITY ── */
        .ep-mobile-only  { display: block; }
        .ep-desktop-only { display: none; }
        @media (min-width: 768px) {
          .ep-mobile-only  { display: none; }
          .ep-desktop-only { display: block; }
        }

        /* ── PÁGINA CONTENEDOR ── */
        .ep-page { padding: 14px; max-width: 1400px; margin: 0 auto; }

        /* ── HEADER DE SECCIÓN LISTA ── */
        .ep-list-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 10px;
        }
        .ep-list-title {
          margin: 0;
          font-size: 17px;
          font-weight: 900;
          color: var(--navy-mid);
          letter-spacing: -0.2px;
        }
        .ep-list-count {
          font-size: 13px;
          font-weight: 500;
          color: var(--muted);
        }

        /* ── FILE INPUT CUSTOM ── */
        .ep-file-input {
          width: 100%;
          padding: 10px 12px;
          border: 1.5px dashed var(--border);
          border-radius: var(--radius-sm);
          font-size: 13px;
          font-family: inherit;
          cursor: pointer;
          color: var(--slate);
          background: #f8fafc;
          transition: border-color 0.15s;
        }
        .ep-file-input:hover { border-color: var(--blue-lt); }

        /* ── STICKY SAVE FOOTER ── */
        .ep-sticky-save {
          position: sticky;
          bottom: 0;
          z-index: 40;
          background: linear-gradient(to top, #0f2354 55%, transparent);
          padding: 12px 0 4px;
          margin-top: 8px;
        }
      `}</style>

      <div className="ep-page">

        {/* ═══════════════════════════════════════════════
            TÍTULO DE PÁGINA
        ═══════════════════════════════════════════════ */}
        <div style={{ marginBottom: 18 }}>
          <h2 style={{
            margin: 0,
            fontSize: 'clamp(20px,4vw,26px)',
            fontWeight: 900,
            color: '#0f2354',
            letterSpacing: '-0.4px',
          }}>
            📦 Gestión de Productos
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Administra el catálogo, precios, stock e imágenes
          </p>
        </div>

        {/* ═══════════════════════════════════════════════
            FORMULARIO
        ═══════════════════════════════════════════════ */}
        <form onSubmit={handleSubmit}>

          {/* ── Banner modo edición ─────────────────────── */}
          {productoEditando && (
            <div className="ep-edit-banner">
              ✏️ Editando:&nbsp;<strong>{productoEditando.nombre_producto}</strong>
              &nbsp;·&nbsp; ID {productoEditando.id_producto}
            </div>
          )}

          {/* ── Barra de herramientas ───────────────────── */}
          <div className="ep-toolbar">
            <button
              type="button"
              className="ep-btn ep-btn-blue"
              onClick={() => setEscanerActivo(!escanerActivo)}
            >
              <FaBarcode /> {escanerActivo ? "Cerrar Escáner" : "Escanear Código"}
            </button>
            <button
              type="button"
              className="ep-btn ep-btn-orange"
              onClick={autocompletarDesdeTruper}
            >
              <FaSearch /> Autocompletar Truper
            </button>
            <button
              type="button"
              className="ep-btn ep-btn-yellow"
              onClick={buscarFotoEnML}
              disabled={buscandoFoto}
            >
              <FaCamera /> {buscandoFoto ? "Buscando…" : "Buscar foto ML"}
            </button>
            {productoEditando && (
              <button
                type="button"
                className="ep-btn ep-btn-gray"
                onClick={() => {
                  setProductoEditando(null);
                  setNuevoProducto(VALORES_INICIALES_PRODUCTO);
                  setCategoriaRelacionSeleccionada("");
                  setConversiones([]);
                  setFotoSeleccionada(null);
                  setNuevasFotosGaleria([]);
                  setPrevisualizacionesNuevas([]);
                  setGaleriaActual([]);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              >
                <FaTimes /> Cancelar edición
              </button>
            )}
          </div>

          {/* ── Escáner ─────────────────────────────────── */}
          {escanerActivo && (
            <div className="ep-scanner-wrap">
              <div id="lector-barras-productos" style={{ width: '100%', margin: '0 auto' }} />
            </div>
          )}

          {/* ── Fotos sugeridas ML ──────────────────────── */}
          {fotosSugeridas.length > 0 && (
            <div className="ep-form-card" style={{ marginBottom: 14 }}>
              <p style={{ margin: '0 0 10px', fontWeight: 700, color: '#334155', fontSize: 13 }}>
                📷 Selecciona una foto de Mercado Libre:
              </p>
              <div className="ep-fotos-strip">
                {fotosSugeridas.map((url, i) => (
                  <img key={i} src={url} alt="Sugerencia ML" onClick={() => seleccionarFotoSugerida(url)} />
                ))}
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════
              FORMULARIO PLANO (sin acordeones)
          ═══════════════════════════════════════════════ */}
          <div className="ep-form-card">

            {/* — SECCIÓN 1: Identificación — */}
            <div className="ep-section-title">
              🏷️ Identificación del Producto
            </div>
            <div className="ep-grid-4">
              <div className="ep-field">
                <label className="ep-label">Código de Barras</label>
                <Input
                  type="text"
                  name="codigo_barras"
                  value={nuevoProducto.codigo_barras}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="Ej: 7501031311309"
                />
              </div>
              <div className="ep-field">
                <label className="ep-label">Código de Producto</label>
                <Input
                  type="text"
                  name="codigo_producto"
                  value={nuevoProducto.codigo_producto}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="Ej: 14500"
                />
              </div>
              <div className="ep-field">
                <label className="ep-label ep-label-required">Nombre del Producto</label>
                <Input
                  type="text"
                  name="nombre_producto"
                  value={nuevoProducto.nombre_producto}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="Nombre visible en el catálogo"
                />
              </div>
              <div className="ep-field">
                <label className="ep-label">Descripción</label>
                <Input
                  type="text"
                  name="descripcion"
                  value={nuevoProducto.descripcion}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="Descripción corta (opcional)"
                />
              </div>
            </div>

            {/* — SECCIÓN 2: Precios y Stock — */}
            <div className="ep-section-title">
              💲 Precios y Stock
            </div>
            <div className="ep-grid-4">
              <div className="ep-field">
                <label className="ep-label ep-label-required">Precio Compra</label>
                <Input
                  type="number"
                  name="precio_compra"
                  value={nuevoProducto.precio_compra}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="0.00"
                />
              </div>
              <div className="ep-field">
                <label className="ep-label ep-label-required">Precio Venta</label>
                <Input
                  type="number"
                  name="precio_venta"
                  value={nuevoProducto.precio_venta}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="0.00"
                />
              </div>
              <div className="ep-field">
                <label className="ep-label">Stock Actual</label>
                <Input
                  type="number"
                  name="stock"
                  value={nuevoProducto.stock}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="0"
                />
              </div>
              <div className="ep-field">
                <label className="ep-label">Stock Mínimo</label>
                <Input
                  type="number"
                  name="stock_minimo"
                  value={nuevoProducto.stock_minimo}
                  onChange={handleChange}
                  label=""
                  className="ep-input"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Promo toggle — PLANO, sin acordeón */}
            <div style={{ marginTop: 14 }}>
              <div
                className="ep-promo-toggle"
                style={{ borderBottom: nuevoProducto.es_promocion ? 'none' : undefined, borderRadius: nuevoProducto.es_promocion ? '8px 8px 0 0' : undefined }}
              >
                <input
                  type="checkbox"
                  name="es_promocion"
                  checked={!!nuevoProducto.es_promocion}
                  onChange={(e) => setNuevoProducto({ ...nuevoProducto, es_promocion: e.target.checked })}
                  style={{ width: 20, height: 20, cursor: 'pointer', accentColor: '#f97316' }}
                />
                <span>{nuevoProducto.es_promocion ? "🔥 ¡Producto en Oferta activada!" : "Activar Oferta / Promoción"}</span>
              </div>
              {nuevoProducto.es_promocion && (
                <div className="ep-promo-inner">
                  <div className="ep-grid-2">
                    <div className="ep-field">
                      <label className="ep-label ep-label-required">Precio de Oferta ($)</label>
                      <Input
                        type="number"
                        name="precio_oferta"
                        value={nuevoProducto.precio_oferta || ''}
                        onChange={handleChange}
                        label=""
                        className="ep-input"
                        placeholder="0.00"
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 6 }}>
                      <span style={{ fontSize: 12, color: '#64748b', fontWeight: 700 }}>
                        Precio normal actual: <span style={{ color: '#1e3a8a' }}>${nuevoProducto.precio_venta}</span>
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* — SECCIÓN 3: Clasificación — */}
            <div className="ep-section-title">
              🏭 Clasificación
            </div>
            <div className="ep-grid-2">
              <div className="ep-field">
                <label className="ep-label">Distribuidor</label>
                <Select
                  options={opcionesDistribuidores}
                  value={nuevoProducto.id_distribuidor
                    ? { value: nuevoProducto.id_distribuidor, label: distribuidores.find((d) => d.id_distribuidor === nuevoProducto.id_distribuidor)?.nombre_distribuidor || "" }
                    : null}
                  onChange={(selected) => setNuevoProducto((prev) => ({ ...prev, id_distribuidor: selected ? selected.value : null }))}
                  placeholder="Seleccionar distribuidor"
                  isClearable
                  menuPortalTarget={document.body}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    control: (base) => ({ ...base, minHeight: 48, borderRadius: 8, borderColor: '#e2e8f0', boxShadow: 'none', fontFamily: 'inherit', fontSize: 15 }),
                    placeholder: (base) => ({ ...base, color: '#94a3b8' }),
                  }}
                />
              </div>
              <div className="ep-field">
                <label className="ep-label ep-label-required">Categoría</label>
                <Select
                  options={opcionesCategorias}
                  value={opcionesCategorias.find((opt) => opt.value === categoriaRelacionSeleccionada) || null}
                  onChange={(selected) => setCategoriaRelacionSeleccionada(selected ? selected.value : "")}
                  placeholder="Seleccionar categoría"
                  isClearable
                  menuPortalTarget={document.body}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    control: (base) => ({ ...base, minHeight: 48, borderRadius: 8, borderColor: '#e2e8f0', boxShadow: 'none', fontFamily: 'inherit', fontSize: 15 }),
                    placeholder: (base) => ({ ...base, color: '#94a3b8' }),
                  }}
                />
              </div>
            </div>

            {/* — SECCIÓN 4: Foto Principal — */}
            <div className="ep-section-title">
              📷 Foto Principal
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleFotoChange}
              ref={fileInputRef}
              className="ep-file-input"
            />
            {productoEditando && productoEditando.imagen && !fotoSeleccionada && (
              <small style={{ color: '#16a34a', marginTop: 6, display: 'block', wordBreak: 'break-all', fontSize: 12 }}>
                ✅ Imagen actual: {productoEditando.imagen}
              </small>
            )}
            {fotoSeleccionada && (
              <small style={{ color: '#2563eb', marginTop: 6, display: 'block', fontSize: 12 }}>
                📎 Nueva imagen lista: {fotoSeleccionada.name}
              </small>
            )}

            {/* — SECCIÓN 5: Galería — */}
            <div className="ep-section-title">
              🖼️ Galería Adicional
            </div>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleGaleriaChange}
              className="ep-file-input"
            />
            <div className="ep-gallery">
              {productoEditando && galeriaActual.length === 0 && previsualizacionesNuevas.length === 0 && (
                <p style={{ color: '#94a3b8', fontStyle: 'italic', gridColumn: '1 / -1', margin: 0, fontSize: 12 }}>
                  Este producto aún no tiene fotos en su galería.
                </p>
              )}
              {productoEditando && galeriaActual.map((foto) => (
                <div key={foto.id_galeria} className="ep-gallery-item">
                  <img src={`${BASE_URL}/uploads/productos/${foto.nombre_archivo}`} alt="Galería" />
                  <button
                    type="button"
                    className="ep-gallery-del"
                    onClick={() => handleBorrarFoto(foto.id_galeria)}
                    title="Borrar foto"
                  >✕</button>
                </div>
              ))}
              {previsualizacionesNuevas.map((url, index) => (
                <div key={index} className="ep-gallery-item" style={{ border: '2px solid #4ade80' }}>
                  <img src={url} alt="Nueva" />
                </div>
              ))}
            </div>

            {/* — SECCIÓN 6: Conversiones — */}
            <div className="ep-section-title">
              ⚖️ Conversiones de Unidad
              <span style={{ fontWeight: 400, fontSize: 11, color: '#94a3b8', textTransform: 'none', letterSpacing: 0, marginLeft: 4 }}>
                (opcional)
              </span>
            </div>

            {conversiones.length === 0 && (
              <p style={{ color: '#94a3b8', fontSize: 12, fontStyle: 'italic', margin: '0 0 12px' }}>
                Agrega presentaciones como Caja, Kilo, Litro, etc.
              </p>
            )}

            {conversiones.map((conv, index) => (
              <div key={index} className="ep-conv-row">
                <div>
                  <label className="ep-label">Presentación</label>
                  <input
                    type="text"
                    list="opciones-presentacion"
                    placeholder="Escribe o selecciona (Ej: 1/4)"
                    value={conv.nombre_presentacion}
                    onChange={(e) => handleChangeConversion(index, "nombre_presentacion", e.target.value)}
                    className="ep-input"
                  />
                  <datalist id="opciones-presentacion">
                    {["Caja", "Bolsa", "Paquete", "Kilo", "Metro", "Litro", "Medio Litro", "Mililitro", "Gramo", "Precio", "1/2", "1/4"].map(p => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="ep-label">Factor (ej: 12)</label>
                  <input
                    type="number"
                    placeholder="ej: 12"
                    value={conv.factor}
                    onChange={(e) => handleChangeConversion(index, "factor", e.target.value)}
                    className="ep-input"
                  />
                </div>
                <div>
                  <label className="ep-label">Precio ($)</label>
                  <input
                    type="number"
                    placeholder="ej: 150"
                    value={conv.precio_venta}
                    onChange={(e) => handleChangeConversion(index, "precio_venta", e.target.value)}
                    className="ep-input"
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button
                    type="button"
                    className="ep-btn ep-btn-red"
                    onClick={() => handleRemoveConversion(index)}
                    style={{ height: 44, padding: '0 14px' }}
                  >
                    <FaTimes /> Quitar
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              className="ep-btn ep-btn-ghost"
              onClick={handleAddConversion}
              style={{ marginBottom: 24 }}
            >
              <Plus size={15} /> Agregar conversión
            </button>


          </div>

          {/* ── BOTÓN GUARDAR STICKY (móvil, al hacer scroll) ── */}
          <div className="ep-sticky-save">
            <button type="submit" className="ep-btn-save" style={{ borderRadius: 12 }}>
              {productoEditando
                ? <><Save size={18} /> Actualizar Producto</>
                : <><Plus size={18} /> Guardar Producto</>}
            </button>
          </div>

        </form>

        {/* ═══════════════════════════════════════════════
            LISTA DE PRODUCTOS
        ═══════════════════════════════════════════════ */}
        <div style={{ marginTop: 10 }}>

          {/* — Header + buscador ─ */}
          <div className="ep-list-header">
            <h3 className="ep-list-title">
              📋 Productos&nbsp;
              <span className="ep-list-count">({total} total)</span>
            </h3>
            {estaFiltrado && (
              <button
                className="ep-btn ep-btn-gray"
                style={{ fontSize: 12, padding: '8px 14px', height: 36 }}
                onClick={() => { fetchProductos(); setSeBusco(false); }}
              >
                ✕ Limpiar filtro
              </button>
            )}
          </div>

          {/* ── MÓVIL: Cards ─────────────────────────────── */}
          <div className="ep-mobile-only" style={{ paddingBottom: 80 }}>
            {productos.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8', fontSize: 14 }}>
                No se encontraron productos.
              </div>
            ) : (
              productos.map((producto) => (
                <div key={producto.id_producto} className="ep-product-card">
                  {/* Top: imagen + info + precio */}
                  <div className="ep-card-top">
                    {producto.imagen
                      ? <img
                        src={`${BASE_URL}/uploads/productos/${producto.imagen}`}
                        alt={producto.nombre_producto}
                        className="ep-card-img"
                      />
                      : <div className="ep-card-img-placeholder"><ImageIcon size={26} /></div>
                    }
                    <div className="ep-card-info">
                      <p className="ep-card-name">{producto.nombre_producto}</p>
                      {producto.descripcion && (
                        <p className="ep-card-desc">{producto.descripcion}</p>
                      )}
                      <div className="ep-card-chips">
                        <span className="ep-chip ep-chip-gray">ID: {producto.id_producto}</span>
                        {producto.codigo_barras && <span className="ep-chip ep-chip-blue">🔢 {producto.codigo_barras}</span>}
                        {producto.nombre_categoria && <span className="ep-chip ep-chip-gray">📂 {producto.nombre_categoria}</span>}
                        {producto.nombre_distribuidor && <span className="ep-chip ep-chip-gray">🚚 {producto.nombre_distribuidor}</span>}
                        <span className={`ep-chip ${producto.stock > (producto.stock_minimo || 0) ? 'ep-chip-green' : 'ep-chip-red'}`}>
                          Stock: {producto.stock}
                        </span>
                        <span className="ep-chip ep-chip-orange">Compra: ${producto.precio_compra}</span>
                      </div>
                    </div>
                    <span className="ep-card-price">${producto.precio_venta}</span>
                  </div>

                  {/* Acciones */}
                  <div className="ep-card-actions">
                    <button
                      className="ep-btn ep-btn-blue"
                      onClick={() => handleEdit(producto)}
                    >
                      ✏️ Editar
                    </button>
                    <button
                      className="ep-btn ep-btn-red"
                      onClick={() => handleDelete(producto.id_producto)}
                    >
                      🗑️ Borrar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ── DESKTOP: Tabla ─────────────────────────────── */}
          <div className="ep-desktop-only">
            <div className="ep-table-wrap">
              <table className="ep-table">
                <thead>
                  <tr>
                    <th><FaHashtag /> ID</th>
                    <th><FaTag /> Nombre</th>
                    <th><FaAlignLeft /> Descripción</th>
                    <th><FaDollarSign /> Compra</th>
                    <th><FaHandHoldingUsd /> Venta</th>
                    <th><FaBarcode /> Cód. Barras</th>
                    <th><FaQrcode /> Cód. Prod.</th>
                    <th><FaIndustry /> Categoría</th>
                    <th><FaTruck /> Dist.</th>
                    <th><FaBoxes /> Stock</th>
                    <th><FaCogs /> Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.length > 0 ? (
                    productos.map((producto) => (
                      <tr key={producto.id_producto}>
                        <td style={{ fontWeight: 700, color: '#475569' }}>{producto.id_producto}</td>
                        <td className="ep-td-name">{producto.nombre_producto}</td>
                        <td className="ep-td-desc">{producto.descripcion}</td>
                        <td>${producto.precio_compra}</td>
                        <td className="ep-td-price">${producto.precio_venta}</td>
                        <td className="ep-td-mono">{producto.codigo_barras}</td>
                        <td className="ep-td-mono">{producto.codigo_producto}</td>
                        <td>{producto.nombre_categoria}</td>
                        <td>{producto.nombre_distribuidor}</td>
                        <td>
                          <span className={`ep-chip ${producto.stock > (producto.stock_minimo || 0) ? 'ep-chip-green' : 'ep-chip-red'}`}>
                            {producto.stock}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="ep-btn ep-btn-blue"
                              style={{ fontSize: 12, padding: '0 12px', height: 36 }}
                              onClick={() => handleEdit(producto)}
                            >
                              ✏️ Editar
                            </button>
                            <button
                              className="ep-btn ep-btn-red"
                              style={{ fontSize: 12, padding: '0 12px', height: 36 }}
                              onClick={() => handleDelete(producto.id_producto)}
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>
                        No se encontraron productos.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Paginación ────────────────────────────────── */}
          {totalPaginas > 1 && (
            <div className="ep-pagination">
              <button
                className="ep-page-btn"
                disabled={paginaActual === 1}
                onClick={() => cambiarPagina(paginaActual - 1)}
              >
                ← Anterior
              </button>
              <span style={{ fontWeight: 700, color: '#334155', fontSize: 13 }}>
                Página {paginaActual} de {totalPaginas}
              </span>
              <button
                className="ep-page-btn"
                disabled={paginaActual === totalPaginas}
                onClick={() => cambiarPagina(paginaActual + 1)}
              >
                Siguiente →
              </button>
            </div>
          )}

        </div>{/* /lista */}
      </div>{/* /ep-page */}
    </div>
  );
}

export default Productos; 