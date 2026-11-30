type Fila = { id: string; folio: string; cliente: string; fecha: string; estado: string; unidades: number; total: number; pagado: number; costo: number; utilidad: number; saldo: number };

// Lista de Traspasos. En celular hoy se desborda a la derecha.
export function ListaTraspasos({ filas }: { filas: Fila[] }) {
  return (
    <table className="w-full text-sm">
      <thead><tr><th>Folio</th><th>Cliente</th><th>Fecha</th><th>Estado</th><th>Unidades</th><th>Total</th><th>Pagado</th><th>Costo</th><th>Utilidad</th><th>Saldo</th></tr></thead>
      <tbody>{filas.map(f => (
        <tr key={f.id}><td>{f.folio}</td><td>{f.cliente}</td><td>{f.fecha}</td><td>{f.estado}</td><td>{f.unidades}</td><td>{f.total}</td><td>{f.pagado}</td><td>{f.costo}</td><td>{f.utilidad}</td><td>{f.saldo}</td></tr>
      ))}</tbody>
    </table>
  );
}
