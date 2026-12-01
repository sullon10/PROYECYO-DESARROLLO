const redondear = (valor) => Math.round((valor + Number.EPSILON) * 100) / 100;

export function crearLibroReporteVentas(XLSX, {
  ventas,
  periodo,
  total,
  unidades,
  ticket,
  porProducto,
  codigoPorPedidoId
}) {
  const libro = new XLSX.Workbook();
  const resumen = libro.addWorksheet('Resumen');
  resumen.columns = [
    { width: 30 },
    { width: 20 },
    { width: 26 }
  ];
  resumen.addRow(['Reporte de ventas']);
  resumen.mergeCells('A1:C1');
  resumen.getCell('A1').font = { bold: true, size: 16 };
  resumen.addRow(['Período', periodo]);
  resumen.addRow([]);
  resumen.addRow(['Indicador', 'Valor']);
  resumen.addRows([
    ['Ventas registradas', ventas.length],
    ['Unidades vendidas', unidades],
    ['Total generado', redondear(total)],
    ['Ticket promedio', redondear(ticket)]
  ]);
  resumen.addRow([]);
  resumen.addRow(['Ventas por producto']);
  resumen.addRow(['Producto', 'Unidades', 'Total generado']);
  porProducto.forEach((producto) => {
    resumen.addRow([
      producto.nombre,
      producto.unidades,
      redondear(producto.total)
    ]);
  });
  resumen.getRow(4).font = { bold: true };
  resumen.getRow(10).font = { bold: true };
  resumen.getRow(11).font = { bold: true };
  resumen.getCell('B7').numFmt = '"S/ " #,##0.00';
  resumen.getCell('B8').numFmt = '"S/ " #,##0.00';
  for (let fila = 12; fila <= resumen.rowCount; fila += 1) {
    resumen.getCell(`C${fila}`).numFmt = '"S/ " #,##0.00';
  }

  const detalle = libro.addWorksheet('Ventas', {
    views: [{ state: 'frozen', ySplit: 1 }]
  });
  detalle.columns = [
    { header: 'Venta', key: 'id', width: 12 },
    { header: 'Fecha', key: 'fecha', width: 22 },
    { header: 'Origen', key: 'origen', width: 20 },
    { header: 'Vendedor ID', key: 'vendedorId', width: 14 },
    { header: 'Cliente ID', key: 'clienteId', width: 14 },
    { header: 'Detalle', key: 'detalle', width: 48 },
    { header: 'Unidades', key: 'unidades', width: 12 },
    { header: 'Total (S/)', key: 'total', width: 16 }
  ];
  detalle.getRow(1).font = { bold: true };
  detalle.autoFilter = 'A1:H1';
  ventas.forEach((venta) => {
    detalle.addRow({
      id: venta.id,
      fecha: new Date(venta.fecha),
      origen: venta.pedidoId
        ? codigoPorPedidoId[venta.pedidoId] || `Pedido #${venta.pedidoId}`
        : 'Mostrador',
      vendedorId: venta.vendedorId ?? '',
      clienteId: venta.clienteId ?? '',
      detalle: venta.items.map((item) => `${item.nombre} x${item.cantidad}`).join(', '),
      unidades: venta.items.reduce((suma, item) => suma + item.cantidad, 0),
      total: redondear(venta.total)
    });
  });
  detalle.getColumn('fecha').numFmt = 'dd/mm/yyyy hh:mm';
  detalle.getColumn('total').numFmt = '"S/ " #,##0.00';

  return libro;
}

export async function exportarReporteVentas(datos) {
  const ExcelJS = await import('exceljs');
  const libro = crearLibroReporteVentas(ExcelJS.default || ExcelJS, datos);
  const contenido = await libro.xlsx.writeBuffer();
  const archivo = new Blob([contenido], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = 'reporte-ventas.xlsx';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
