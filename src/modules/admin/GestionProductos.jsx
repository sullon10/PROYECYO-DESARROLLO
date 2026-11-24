
import { useState, useEffect } from 'react';
import {
  obtenerProductosAdmin,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} from '../../services/api';

const SERVIDOR_URL = 'http://localhost:3001';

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

  if (cargando) {
    return (
      <div className="spinner-border" role="status">
        <span className="visually-hidden">Cargando...</span>
      </div>
    );
  }

  const categorias = [
    ...new Set(productos.map(p => p.categoria))
  ];

  return (
    <div>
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
                    <p className="fw-semibold">
                      Vista previa:
                    </p>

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

      {productos.length === 0 ? (
        <div className="alert alert-info">
          <i className="bi bi-info-circle me-2"></i>
          No hay productos registrados
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover">
            <thead className="table-light">
              <tr>
                <th>Imagen</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {productos.map(producto => (
                <tr key={producto.id}>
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
                    <span
                      className={`badge ${
                        producto.stock > 0
                          ? 'bg-success'
                          : 'bg-danger'
                      }`}
                    >
                      {producto.stock}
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
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
