// Cobro de una cuenta. Usado por la pantalla de caja.
const TASA_IVA = 0.15;

function calcularIva(subtotal) {
  return Math.round(subtotal * TASA_IVA * 100) / 100;
}

function cobrar(monto, metodo) {
  if (typeof monto !== "number" || Number.isNaN(monto)) throw new Error("Monto inválido");
  if (monto <= 0) throw new Error("El monto debe ser mayor a cero");
  if (!["efectivo", "tarjeta", "transferencia"].includes(metodo)) throw new Error("Método no permitido");
  return { monto, metodo, iva: calcularIva(monto) };
}

module.exports = { cobrar, calcularIva, TASA_IVA };
