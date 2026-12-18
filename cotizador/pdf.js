/* =============================================================
   EFICOR · Cotizador — arma el PDF (2 hojas) con jsPDF 4.x
   Hoja 1: cotización con 3 opciones. Hoja 2: ficha técnica.
   Solo usa fuentes estándar (Helvetica): textos en WinAnsi,
   sin flechas ni símbolos fuera de ese juego.
   ============================================================= */
(function (root) {
  'use strict';

  var C = {
    grafito: [30, 36, 42], acero: [90, 99, 107], aceroClaro: [154, 163, 171],
    aqua: [15, 163, 199], azul: [11, 110, 140], neutro: [237, 240, 242], blanco: [255, 255, 255]
  };
  var M = 16;            // margen
  var W = 210, H = 297;  // A4 en mm
  var ANCHO = W - 2 * M;

  function lh(pt) { return pt * 0.3528 * 1.3; } // alto de línea en mm

  function crearPDF(jsPDF, Q, datos, logo) {
    var doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
    var E = Q.EMPRESA;
    var fecha = datos.fecha || new Date();
    var numero = Q.numeroCotizacion(fecha);
    var opciones = Q.calcularOpciones({ modelo: datos.modelo, arequipa: datos.arequipa, adaptacion: datos.adaptacion });
    var mod = Q.MODELOS[datos.modelo];

    doc.setProperties({
      title: 'Cotización ' + numero + ' · EFICOR',
      subject: 'Trampa de grasa ' + datos.modelo,
      author: 'EFICOR', creator: 'Cotizador EFICOR'
    });

    function color(fn, c) { doc[fn](c[0], c[1], c[2]); }
    function font(estilo, pt, c) { doc.setFont('helvetica', estilo); doc.setFontSize(pt); color('setTextColor', c || C.grafito); }
    function etiqueta(txt, x, y) { font('bold', 7, C.acero); doc.text(txt.toUpperCase(), x, y, { charSpace: 0.4 }); }
    function vineta(x, y, c) { color('setFillColor', c || C.aqua); doc.rect(x, y - 1.6, 1.4, 1.4, 'F'); }
    function lista(items, x, y, ancho, pt, c) {
      font('normal', pt, c);
      items.forEach(function (t) {
        var lineas = doc.splitTextToSize(t, ancho - 4);
        vineta(x, y);
        doc.text(lineas, x + 3.5, y, { lineHeightFactor: 1.3 });
        y += lineas.length * lh(pt) + 1;
      });
      return y;
    }
    function alturaLista(items, ancho, pt) {
      doc.setFontSize(pt);
      return items.reduce(function (h, t) { return h + doc.splitTextToSize(t, ancho - 4).length * lh(pt) + 1; }, 0);
    }
    function encabezado(titulo, sub1, sub2) {
      if (logo) doc.addImage(logo, 'PNG', M, 13, 56, 56 * 562 / 2000);
      else { font('bold', 20); doc.text('EFICOR', M, 24); }
      font('bold', 17); doc.text(titulo, W - M, 20, { align: 'right' });
      font('normal', 8.5, C.acero); doc.text(sub1, W - M, 26, { align: 'right' });
      if (sub2) doc.text(sub2, W - M, 30.5, { align: 'right' });
      color('setDrawColor', C.aqua); doc.setLineWidth(0.7); doc.line(M, 36, W - M, 36);
    }
    function pie(pagina) {
      color('setDrawColor', C.aceroClaro); doc.setLineWidth(0.2); doc.line(M, H - 14, W - M, H - 14);
      font('normal', 7.2, C.acero);
      doc.text('EFICOR  ·  RUC ' + E.ruc + '  ·  WhatsApp ' + E.whatsapp + '  ·  ' + E.correo, M, H - 9.5);
      doc.text('Hoja ' + pagina + ' de 2', W - M, H - 9.5, { align: 'right' });
    }

    /* ======================= HOJA 1 ======================= */
    encabezado('COTIZACIÓN', 'N° ' + numero,
      'Fecha ' + Q.fechaCorta(fecha) + '   ·   Válida hasta ' + Q.fechaCorta(Q.sumarDias(fecha, E.validezDias)));

    // --- Cliente ---
    var y = 44, xDer = 110, anchoIzq = 88, anchoDer = W - M - xDer;
    etiqueta('Para', M, y);
    font('bold', 11.5); doc.text(datos.cliente || 'Cliente', M, y + 6, { maxWidth: anchoIzq });
    font('normal', 9, C.grafito);
    var yc = y + 11.5;
    [datos.local, datos.ubicacion, datos.celular ? 'Celular ' + datos.celular : '']
      .filter(Boolean).forEach(function (t) {
        var l = doc.splitTextToSize(t, anchoIzq);
        doc.text(l, M, yc); yc += l.length * lh(9);
      });

    // --- Dimensionamiento ---
    etiqueta('Dimensionamiento', xDer, y);
    font('bold', 11.5); doc.text('Trampa ' + datos.modelo, xDer, y + 6);
    font('normal', 8.5, C.acero);
    doc.text(mod.caudal + ' lts/min  ·  ' + mod.grasaKg + ' kg de grasa  ·  ' +
             mod.largo + '×' + mod.ancho + '×' + mod.alto + ' cm', xDer, y + 10.5);
    font('normal', 9, C.grafito);
    var razon = doc.splitTextToSize(datos.razon || '', anchoDer);
    doc.text(razon, xDer, y + 15.5, { lineHeightFactor: 1.3 });
    var yd = y + 15.5 + razon.length * lh(9);

    y = Math.max(yc, yd) + 2;
    if (datos.observaciones) {
      etiqueta('Lo que vimos', M, y + 3);
      font('normal', 9);
      var obs = doc.splitTextToSize(datos.observaciones, ANCHO);
      doc.text(obs, M, y + 8, { lineHeightFactor: 1.3 });
      y += 8 + obs.length * lh(9);
    }

    // --- Opciones ---
    y += 6;
    font('bold', 12);
    doc.text(opciones.length > 1 ? 'Elija la opción que más le conviene' : 'Su cotización', M, y);
    y += 5;

    var n = opciones.length, gap = 4;
    var anchoCol = n > 1 ? (ANCHO - gap * (n - 1)) / n : ANCHO;
    var pad = 4, banda = 6;
    var altoCuerpo = Math.max.apply(null, opciones.map(function (o) {
      return alturaLista(o.incluye, anchoCol - 2 * pad, 8) + (o.noIncluye ? lh(7.5) * 2 + 2 : 0);
    }));
    var altoCaja = banda + 33 + altoCuerpo + pad;

    opciones.forEach(function (o, i) {
      var x = M + i * (anchoCol + gap);
      var yy = y;
      if (o.destacada) {
        color('setFillColor', C.aqua); doc.roundedRect(x, yy, anchoCol, altoCaja, 2, 2, 'F');
        color('setFillColor', C.blanco); doc.rect(x + 0.8, yy + banda, anchoCol - 1.6, altoCaja - banda - 0.8, 'F');
        font('bold', 7.5, C.blanco); doc.text('RECOMENDADA', x + anchoCol / 2, yy + 4.2, { align: 'center', charSpace: 0.6 });
      } else {
        color('setDrawColor', C.aceroClaro); doc.setLineWidth(0.3);
        doc.roundedRect(x, yy, anchoCol, altoCaja, 2, 2, 'S');
      }
      var xi = x + pad;
      yy += banda + 5;
      font('bold', 12.5); doc.text(o.nombre, xi, yy);
      font('normal', 8, C.acero); doc.text(doc.splitTextToSize(o.subtitulo, anchoCol - 2 * pad), xi, yy + 4.5);
      font('bold', 19); doc.text('S/ ' + Q.fmt(o.total), xi, yy + 15);
      font('normal', 7, C.acero); doc.text('Total con IGV', xi, yy + 19);
      font('bold', 8.5, C.azul); doc.text(o.pago, xi, yy + 24);
      color('setDrawColor', C.neutro); doc.setLineWidth(0.4);
      doc.line(xi, yy + 27, x + anchoCol - pad, yy + 27);
      var yl = lista(o.incluye, xi, yy + 32, anchoCol - 2 * pad, 8);
      if (o.noIncluye) {
        font('italic', 7.5, C.acero);
        doc.text(doc.splitTextToSize(o.noIncluye, anchoCol - 2 * pad), xi, yl + 1.5);
      }
    });
    y += altoCaja + 8;

    // --- Condiciones ---
    font('bold', 10); doc.text('Condiciones', M, y);
    y = lista(Q.condiciones(datos.arequipa), M, y + 5, ANCHO, 8.3, C.grafito) + 2;

    // --- Pago ---
    var b = E.banco;
    color('setFillColor', C.neutro); doc.roundedRect(M, y, ANCHO, 12, 1.5, 1.5, 'F');
    etiqueta('Cuenta para el pago', M + 4, y + 4.6);
    font('normal', 8.5);
    doc.text(b.nombre + ' ' + b.cuenta + '   ·   CCI ' + b.cci + '   ·   Titular: ' + b.titular, M + 4, y + 9.2);
    y += 18;

    // --- Firma ---
    var yf = Math.max(y + 10, H - 42);
    font('normal', 8.5, C.acero);
    var cierre = datos.arequipa
      ? 'Para separar, envíe la foto del voucher por WhatsApp con la dirección del local y el día que le acomoda. ' +
        'Le confirmamos la fecha de instalación o de entrega.'
      : 'Para confirmar su pedido, envíe la foto del voucher por WhatsApp con la dirección de entrega. ' +
        'Le confirmamos el día del envío.';
    doc.text(doc.splitTextToSize(cierre, 92), M, yf - 4, { lineHeightFactor: 1.3 });
    color('setDrawColor', C.grafito); doc.setLineWidth(0.3); doc.line(W - M - 66, yf, W - M, yf);
    font('bold', 9.5); doc.text(E.ingeniero, W - M - 33, yf + 5, { align: 'center' });
    font('normal', 8, C.acero); doc.text(E.cargo + '  ·  CIP ' + E.cip, W - M - 33, yf + 9.5, { align: 'center' });
    pie(1);

    /* ======================= HOJA 2: FICHA ======================= */
    doc.addPage('a4', 'p');
    encabezado('FICHA TÉCNICA', 'Trampa de grasa ' + datos.modelo, 'Acero inoxidable 304  ·  Norma VMA');

    // --- Esquema acotado (vista lateral y planta) ---
    y = 46;
    etiqueta('Esquema', M, y);
    var esc = Math.min(84 / mod.largo, 1.3);   // mm por cm; el tanque nunca pasa de 84 mm
    var L = mod.largo * esc, A = mod.alto * esc, P = mod.ancho * esc;
    var x0 = M + 22, y0 = y + 12;
    // tanque (vista lateral)
    color('setDrawColor', C.grafito); doc.setLineWidth(0.6);
    color('setFillColor', C.blanco); doc.rect(x0, y0, L, A, 'S');
    // nivel de agua
    color('setFillColor', [222, 243, 249]); doc.rect(x0 + 0.3, y0 + A * 0.3, L - 0.6, A * 0.7 - 0.3, 'F');
    color('setDrawColor', C.aqua); doc.setLineWidth(0.5); doc.setLineDashPattern([1.2, 1], 0);
    doc.line(x0, y0 + A * 0.3, x0 + L, y0 + A * 0.3); doc.setLineDashPattern([], 0);
    // mamparas
    color('setDrawColor', C.acero); doc.setLineWidth(0.7);
    doc.line(x0 + L * 0.33, y0, x0 + L * 0.33, y0 + A * 0.72);
    doc.line(x0 + L * 0.66, y0 + A * 0.18, x0 + L * 0.66, y0 + A);
    // entrada y salida
    color('setFillColor', C.acero);
    doc.rect(x0 - 10, y0 + A * 0.14, 10, 2.6, 'F');
    doc.rect(x0 + L, y0 + A * 0.24, 10, 2.6, 'F');
    font('normal', 6.8, C.acero);
    doc.text('Entrada ' + mod.conexion, x0 - 1, y0 + A * 0.14 - 1.5, { align: 'right' });
    doc.text('Salida ' + mod.conexion, x0 + L + 1, y0 + A * 0.24 - 1.5);
    // cotas: horizontales debajo; verticales a la derecha, con el texto girado
    function cota(x1, y1, x2, y2, txt, vertical) {
      color('setDrawColor', C.azul); doc.setLineWidth(0.25);
      doc.line(x1, y1, x2, y2);
      if (vertical) { doc.line(x1 - 1.5, y1, x1 + 1.5, y1); doc.line(x2 - 1.5, y2, x2 + 1.5, y2); }
      else { doc.line(x1, y1 - 1.5, x1, y1 + 1.5); doc.line(x2, y2 - 1.5, x2, y2 + 1.5); }
      font('bold', 8, C.azul);
      if (vertical) doc.text(txt, x1 + 4, (y1 + y2) / 2 + doc.getTextWidth(txt) / 2, { angle: 90 });
      else doc.text(txt, (x1 + x2) / 2, y1 + 4.5, { align: 'center' });
    }
    var xCota = x0 + L + 14;
    cota(x0, y0 + A + 5, x0 + L, y0 + A + 5, mod.largo + ' cm');
    cota(xCota, y0, xCota, y0 + A, mod.alto + ' cm', true);
    font('normal', 7, C.acero); doc.text('Vista lateral', x0, y0 + A + 14);
    // planta
    var yp = y0 + A + 22;
    color('setDrawColor', C.grafito); doc.setLineWidth(0.6); doc.rect(x0, yp, L, P, 'S');
    color('setDrawColor', C.aceroClaro); doc.setLineWidth(0.3);
    for (var k = 1; k < 6; k++) doc.line(x0 + 3, yp + P * k / 6, x0 + L - 3, yp + P * k / 6);
    cota(xCota, yp, xCota, yp + P, mod.ancho + ' cm', true);
    font('normal', 7, C.acero); doc.text('Planta (tapa antiderrapante)', x0, yp + P + 5);
    var yFinEsquema = yp + P + 10;

    // --- Tabla de datos (a la derecha) ---
    var xt = 142, anchoT = W - M - xt, yt = y + 6;
    etiqueta('Datos del modelo', xt, y);
    var filas = [
      ['Modelo', datos.modelo],
      ['Caudal de diseño', mod.caudal + ' lts/min'],
      ['Retención de grasa', mod.grasaKg + ' kg'],
      ['Medidas (L×A×H)', mod.largo + '×' + mod.ancho + '×' + mod.alto + ' cm'],
      ['Entrada y salida', mod.conexion],
      ['Material', 'Acero inox 304'],
      ['Eficiencia', '90 a 92 %'],
      ['Norma', 'VMA']
    ];
    filas.forEach(function (f, i) {
      if (i % 2 === 0) { color('setFillColor', C.neutro); doc.rect(xt, yt, anchoT, 7.5, 'F'); }
      font('normal', 8, C.acero); doc.text(f[0], xt + 2, yt + 5);
      font('bold', 8.5); doc.text(f[1], xt + anchoT - 2, yt + 5, { align: 'right' });
      yt += 7.5;
    });

    // --- Uso y características ---
    y = Math.max(yFinEsquema, yt) + 8;
    etiqueta('Para qué cocina', M, y);
    font('normal', 9.5); doc.text(doc.splitTextToSize(mod.uso.charAt(0).toUpperCase() + mod.uso.slice(1) + '.', ANCHO), M, y + 5.5);
    y += 14;
    etiqueta('Características', M, y);
    y = lista(Q.CARACTERISTICAS, M, y + 6, ANCHO, 9, C.grafito) + 4;
    etiqueta('Respaldo EFICOR', M, y);
    var respaldo = datos.arequipa ? [
      'Dimensionada por ingeniero sanitario según el caudal real de su cocina.',
      'Opciones Recomendada y Completa: instalación por nuestro maestro en acero inoxidable y certificado firmado por ' +
        E.ingeniero + ', CIP ' + E.cip + '.',
      'Garantía de ' + E.garantiaMeses + ' meses, atendida por nosotros en Arequipa.'
    ] : [
      'Modelo seleccionado por ingeniero sanitario según los datos de su cocina.',
      'Garantía del equipo: ' + E.garantiaMeses + ' meses.'
    ];
    y = lista(respaldo, M, y + 6, ANCHO, 9, C.grafito);
    pie(2);

    return { doc: doc, numero: numero, opciones: opciones };
  }

  var API = { crearPDF: crearPDF };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.EficorPDF = API;
})(typeof window !== 'undefined' ? window : globalThis);
