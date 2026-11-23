import fs from 'node:fs/promises';
import type { DatosCertificado } from '../../models/reporte.model.js';
import { DocumentoPdf, NOMBRE_INSTITUCION, horas, pdfSeguro } from './pdf.js';
import { absolutaDe, esRutaInterna } from '../archivos.js';

async function cargarImagenSegura(ruta: string | null): Promise<Buffer | null> {
  if (!esRutaInterna(ruta)) return null;
  if (!ruta.endsWith('.png') && !ruta.endsWith('.jpg') && !ruta.endsWith('.jpeg')) return null;
  try {
    return await fs.readFile(absolutaDe(ruta));
  } catch {
    return null;
  }
}

export async function generarCertificadoPdf(
  d: DatosCertificado,
  generadoPor: string
): Promise<Buffer> {
  const periodo = d.periodo?.nombre ?? 'todos los periodos';
  const datosMembrete = [
    { etiqueta: 'Estudiante', valor: d.nombreCompleto },
    { etiqueta: 'Cédula', valor: d.cedula },
  ];
  if (d.carrera) {
    datosMembrete.push({ etiqueta: 'Carrera', valor: d.carrera });
  }
  datosMembrete.push(
    { etiqueta: 'Periodo', valor: periodo },
    { etiqueta: 'Emitido', valor: new Date().toLocaleDateString('es-VE') }
  );

  const pdf = new DocumentoPdf({
    titulo: 'Certificado de culminación',
    subtitulo: 'Servicio comunitario',
    datos: datosMembrete,
    generadoPor,
  });

  const nombre = pdfSeguro(d.nombreCompleto);

  pdf.doc.moveDown(2).font('Helvetica').fontSize(11).fillColor('#111827');
  pdf.doc.text(
    `La Dirección de Servicio Comunitario del ${NOMBRE_INSTITUCION}, hace constar ` +
      `que el(a) ciudadano(a) ${nombre}, titular de la cédula ${pdfSeguro(d.cedula)}, ` +
      `ha culminado satisfactoriamente el programa de servicio comunitario ` +
      `correspondiente al periodo ${pdfSeguro(periodo)}, cumpliendo con las horas de ` +
      `trabajo directo y de impacto social y ambiental que exige el programa.`,
    { align: 'justify' }
  );

  pdf.tituloSeccion('Detalle de horas');
  pdf.tabla(
    [
      { titulo: 'Concepto', ancho: 260 },
      { titulo: 'Meta', ancho: 90, alinear: 'right' },
      { titulo: 'Cumplidas', ancho: 90, alinear: 'right' },
      { titulo: 'Condición', ancho: 75, alinear: 'center' },
    ],
    [
      [
        'Trabajo directo (bitácora comunitaria)',
        horas(d.metas.directas),
        horas(d.horasDirectas),
        d.horasDirectas >= d.metas.directas ? 'Cumplida' : 'Pendiente',
      ],
      [
        'Trabajo de impacto social y ambiental',
        horas(d.metas.impacto),
        horas(d.horasImpacto),
        d.horasImpacto >= d.metas.impacto ? 'Cumplida' : 'Pendiente',
      ],
      ['Total aprobado', '-', horas(d.total), d.cumpleMetas ? 'Cumplido' : 'Incompleto'],
    ]
  );

  if (!d.cumpleMetas) {
    pdf.parrafo(
      'DOCUMENTO NO ACREDITADO. Las horas registradas no alcanzan las metas del programa, ' +
        `por lo que este certificado no constituye prueba de culminación. Quedan ` +
        `${d.pendientes} registro(s) sin validar.`,
      { size: 9, color: '#9a3412', negrita: true }
    );
  }

  pdf.doc.moveDown(2);
  if (d.cumpleMetas) {
    pdf.doc.font('Helvetica').fontSize(10).fillColor('#111827');
    pdf.doc.text(
      'Se expide el presente certificado a solicitud de parte interesada para los fines ' +
        'académicos y legales que al caso correspondan.',
      { align: 'justify' }
    );
  } else {
    pdf.doc.font('Helvetica').fontSize(10).fillColor('#9a3412');
    pdf.doc.text(
      'Se emite solo como constancia del estado actual del expediente, sin valor de ' +
        'acreditación.',
      { align: 'justify' }
    );
  }

  pdf.doc.moveDown(3);
  const [imgCoord, imgSello] = await Promise.all([
    cargarImagenSegura(d.coordinadorFirmaUrl),
    cargarImagenSegura(d.selloUrl),
  ]);
  const yFirma = pdf.doc.y;
  if (imgCoord) {
    try {
      pdf.doc.image(imgCoord, 240, yFirma - 38, { fit: [115, 36] });
    } catch {
      // ignora imagen corrupta
    }
  }
  if (imgSello) {
    try {
      pdf.doc.image(imgSello, 380, yFirma - 42, { fit: [55, 55] });
    } catch {
      // ignora imagen corrupta
    }
  }
  pdf.doc.font('Helvetica').fontSize(8.5).fillColor('#6b7280');
  pdf.doc.text('_______________________________', 200, yFirma, { width: 195, align: 'center' });
  pdf.doc.text('Coordinación del Servicio Comunitario', 200, yFirma + 14, {
    width: 195,
    align: 'center',
  });

  return pdf.finalizar(generadoPor);
}