import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';

import { PresupuestoCompleto } from '../models/presupuesto.model';
import { ProyectoGuardado } from '../models/proyecto-guardado.model';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 20;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;

const NAVAL: [number, number, number] = [11, 37, 69];        // #0B2545
const LIGHT: [number, number, number] = [245, 247, 250];     // #F5F7FA
const GREY: [number, number, number] = [80, 80, 80];

@Injectable({ providedIn: 'root' })
export class PdfExportService {
  generarOfertaPDF(
    presupuesto: PresupuestoCompleto,
    proyecto: ProyectoGuardado,
  ): void {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const m = proyecto.mediciones;

    let y = MARGIN;

    // ====================================================================
    // CABECERA — logo textual + fecha
    // ====================================================================
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...NAVAL);
    doc.text('ANROTECH', MARGIN, y + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...GREY);
    doc.text('Aparcamientos en altura', MARGIN, y + 14);

    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text(formatearFecha(m.fecha), PAGE_WIDTH - MARGIN, y + 8, {
      align: 'right',
    });

    y += 22;

    // Línea separadora
    doc.setDrawColor(...NAVAL);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);

    y += 12;

    // ====================================================================
    // TÍTULO PROYECTO
    // ====================================================================
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(m.nombre, PAGE_WIDTH / 2, y, { align: 'center' });

    y += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(...GREY);
    doc.text(m.cliente, PAGE_WIDTH / 2, y, { align: 'center' });

    y += 14;

    // ====================================================================
    // TABLA DE CAPÍTULOS
    // ====================================================================
    const COL_NUM_X = MARGIN + 3;
    const COL_NOMBRE_X = MARGIN + 22;
    const COL_PRECIO_X = PAGE_WIDTH - MARGIN - 3;
    const ROW_H = 7;
    const HEADER_H = 8;

    // Cabecera tabla
    doc.setFillColor(...NAVAL);
    doc.rect(MARGIN, y, CONTENT_WIDTH, HEADER_H, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text('Nº', COL_NUM_X, y + 5.5);
    doc.text('Capítulo', COL_NOMBRE_X, y + 5.5);
    doc.text('Precio', COL_PRECIO_X, y + 5.5, { align: 'right' });

    y += HEADER_H;

    // Filas (solo capítulos con importe > 0)
    const capitulos = presupuesto.capitulos.filter((c) => c.totalVenta > 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    capitulos.forEach((cap, i) => {
      if (i % 2 === 0) {
        doc.setFillColor(...LIGHT);
        doc.rect(MARGIN, y, CONTENT_WIDTH, ROW_H, 'F');
      }
      doc.setTextColor(0, 0, 0);
      doc.text(cap.codigo, COL_NUM_X, y + 4.8);
      doc.text(cap.nombre, COL_NOMBRE_X, y + 4.8);
      doc.text(formatearEuros(cap.totalVenta), COL_PRECIO_X, y + 4.8, {
        align: 'right',
      });
      y += ROW_H;
    });

    y += 8;

    // ====================================================================
    // TOTALES
    // ====================================================================
    const TOT_LABEL_X = MARGIN + 22;
    const TOT_VALUE_X = PAGE_WIDTH - MARGIN - 3;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);

    doc.text('TOTAL PEM', TOT_LABEL_X, y);
    doc.text(formatearEuros(presupuesto.totalPEM), TOT_VALUE_X, y, {
      align: 'right',
    });
    y += 6;

    doc.text('GG + BI (19 %)', TOT_LABEL_X, y);
    doc.text(formatearEuros(presupuesto.ggbi), TOT_VALUE_X, y, {
      align: 'right',
    });
    y += 6;

    doc.text('Imprevistos (5 %)', TOT_LABEL_X, y);
    doc.text(formatearEuros(presupuesto.imprevistos), TOT_VALUE_X, y, {
      align: 'right',
    });
    y += 4;

    // Línea separadora
    doc.setDrawColor(...NAVAL);
    doc.setLineWidth(0.4);
    doc.line(TOT_LABEL_X, y, TOT_VALUE_X, y);
    y += 8;

    // Total Contrata destacado
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...NAVAL);
    doc.text('TOTAL CONTRATA', TOT_LABEL_X, y);
    doc.text(formatearEuros(presupuesto.totalContrata), TOT_VALUE_X, y, {
      align: 'right',
    });

    y += 18;

    // ====================================================================
    // PIE — plazas, €/plaza, nota técnica
    // ====================================================================
    const plazasTotales = m.plazasPB + m.plazasP1 + m.plazasP2;
    const euroPorPlaza =
      plazasTotales > 0 ? presupuesto.totalContrata / plazasTotales : 0;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text(`Plazas totales: ${plazasTotales}`, MARGIN, y);
    y += 6;
    doc.text(`€/plaza: ${formatearEuros(euroPorPlaza)}`, MARGIN, y);
    y += 14;

    doc.setFontSize(9);
    doc.setTextColor(...GREY);
    doc.text(
      'La cimentación se ha supuesto con zapatas aisladas para una tensión del terreno 1,5-2 Kg/cm²',
      MARGIN,
      y,
      { maxWidth: CONTENT_WIDTH },
    );

    // ====================================================================
    // GUARDAR
    // ====================================================================
    const nombreSlug = sanitizarNombreArchivo(m.nombre);
    const fechaSlug = formatearFechaSlug(m.fecha);
    doc.save(`Oferta_${nombreSlug}_${fechaSlug}.pdf`);
  }
}

// ==========================================================================
// Helpers
// ==========================================================================

function formatearEuros(valor: number): string {
  return (
    new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(valor) + ' €'
  );
}

function aDate(d: Date | string): Date {
  return d instanceof Date ? d : new Date(d);
}

function formatearFecha(d: Date | string): string {
  const date = aDate(d);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
}

function formatearFechaSlug(d: Date | string): string {
  const date = aDate(d);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${date.getFullYear()}`;
}

function sanitizarNombreArchivo(nombre: string): string {
  return (
    nombre
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9-_]/g, '')
      .substring(0, 60) || 'Proyecto'
  );
}
