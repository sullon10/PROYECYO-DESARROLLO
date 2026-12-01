import assert from 'node:assert/strict';
import { test } from 'node:test';
import ExcelJS from 'exceljs';
import { crearLibroReporteVentas } from './exportarReporteVentas.js';

test('crea un libro Excel con resumen y solo las ventas del filtro', async () => {
  const ventasFiltradas = [
    {
      id: 7,
      fecha: '2026-12-01T10:00:00.000Z',
      vendedorId: 4,
      pedidoId: 2,
      clienteId: 8,
      total: 19.5,
      items: [
        { nombre: 'Café', cantidad: 2, subtotal: 11 },
        { nombre: 'Sandwich', cantidad: 1, subtotal: 8.5 }
      ]
    }
  ];

  const libro = crearLibroReporteVentas(ExcelJS, {
    ventas: ventasFiltradas,
    periodo: 'Rango seleccionado',
    total: 19.5,
    unidades: 3,
    ticket: 19.5,
    porProducto: [
      { nombre: 'Café', unidades: 2, total: 11 },
      { nombre: 'Sandwich', unidades: 1, total: 8.5 }
    ],
    codigoPorPedidoId: { 2: 'PED-1234' }
  });
  const contenido = await libro.xlsx.writeBuffer();
  const libroLeido = new ExcelJS.Workbook();
  await libroLeido.xlsx.load(contenido);

  assert.deepEqual(libroLeido.worksheets.map((hoja) => hoja.name), ['Resumen', 'Ventas']);
  assert.equal(libroLeido.getWorksheet('Resumen').getCell('B2').value, 'Rango seleccionado');
  assert.equal(libroLeido.getWorksheet('Resumen').getCell('B5').value, 1);
  assert.equal(libroLeido.getWorksheet('Resumen').getCell('B7').value, 19.5);

  const detalle = libroLeido.getWorksheet('Ventas');
  assert.equal(detalle.rowCount, 2);
  assert.equal(detalle.getCell('A2').value, 7);
  assert.equal(detalle.getCell('C2').value, 'PED-1234');
  assert.equal(detalle.getCell('G2').value, 3);
  assert.equal(detalle.getCell('H2').value, 19.5);
  assert.ok(detalle.getCell('B2').value instanceof Date);
});

test('crea hojas válidas cuando no hay ventas en el período', () => {
  const libro = crearLibroReporteVentas(ExcelJS, {
    ventas: [],
    periodo: 'Hoy',
    total: 0,
    unidades: 0,
    ticket: 0,
    porProducto: [],
    codigoPorPedidoId: {}
  });

  assert.deepEqual(libro.worksheets.map((hoja) => hoja.name), ['Resumen', 'Ventas']);
  assert.equal(libro.getWorksheet('Ventas').rowCount, 1);
  assert.equal(libro.getWorksheet('Resumen').getCell('B5').value, 0);
});
