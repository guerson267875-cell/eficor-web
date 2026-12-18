/* =============================================================
   EFICOR · Cotizador — precios, datos y regla de modelo
   Fuente: 04_Conversion_y_Cierre/Cotizador/DISENO.md (18-dic-2026)
   Este archivo es PÚBLICO: aquí van solo precios de venta.
   Nunca costos ni márgenes.
   ============================================================= */
(function (root) {
  'use strict';

  // ---------- Datos de la empresa (se imprimen en el PDF) ----------
  var EMPRESA = {
    marca: 'EFICOR',
    bajada: 'Interceptores de grasa · Inox 304',
    ruc: '20605300791',
    whatsapp: '+51 963 777 393',
    correo: 'eficoringenierossanitarios@gmail.com',
    web: 'eficor-web.vercel.app',
    ingeniero: 'Ing. Guerson Ccalloapaza Challco',
    cargo: 'Ingeniero sanitario',
    cip: '325349',
    garantiaMeses: 6,
    instalacionDias: '2 a 3 días calendario',
    validezDias: 7,
    banco: {
      nombre: 'BCP Soles',
      cuenta: '21536407727077',
      cci: '00221513640772707724',
      titular: 'Hebert Guerson Ccalloapaza'
    }
  };

  // ---------- Precios de venta, en soles, con IGV ----------
  var PRECIOS = {
    basica:      { 'IG-14': 800,  'IG-20': 950,  'IG-32': 1250 },
    recomendada: { 'IG-14': 1300, 'IG-20': 1600, 'IG-32': 2150 },
    adaptacionExtra: 150,   // instalación con adaptación de conexiones
    completaExtra: 300,     // 1 año de mantenimiento, 4 visitas
    adelantoPct: 0.5        // para separar en Arequipa
  };

  // ---------- Ficha técnica por modelo ----------
  var MODELOS = {
    'IG-14': { caudal: 30, grasaKg: 12, largo: 40, ancho: 30, alto: 30, conexion: '2"',
               uso: '1 lavadero de 1 o 2 pozas: cafetería, cocina chica' },
    'IG-20': { caudal: 45, grasaKg: 18, largo: 55, ancho: 35, alto: 32, conexion: '2"',
               uso: '2 lavaderos, o 1 con mucha grasa: restaurante, pollería, chifa' },
    'IG-32': { caudal: 70, grasaKg: 25, largo: 70, ancho: 40, alto: 32, conexion: '2"',
               uso: '3 lavaderos o más: alto volumen' }
  };

  var CARACTERISTICAS = [
    'Acero inoxidable calidad 304',
    'Retención de grasa del 90 al 92 %',
    'Aprobada bajo norma VMA (Valores Máximos Admisibles)',
    'Prefabricada: se instala sin obra civil',
    'Componentes desmontables y rejillas removibles',
    'Tapa antiderrapante'
  ];

  // ---------- Regla de modelo (sugerencia; el ingeniero puede cambiarla) ----------
  function sugerirModelo(lavaderos, pozas, muchaGrasa) {
    var l = Math.max(1, parseInt(lavaderos, 10) || 1);
    var p = Math.max(1, parseInt(pozas, 10) || 1);
    if (l >= 3) {
      return { modelo: 'IG-32', razon: l + ' lavaderos: hace falta el caudal de 70 lts/min.' };
    }
    if (l === 2) {
      return { modelo: 'IG-20', razon: '2 lavaderos: 45 lts/min cubren el caudal de los dos.' };
    }
    if (p >= 3) {
      return { modelo: 'IG-20', razon: '1 lavadero de ' + p + ' pozas: conviene el caudal de 45 lts/min.' };
    }
    if (muchaGrasa) {
      return { modelo: 'IG-20', razon: '1 lavadero con mucha grasa: más capacidad de retención (18 kg).' };
    }
    return { modelo: 'IG-14', razon: '1 lavadero de ' + p + (p === 1 ? ' poza' : ' pozas') +
             ', volumen normal: 30 lts/min alcanzan. No le vendemos de más.' };
  }

  // ---------- Opciones de la cotización ----------
  // datos: { modelo, arequipa (bool), adaptacion (bool) }
  function calcularOpciones(datos) {
    var m = datos.modelo;
    if (!PRECIOS.basica[m]) throw new Error('Modelo sin precio en el cotizador: ' + m);
    var aqp = !!datos.arequipa;
    var adelanto = function (total) { return Math.round(total * PRECIOS.adelantoPct); };
    var g = EMPRESA.garantiaMeses;

    var basica = {
      id: 'basica',
      nombre: 'Básica',
      subtitulo: aqp ? 'Equipo entregado en su local' : 'Equipo con envío a su ciudad',
      total: PRECIOS.basica[m],
      incluye: [
        'Trampa ' + m + ' en acero inoxidable 304',
        aqp ? 'Entrega en su local, en Arequipa' : 'Envío incluido a su ciudad',
        'Ficha técnica del modelo',
        'Garantía del equipo: ' + g + ' meses'
      ],
      noIncluye: 'No incluye instalación ni certificado firmado.'
    };
    basica.pago = aqp
      ? 'Para separar: S/ ' + fmt(adelanto(basica.total))
      : 'Pago: 100 % antes del envío';
    basica.adelanto = aqp ? adelanto(basica.total) : basica.total;

    if (!aqp) return [basica];

    var reco = {
      id: 'recomendada',
      nombre: 'Recomendada',
      subtitulo: 'Instalada y certificada',
      total: PRECIOS.recomendada[m] + (datos.adaptacion ? PRECIOS.adaptacionExtra : 0),
      incluye: [
        'Todo lo de la Básica',
        'Dimensionamiento por ingeniero sanitario',
        datos.adaptacion
          ? 'Instalación con adaptación de conexiones, por nuestro maestro en inox'
          : 'Instalación estándar por nuestro maestro en inox',
        'Certificado firmado por ingeniero sanitario colegiado',
        'Garantía del equipo y la instalación: ' + g + ' meses',
        'Respaldo si la fiscalización observa algo'
      ],
      destacada: true
    };
    reco.adelanto = adelanto(reco.total);
    reco.pago = 'Para separar: S/ ' + fmt(reco.adelanto);

    var completa = {
      id: 'completa',
      nombre: 'Completa',
      subtitulo: 'Instalada + 1 año de mantenimiento',
      total: reco.total + PRECIOS.completaExtra,
      incluye: [
        'Todo lo de la Recomendada',
        '4 visitas de mantenimiento en 12 meses, una por trimestre',
        'Limpieza técnica dentro del local',
        'Registro firmado de cada visita'
      ]
    };
    completa.adelanto = adelanto(completa.total);
    completa.pago = 'Para separar: S/ ' + fmt(completa.adelanto);

    return [basica, reco, completa];
  }

  function condiciones(arequipa) {
    var e = EMPRESA;
    if (arequipa) {
      return [
        'Precios en soles, incluyen IGV. Cotización válida por ' + e.validezDias + ' días.',
        'Para separar se abona el 50 % de la opción elegida. El saldo se paga al terminar la instalación (con la entrega del certificado) o al recibir el equipo.',
        'Instalación o entrega en ' + e.instalacionDias + ' desde el adelanto.',
        'Garantía de ' + e.garantiaMeses + ' meses. La atendemos nosotros, en Arequipa.',
        'Si al ver el desagüe hace falta adaptar conexiones, se lo decimos antes de empezar.',
        'Mantenimiento: la grasa retirada queda embolsada y rotulada en su local.'
      ];
    }
    return [
      'Precios en soles, incluyen IGV. Cotización válida por ' + e.validezDias + ' días.',
      'Pago del 100 % antes del envío. El envío a su ciudad está incluido.',
      'El equipo va con su ficha técnica, para que lo instale un gasfitero de su confianza.',
      'Garantía del equipo: ' + e.garantiaMeses + ' meses.'
    ];
  }

  // ---------- Utilidades ----------
  function fmt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function numeroCotizacion(fecha) {
    var f = fecha || new Date();
    return 'EF-' + String(f.getFullYear()).slice(2) + pad(f.getMonth() + 1) + pad(f.getDate()) +
           '-' + pad(f.getHours()) + pad(f.getMinutes());
  }
  function fechaCorta(f) {
    return pad(f.getDate()) + '/' + pad(f.getMonth() + 1) + '/' + f.getFullYear();
  }
  function sumarDias(f, dias) {
    var d = new Date(f.getTime());
    d.setDate(d.getDate() + dias);
    return d;
  }

  var API = {
    EMPRESA: EMPRESA, PRECIOS: PRECIOS, MODELOS: MODELOS, CARACTERISTICAS: CARACTERISTICAS,
    sugerirModelo: sugerirModelo, calcularOpciones: calcularOpciones, condiciones: condiciones,
    fmt: fmt, numeroCotizacion: numeroCotizacion, fechaCorta: fechaCorta, sumarDias: sumarDias
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.EficorCotizador = API;
})(typeof window !== 'undefined' ? window : globalThis);
