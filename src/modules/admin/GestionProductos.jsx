
import { useState, useEffect } from 'react';
import {
  obtenerProductosAdmin,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} from '../../services/api';

const SERVIDOR_URL = 'http://localhost:3001';
const LIMITE_STOCK_BAJO = 5;

const obtenerUrlImagen = (imagen) => {
  if (!imagen) return '';
  if (imagen.startsWith('http')) return imagen;
  return `${SERVIDOR_URL}${imagen}`;
};

export default function GestionProductos() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);

  const [formData, setFormData] = useState({
    nombre: '',
    precio: '',
    stock: '',
    categoria: ''
  });

  const [imagenArchivo, setImagenArchivo] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState('');

  useEffect(() => {
    cargarProductos();
  }, []);

  useEffect(() => {
    return () => {
      if (vistaPrevia.startsWith('blob:')) {
        URL.revokeObjectURL(vistaPrevia);
      }
    };
  }, [vistaPrevia]);

  const cargarProductos = async () => {
    try {
      setCargando(true);
      const data = await obtenerProductosAdmin();
      setProductos(data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      precio: '',
      stock: '',
      categoria: ''
    });

    setImagenArchivo(null);
    setVistaPrevia('');
    setEditandoId(null);
    setShowForm(false);
  };

  const manejarImagen = (e) => {
    const archivo = e.target.files[0];

    if (!archivo) return;

    const tiposPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!tiposPermitidos.includes(archivo.type)) {
      setError('Selecciona una imagen JPG, PNG o WEBP.');
      e.target.value = '';
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setError('La imagen no puede superar los 5 MB.');
      e.target.value = '';
      return;
    }

    setError('');
    setImagenArchivo(archivo);
    setVistaPrevia(URL.createObjectURL(archivo));
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const datos = new FormData();

      datos.append('nombre', formData.nombre);
      datos.append('precio', formData.precio);
      datos.append('stock', formData.stock);
      datos.append('categoria', formData.categoria);

      if (imagenArchivo) {
        datos.append('imagen', imagenArchivo);
      }

      if (editandoId) {
        await actualizarProducto(editandoId, datos);
      } else {
        await crearProducto(datos);
      }

      resetForm();
      await cargarProductos();
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarEditar = (producto) => {
    setFormData({
      nombre: producto.nombre,
      precio: producto.precio,
      stock: producto.stock,
      categoria: producto.categoria
    });

    setImagenArchivo(null);
    setVistaPrevia(obtenerUrlImagen(producto.imagen));
    setEditandoId(producto.id);
    setShowForm(true);
    setError('');
  };

  const manejarEliminar = async (id) => {
    if (confirm('¿Eliminar este producto?')) {
      try {
        await eliminarProducto(id);
        await cargarProductos();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const abrirNuevoProducto = () => {
    if (showForm && !editandoId) {
      resetForm();
      return;
    }

    setFormData({
      nombre: '',
      precio: '',
      stock: '',
      categoria: ''
    });

    setImagenArchivo(null);
    setVistaPrevia('');
    setEditandoId(null);
    setShowForm(true);
    setError('');
  };

  // Clasificación automática del inventario
  const obtenerEstadoStock = (stock) => {
    const cantidad = Number(stock) || 0;

    if (cantidad <= 0) {
      return {
        texto: 'Agotado',
        clase: 'bg-danger',
        fila: 'table-danger'
      };
    }

    if (cantidad <= LIMITE_STOCK_BAJO) {
      return {
        texto: 'Stock bajo',
        clase: 'bg-warning text-dark',
        fila: 'table-warning'
      };
    }

    return {
      texto: 'Disponible',
      clase: 'bg-success',
        fila: ''
    };
  };

  // Resumen de inventario
  const productosAgotados = productos.filter(
    p => Number(p.stock) <= 0
  );

  const productosBajoStock = productos.filter(
    p => Number(p.stock) > 0 &&
         Number(p.stock) <= LIMITE_STOCK_BAJO
  );

  const categorias = [
    ...new Set(productos.map(p => p.categoria))
  ];

  if (cargando) {
    return (
      <div className="spinner-border" role="status">
        <span className="visually-hidden">Cargando...</span>
      </div>
    );
  }

  return (
    <div>
      {/* Encabezado */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3>Gestión de Productos</h3>

        <button
          className="btn btn-success"
          onClick={abrirNuevoProducto}
        >
          <i className="bi bi-plus-circle me-2"></i>
          {showForm && !editandoId ? 'Cancelar' : 'Nuevo Producto'}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {/* Resumen de inventario */}
      <div className="row mb-4">
        <div className="col-md-4 mb-3">
          <div className="card shadow-sm border-primary h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted">Total de productos</h6>
                  <h2 className="text-primary mb-0">
                    {productos.length}
                  </h2>
                </div>
                <i className="bi bi-box-seam fs-1 text-primary"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4 mb-3">
          <div className="card shadow-sm border-warning h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted">Stock bajo</h6>
                  <h2 className="text-warning mb-0">
                    {productosBajoStock.length}
                  </h2>
                </div>
                <i className="bi bi-exclamation-triangle fs-1 text-warning"></i>
              </div>
              <small className="text-muted">
                Entre 1 y {LIMITE_STOCK_BAJO} unidades
              </small>
            </div>
          </div>
        </div>

        <div className="col-md-4 mb-3">
          <div className="card shadow-sm border-danger h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted">Productos agotados</h6>
                  <h2 className="text-danger mb-0">
                    {productosAgotados.length}
                  </h2>
                </div>
                <i className="bi bi-x-circle fs-1 text-danger"></i>
              </div>
              <small className="text-muted">
                Productos sin unidades disponibles
              </small>
            </div>
          </div>
        </div>
      </div>

      {/* Alertas de inventario */}
      {productosAgotados.length > 0 && (
        <div className="alert alert-danger mb-3">
          <h5>
            <i className="bi bi-exclamation-octagon-fill me-2"></i>
            ¡Atención! Productos agotados
          </h5>
          <p className="mb-2">
            Los siguientes productos necesitan reposición:
          </p>
          <ul className="mb-0">
            {productosAgotados.map(producto => (
              <li key={producto.id}>
                <strong>{producto.nombre}</strong> - Sin stock
              </li>
            ))}
          </ul>
        </div>
      )}

      {productosBajoStock.length > 0 && (
        <div className="alert alert-warning mb-4">
          <h5>
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            Alerta de stock bajo
          </h5>
          <p className="mb-2">
            Estos productos tienen pocas unidades:
          </p>
          <ul className="mb-0">
            {productosBajoStock.map(producto => (
              <li key={producto.id}>
                <strong>{producto.nombre}</strong> - Quedan{' '}
                {producto.stock} unidades
              </li>
            ))}
          </ul>
        </div>
      )}

      {productos.length > 0 &&
        productosAgotados.length === 0 &&
        productosBajoStock.length === 0 && (
          <div className="alert alert-success mb-4">
            <i className="bi bi-check-circle-fill me-2"></i>
            Todos los productos tienen un nivel de stock adecuado.
          </div>
        )}

      {/* Formulario de productos */}
      {showForm && (
        <div className="card mb-4">
          <div className="card-body">
            <h5 className="card-title">
              {editandoId ? 'Editar Producto' : 'Nuevo Producto'}
            </h5>

            <form onSubmit={manejarSubmit}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Nombre</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.nombre}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        nombre: e.target.value
                      })
                    }
                    required
                  />
                </div>

                <div className="col-md-3 mb-3">
                  <label className="form-label">Precio</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control"
                    value={formData.precio}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        precio: e.target.value
                      })
                    }
                    required
                  />
                </div>

                <div className="col-md-3 mb-3">
                  <label className="form-label">Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="form-control"
                    value={formData.stock}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        stock: e.target.value
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Categoría</label>

                <div className="d-flex gap-2">
                  <input
                    type="text"
                    className="form-control"
                    value={formData.categoria}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        categoria: e.target.value
                      })
                    }
                    placeholder="Nueva o existente"
                    required
                  />

                  <div className="btn-group">
                    {categorias.map(cat => (
                      <button
                        key={cat}
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            categoria: cat
                          })
                        }
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label">
                  Imagen del producto
                </label>

                <input
                  type="file"
                  className="form-control"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={manejarImagen}
                />

                <small className="text-muted">
                  Formatos permitidos: JPG, PNG y WEBP. Máximo 5 MB.
                </small>

                {vistaPrevia && (
                  <div className="mt-3">
                    <p className="fw-semibold">Vista previa:</p>
                    <img
                      src={vistaPrevia}
                      alt="Vista previa del producto"
                      style={{
                        width: '180px',
                        height: '150px',
                        objectFit: 'cover',
                        borderRadius: '10px',
                        border: '1px solid #ddd'
                      }}
                    />
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-primary">
                <i className="bi bi-save me-2"></i>
                {editandoId ? 'Actualizar Producto' : 'Crear Producto'}
              </button>

              <button
                type="button"
                className="btn btn-secondary ms-2"
                onClick={resetForm}
              >
                Cancelar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tabla de productos */}
      {productos.length === 0 ? (
        <div className="alert alert-info">
          <i className="bi bi-info-circle me-2"></i>
          No hay productos registrados.
        </div>
      ) : (
        <div className="card shadow-sm">
          <div className="card-body">
            <h5 className="card-title mb-3">
              Inventario de productos
            </h5>

            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Imagen</th>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {productos.map(producto => {
                    const estado = obtenerEstadoStock(producto.stock);

                    return (
                      <tr
                        key={producto.id}
                        className={estado.fila}
                      >
                        <td>
                          {producto.imagen ? (
                            <img
                              src={obtenerUrlImagen(producto.imagen)}
                              alt={producto.nombre}
                              style={{
                                width: '65px',
                                height: '55px',
                                objectFit: 'cover',
                                borderRadius: '6px'
                              }}
                            />
                          ) : (
                            <span className="text-muted">
                              Sin imagen
                            </span>
                          )}
                        </td>

                        <td>{producto.nombre}</td>
                        <td>{producto.categoria}</td>

                        <td>
                          ${Number(producto.precio).toFixed(2)}
                        </td>

                        <td>
                          <strong>{producto.stock}</strong>
                        </td>

                        <td>
                          <span className={`badge ${estado.clase}`}>
                            {estado.texto}
                          </span>
                        </td>

                        <td>
                          <button
                            className="btn btn-sm btn-warning me-2"
                            onClick={() => manejarEditar(producto)}
                          >
                            <i className="bi bi-pencil"></i> Editar
                          </button>

                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => manejarEliminar(producto.id)}
                          >
                            <i className="bi bi-trash"></i> Eliminar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
