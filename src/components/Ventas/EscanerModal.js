import React, { useEffect } from "react";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { FaTimes } from "react-icons/fa";
import { TENANT } from "../../config/tenant";

const reproducirBeep = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AudioContext();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = "sine";
        oscillator.frequency.value = 880;
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        oscillator.start();
        setTimeout(() => oscillator.stop(), 150);
    } catch (error) {
        console.warn("El navegador no puede reproducir el bip", error);
    }
};

export const EscanerModal = ({ setEscanerActivo, setCodigoEscaneado }) => {
    useEffect(() => {
        const scanner = new Html5QrcodeScanner("lector-barras", {
            qrbox: { width: 300, height: 120 },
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
            scanner.clear().catch(error => console.error("Fallo al limpiar el escáner", error));
        };
    }, [setEscanerActivo, setCodigoEscaneado]);

    return (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.92)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 16 }}>
            <h3 style={{ color: '#fff', margin: 0, fontSize: 18 }}>Apunta al código de barras</h3>
            <div id="lector-barras" style={{ width: '100%', maxWidth: 360, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' }} />
            <button onClick={() => setEscanerActivo(false)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 28px', backgroundColor: TENANT.colores.peligro, color: '#fff', border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>
                <FaTimes /> Cancelar
            </button>
        </div>
    );
};