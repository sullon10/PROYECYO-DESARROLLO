import { useEffect, useState } from 'react';
import { obtenerHistorialPedidos } from '../../services/api';

function dinero(valor) {
  return `S/ ${Number(valor || 0).toFixed(2)}`;
}

export default function HistorialPedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    obtenerHistorialPedidos()
      .then(setPedidos)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <p>Cargando historial de pedidos...</p>;
  if (error) return <div className="alert alert-danger">{error}</div>;

  return (
    <section>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <span className="text-muted small">ADMINISTRACIÓN</span>
          <h2 className="mb-0">Historial de pedidos</h2>
        </div>
        <span className="badge text-bg-light">{pedidos.length} registros</span>
      </div>
      {pedidos.length === 0 ? (
        <p className="text-muted">Todavía no hay pedidos registrados.</p>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Total</th></tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => (
                <tr key={pedido.id}>
                  <td>{pedido.fecha ? new Date(pedido.fecha).toLocaleString('es-PE') : '-'}</td>
                  <td>#{pedido.clienteId || '-'}</td>
                  <td>{pedido.items?.length || 0}</td>
                  <td>{dinero(pedido.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
