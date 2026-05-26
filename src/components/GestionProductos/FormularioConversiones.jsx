// src/components/Productos/FormularioConversiones.jsx
import React from "react";
import Button from "../Button/Button";
import styles from "./Productos.module.css";
import { Plus, Save } from "lucide-react";
import Input from "../Input/Input";
const FormularioConversiones = ({
    conversiones,
    handleAddConversion,
    handleChangeConversion,
    handleRemoveConversion,
    handleSubmit,
    productoEditando,
}) => {
    return (

        <form onSubmit={handleSubmit} className={styles["form-grid"]}>

            <h3 style={{ gridColumn: "1 / -1" }}>Conversiones de unidad (opcional)</h3>
            {conversiones.map((conv, index) => (
                <div key={index} className={styles["conversion-row"]}>
                    <select
                        value={conv.nombre_presentacion}
                        onChange={(e) =>
                            handleChangeConversion(index, "nombre_presentacion", e.target.value)
                        }
                    >
                        <option value="">Presentación</option>
                        <option value="bolsa">Bolsa</option>
                        <option value="precio">Precio</option>
                        <option value="gramos">Gramos</option>
                        <option value="kilo">Kilo</option>
                        <option value="centimetros">Centímetros</option>
                        <option value="metro">Metro</option>
                        <option value="medio">Medio Kilo</option>
                        <option value="cuarto">Cuarto Kilo</option>
                        <option value="paquete">Paquete</option>
                        <option value="litro">Litro</option>
                        <option value="mililitro">Mililitro</option>
                        <option value="sin Baston">Sin Bastón</option>
                    </select>

                    <input
                        type="number"
                        placeholder="Factor (ej: 100 piezas)"
                        value={conv.factor}
                        onChange={(e) =>
                            handleChangeConversion(index, "factor", e.target.value)
                        }
                    />

                    <input
                        type="number"
                        placeholder="Precio de venta"
                        value={conv.precio_venta}
                        onChange={(e) =>
                            handleChangeConversion(index, "precio_venta", e.target.value)
                        }
                    />

                    <Button type="button" onClick={() => handleRemoveConversion(index)}>
                        Eliminar
                    </Button>
                </div>
            ))}

            <Button type="button" onClick={handleAddConversion}>
                Agregar conversión
            </Button>
            <Button
                type="submit"
                icon={productoEditando ? Save : Plus}
                className={styles["boton-agregar"]}
            >
                {productoEditando ? "Actualizar Producto" : "Agregar Producto"}
            </Button>

        </form>
    );
};

export default FormularioConversiones;
