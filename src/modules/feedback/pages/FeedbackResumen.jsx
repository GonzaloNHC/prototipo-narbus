import React, { useState, useMemo, useEffect } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, RadialBarChart, RadialBar, Sector, PolarAngleAxis, AreaChart, Area
} from 'recharts';
import {
  Users, MessageSquare, Star, ThumbsUp, Brush, Clock, BarChart3, TrendingUp, Filter, Smile, Calendar, ArrowUpRight, AlertTriangle, Meh, Frown, Globe, CheckCircle
} from 'lucide-react';
import { useFeedback } from '../hooks/useFeedback';
import { useTheme } from '../../../context/ThemeContext';
import { getSernacClaims } from '../services/sernacService';
import { getFeedbackList } from '../services/feedbackService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { Download } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';

/* ─── Style tokens ─────────────────────────────────────────────────────── */
const INPUT_STYLE = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
  borderRadius: '0.75rem',
  padding: '0.65rem 1rem',
  color: 'var(--text-primary)',
  fontSize: '0.9rem',
  fontWeight: 600,
  outline: 'none',
  width: '100%',
  transition: 'all 0.2s ease',
  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
});

const Skeleton = ({ h = 28, w = '100%' }) => (
  <div style={{ height: h, width: w, borderRadius: 12, background: 'var(--border-color)', animation: 'pulse-soft 2s infinite ease-in-out' }} />
);

const StatCard = ({ icon: Icon, label, value, unit, color, loading, isDarkMode, subText, trend }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <div 
      className="premium-card animate-slide-up" 
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ 
        padding: '1.75rem', 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '1.25rem',
        background: isDarkMode 
          ? hovered ? 'rgba(30, 41, 59, 0.55)' : 'rgba(15, 23, 42, 0.35)' 
          : hovered ? '#ffffff' : 'rgba(255, 255, 255, 0.75)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: isDarkMode 
          ? hovered ? `1px solid ${color}` : '1px solid rgba(255, 255, 255, 0.08)' 
          : hovered ? `1px solid ${color}` : '1px solid rgba(15, 23, 42, 0.08)',
        borderRadius: '1.25rem',
        boxShadow: hovered 
          ? isDarkMode ? `0 12px 30px -10px ${color}45` : `0 12px 30px -10px ${color}30`
          : isDarkMode ? '0 8px 32px 0 rgba(0, 0, 0, 0.2)' : '0 8px 32px 0 rgba(31, 38, 135, 0.03)',
        transform: hovered ? 'translateY(-4px)' : 'translateY(0)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ 
          width: 48, 
          height: 48, 
          borderRadius: '1rem', 
          background: hovered ? `${color}25` : `${color}15`, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          border: `1px solid ${color}30`,
          transition: 'all 0.3s ease',
          boxShadow: hovered ? `0 0 15px ${color}30` : 'none'
        }}>
          <Icon size={24} style={{ color, transform: hovered ? 'scale(1.1) rotate(5deg)' : 'scale(1) rotate(0)', transition: 'all 0.3s ease' }} />
        </div>
        {trend && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.25rem', 
            color: trend > 0 ? '#10b981' : '#f43f5e',
            fontSize: '0.75rem',
            fontWeight: 700,
            background: trend > 0 ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)',
            padding: '0.25rem 0.6rem',
            borderRadius: '2rem'
          }}>
            {trend > 0 ? <ArrowUpRight size={14} /> : <TrendingUp size={14} style={{ transform: 'rotate(180deg)' }} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>{label}</p>
        {loading ? <Skeleton h={36} w="60%" /> : (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.25rem' }}>
            <span style={{ color: 'var(--text-primary)', fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{value}</span>
            {unit && <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>{unit}</span>}
          </div>
        )}
      </div>
      {subText && (
         <div style={{ 
           marginTop: 'auto', 
           fontSize: '0.75rem', 
           color: 'var(--text-secondary)', 
           fontWeight: 600,
           display: 'flex',
           alignItems: 'center',
           gap: '0.4rem'
         }}>
           {subText.includes('ALERTA') && <AlertTriangle size={12} color="#f43f5e" />}
           {subText}
         </div>
      )}
    </div>
  );
};

const FeedbackResumen = () => {
  const { isDarkMode } = useTheme();
  const [hoveredBar, setHoveredBar] = useState(null);
  const [evolutionMode, setEvolutionMode] = useState('month'); // 'month' or 'week'
  const { 
    loading, stats, timeAnalytics, timeGeneral, weekRecent, sourceAnalytics, categoryAnalytics, routeAnalytics, conductorAnalytics,
    filters, updateFilters, catalogs 
  } = useFeedback({ include_list: false });

  const [sernacStats, setSernacStats] = useState({ total: 0, resolved: 0, percentage: 0 });
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingNegativePdf, setIsGeneratingNegativePdf] = useState(false);
  const [reportLimit, setReportLimit] = useState(20);

  const handleDownloadReport = async () => {
    setIsGeneratingPdf(true);
    try {
      const rawParams = { ...filters, page: 1, limit: 5000 };
      const cleanParams = Object.fromEntries(Object.entries(rawParams).filter(([_, v]) => v !== '' && v !== null && v !== undefined));
      const res = await getFeedbackList(cleanParams);
      let allFeedbacks = res.data || [];

      // Helper para calcular promedios dinámicos
      const getAverage = (list, key) => {
        const valid = list.filter(item => item[key] !== null && item[key] !== undefined && !isNaN(Number(item[key])));
        if (valid.length === 0) return '0.00';
        const sum = valid.reduce((acc, item) => acc + Number(item[key]), 0);
        return (sum / valid.length).toFixed(2);
      };

      const promTotal = getAverage(allFeedbacks, 'total_punt_web');
      const promPuntualidad = getAverage(allFeedbacks, 'puntualidad');
      const promServicio = getAverage(allFeedbacks, 'servicio');
      const promCalidad = getAverage(allFeedbacks, 'calidad');
      const promLimpieza = getAverage(allFeedbacks, 'limpieza');
      const totalOpiniones = allFeedbacks.length;

      // Calcular Casos Críticos (Puntaje < 3.5 y con comentario)
      const criticos = allFeedbacks.filter(f => f.total_punt_web < 3.5 && f.opinion && f.opinion.trim() !== '');
      const totalCriticos = criticos.length;
      const contactadosCriticos = criticos.filter(f => f.contactado).length;
      const porcentajeContactados = totalCriticos > 0 ? ((contactadosCriticos / totalCriticos) * 100).toFixed(1) : 0;

      const doc = new jsPDF('p', 'mm', 'a4');
      
      // ==========================================
      // DISEÑO: BANNER SUPERIOR PREMIUM
      // ==========================================
      doc.setFillColor(15, 23, 42); // Slate 900
      doc.rect(0, 0, 210, 35, 'F');
      
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('INFORME DE CALIFICACIONES NARBUS', 14, 16);
      
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184); // Slate 400
      doc.setFont('helvetica', 'normal');
      doc.text('ChilePasajes | Recorrido | Kupos', 14, 24);
      
      const formatLocalDate = (dateStr) => {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-');
        return `${d}/${m}/${y}`;
      };

      let filtroTexto = 'Filtro: Histórico Completo';
      const dateParts = [];
      if (filters.fecha_inicio && filters.fecha_fin) {
        dateParts.push(`${formatLocalDate(filters.fecha_inicio)} al ${formatLocalDate(filters.fecha_fin)}`);
      } else if (filters.fecha_inicio) {
        dateParts.push(`Desde ${formatLocalDate(filters.fecha_inicio)}`);
      } else if (filters.fecha_fin) {
        dateParts.push(`Hasta ${formatLocalDate(filters.fecha_fin)}`);
      }
      
      const filterParts = [];
      if (dateParts.length > 0) {
        filterParts.push(`Periodo: ${dateParts.join('')}`);
      }
      if (filters.clasificacion) {
        filterParts.push(`Clasificación: ${filters.clasificacion}`);
      }
      if (filters.origen_web) {
        filterParts.push(`Origen: ${filters.origen_web}`);
      }
      
      filtroTexto = filterParts.length > 0 ? filterParts.join(' | ') : 'Filtro: Histórico Completo';

      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text(`Generado: ${new Date().toLocaleDateString('es-ES')}`, 196, 16, { align: 'right' });
      doc.setTextColor(56, 189, 248); // Sky 400
      doc.text(filtroTexto, 196, 24, { align: 'right' });
      
      let currentY = 45;

      // ==========================================
      // 1. KPI CARDS (RESUMEN ESTADÍSTICO)
      // ==========================================
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text('Métricas Globales', 14, currentY);
      currentY += 8;

      const drawCard = (x, y, w, h, title, value, titleColor, valColor, bgColor, borderColor) => {
        doc.setFillColor(...bgColor);
        doc.setDrawColor(...borderColor);
        doc.setLineWidth(0.5);
        doc.roundedRect(x, y, w, h, 2, 2, 'FD');
        
        doc.setFontSize(8);
        doc.setTextColor(...titleColor);
        doc.setFont('helvetica', 'bold');
        doc.text(title, x + 5, y + 7);
        
        doc.setFontSize(16);
        doc.setTextColor(...valColor);
        doc.setFont('helvetica', 'bold');
        doc.text(value, x + 5, y + 17);
      };

      const cardW = 57;
      const cardH = 24;
      const gapX = 4;
      const gapY = 4;

      // Fila 1
      drawCard(14, currentY, cardW, cardH, 'SCORE GENERAL', promTotal.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + cardW + gapX, currentY, cardW, cardH, 'PUNTUALIDAD', promPuntualidad.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + (cardW + gapX) * 2, currentY, cardW, cardH, 'SERVICIO / ATENCIÓN', promServicio.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      currentY += cardH + gapY;

      // Fila 2
      drawCard(14, currentY, cardW, cardH, 'CALIDAD DEL BUS', promCalidad.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + cardW + gapX, currentY, cardW, cardH, 'LIMPIEZA', promLimpieza.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + (cardW + gapX) * 2, currentY, cardW, cardH, 'VOLUMEN VIAJES', totalOpiniones.toString(), [100, 116, 139], [59, 130, 246], [240, 249, 255], [186, 230, 253]);
      currentY += cardH + gapY;

      // Fila 3: Gestiòn Crìtica (Ancha)
      drawCard(14, currentY, (cardW * 3) + (gapX * 2), cardH, 'GESTIÓN CRÍTICA (< 3.5)', `${contactadosCriticos} de ${totalCriticos} contactados (${porcentajeContactados}%)`, [225, 29, 72], [159, 18, 57], [254, 242, 242], [254, 205, 211]);
      
      currentY += cardH + 15;

      // ==========================================
      // 2. EXTRACCIÓN DE TOP COMENTARIOS Y VALORACIONES
      // ==========================================
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text('Análisis de Calificaciones Destacadas', 14, currentY);
      currentY += 6;

      const feedbacksWithComments = allFeedbacks.filter(f => f.opinion && f.opinion.trim() !== '');
      const feedbacksWithCommentsSortedAsc = [...feedbacksWithComments].sort((a, b) => a.total_punt_web - b.total_punt_web);
      
      let worstN = [];
      let bestN = [];
      
      if (feedbacksWithComments.length <= reportLimit) {
        worstN = [...feedbacksWithComments].sort((a, b) => a.total_punt_web - b.total_punt_web);
      } else {
        const worstN_raw = feedbacksWithCommentsSortedAsc.slice(0, reportLimit);
        const bestN_raw = feedbacksWithCommentsSortedAsc.slice(feedbacksWithCommentsSortedAsc.length - reportLimit).reverse();
        
        worstN = [...worstN_raw].sort((a, b) => a.total_punt_web - b.total_punt_web);
        bestN = [...bestN_raw].sort((a, b) => b.total_punt_web - a.total_punt_web);
      }

      const tableRows = [];

      const addRow = (f) => {
        const tripulacion = f.conductor1 || f.auxiliar || 'Tripulación no id.';
        const fecha = f.fecha_salida ? new Date(f.fecha_salida).toLocaleDateString('es-ES') : '-';
        const origen = f.origen_web || 'Desc.';
        const estado = f.contactado ? 'CONTACTADO' : 'PENDIENTE';
        const obs = f.observaciones && f.observaciones.trim() !== '' ? f.observaciones : 'Sin respuesta.';
        const opinionText = f.opinion && f.opinion.trim() !== '' ? f.opinion : '(Sin comentario escrito)';

        const reevalSolicitadaTexto = f.reevaluacion_solicitada ? 'SÍ' : 'NO';
        const reevaluadaTexto = f.re_evaluada ? 'SÍ' : 'NO';
        const reevalInfo = `Solicitada: ${reevalSolicitadaTexto}\nCompletada: ${reevaluadaTexto}`;

        tableRows.push([
          `${tripulacion}\nFecha: ${fecha} | Bus: ${f.bus || '-'}\nTicket: ${f.pasajes || '-'}`,
          `${f.total_punt_web}\n${origen}`,
          opinionText,
          `${estado}\n${obs}`,
          reevalInfo
        ]);
      };

      if (worstN.length > 0) {
        const titleText = feedbacksWithComments.length <= reportLimit
          ? `>> COMENTARIOS Y VALORACIONES REGISTRADAS (${worstN.length})`
          : `>> TOP ${reportLimit} OPORTUNIDADES DE MEJORA (MÁS BAJAS)`;
        tableRows.push([
          { 
            content: titleText, 
            colSpan: 5, 
            styles: { fillColor: [255, 255, 255], textColor: [225, 29, 72], fontStyle: 'bold', halign: 'left', fontSize: 10, cellPadding: { top: 8, bottom: 4, left: 2 } } 
          }
        ]);
        worstN.forEach(addRow);
      }

      if (bestN.length > 0) {
        tableRows.push([
          { 
            content: `>> TOP ${reportLimit} FELICITACIONES (MÁS ALTAS)`, 
            colSpan: 5, 
            styles: { fillColor: [255, 255, 255], textColor: [16, 185, 129], fontStyle: 'bold', halign: 'left', fontSize: 10, cellPadding: { top: 8, bottom: 4, left: 2 } } 
          }
        ]);
        bestN.forEach(addRow);
      }

      if (tableRows.length > 0) {
        autoTable(doc, {
          startY: currentY,
          head: [['Tripulación y Viaje', 'Nota', 'Comentario del Cliente', 'Estado Gestión', 'Re-evaluación']],
          body: tableRows,
          theme: 'plain',
          styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak', textColor: [51, 65, 85] },
          headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', lineWidth: 0.1, lineColor: [203, 213, 225] },
          bodyStyles: { lineWidth: { bottom: 0.1 }, lineColor: [226, 232, 240] },
          columnStyles: {
            0: { cellWidth: 42 },
            1: { cellWidth: 15, halign: 'center', fontStyle: 'bold' },
            2: { cellWidth: 60, fontStyle: 'italic' },
            3: { cellWidth: 35 },
            4: { cellWidth: 30 }
          },
          didParseCell: function(data) {
            // Eliminar bordes para las filas de título separadoras
            if (data.section === 'body' && data.row.raw.length === 1) {
              data.cell.styles.lineWidth = 0;
            }
            
            // Colorear Notas
            if (data.section === 'body' && data.column.index === 1 && typeof data.cell.raw === 'string') {
              const score = parseFloat(data.cell.raw);
              if (!isNaN(score)) {
                if (score >= 4) { data.cell.styles.textColor = [16, 185, 129]; }
                else if (score >= 3) { data.cell.styles.textColor = [245, 158, 11]; }
                else { data.cell.styles.textColor = [225, 29, 72]; }
              }
            }
            // Colorear Estado
            if (data.section === 'body' && data.column.index === 3 && typeof data.cell.raw === 'string') {
               if (data.cell.raw.includes('CONTACTADO')) {
                 data.cell.styles.textColor = [16, 185, 129]; 
               } else if (data.cell.raw.includes('PENDIENTE')) {
                 data.cell.styles.textColor = [245, 158, 11]; 
               }
            }
            // Colorear Re-evaluación
            if (data.section === 'body' && data.column.index === 4 && typeof data.cell.raw === 'string') {
               if (data.cell.raw.includes('Completada: SÍ')) {
                 data.cell.styles.textColor = [16, 185, 129]; // Verde
               } else if (data.cell.raw.includes('Solicitada: SÍ')) {
                 data.cell.styles.textColor = [168, 85, 247]; // Púrpura (Solicitada)
               } else {
                 data.cell.styles.textColor = [148, 163, 184]; // Gris
               }
            }
          }
        });
      } else {
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text('No hay registros de feedback en este periodo.', 14, currentY + 10);
      }
      
      doc.save('Informe_Feedback_Narbus.pdf');
    } catch (e) {
      console.error(e);
      alert('Error al generar el PDF. Revisa la consola para más detalles.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadNegativeReport = async () => {
    setIsGeneratingNegativePdf(true);
    try {
      const rawParams = { ...filters, page: 1, limit: 5000 };
      const cleanParams = Object.fromEntries(Object.entries(rawParams).filter(([_, v]) => v !== '' && v !== null && v !== undefined));
      const res = await getFeedbackList(cleanParams);
      let allFeedbacks = res.data || [];
      
      // Filtrar por valoraciones negativas (< 3.5) y con comentario
      const negativeFeedbacks = allFeedbacks.filter(f => f.total_punt_web < 3.5 && f.opinion && f.opinion.trim() !== '');
      
      // Ordenar de menor a mayor (las peores primero)
      const sortedNegatives = [...negativeFeedbacks].sort((a, b) => a.total_punt_web - b.total_punt_web);

      const getAverage = (list, key) => {
        const valid = list.filter(item => item[key] !== null && item[key] !== undefined && !isNaN(Number(item[key])));
        if (valid.length === 0) return '0.00';
        const sum = valid.reduce((acc, item) => acc + Number(item[key]), 0);
        return (sum / valid.length).toFixed(2);
      };

      const promTotal = getAverage(negativeFeedbacks, 'total_punt_web');
      const promPuntualidad = getAverage(negativeFeedbacks, 'puntualidad');
      const promServicio = getAverage(negativeFeedbacks, 'servicio');
      const promCalidad = getAverage(negativeFeedbacks, 'calidad');
      const promLimpieza = getAverage(negativeFeedbacks, 'limpieza');
      const totalOpiniones = negativeFeedbacks.length;

      // Calcular Casos Críticos (Puntaje < 3.5)
      const contactadosCriticos = negativeFeedbacks.filter(f => f.contactado).length;
      const porcentajeContactados = totalOpiniones > 0 ? ((contactadosCriticos / totalOpiniones) * 100).toFixed(1) : 0;

      const doc = new jsPDF('p', 'mm', 'a4');
      
      // ==========================================
      // DISEÑO: BANNER SUPERIOR PREMIUM - Tono Rojo/Rosa para alertas
      // ==========================================
      doc.setFillColor(159, 18, 57); // Rose 900
      doc.rect(0, 0, 210, 35, 'F');
      
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('INFORME DE VALORACIONES NEGATIVAS (< 3.5)', 14, 16);
      
      doc.setFontSize(9);
      doc.setTextColor(254, 205, 211); // Rose 200
      doc.setFont('helvetica', 'normal');
      doc.text('ChilePasajes | Recorrido | Kupos', 14, 24);
      
      const formatLocalDate = (dateStr) => {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-');
        return `${d}/${m}/${y}`;
      };

      let filtroTexto = 'Filtro: Histórico Completo';
      const dateParts = [];
      if (filters.fecha_inicio && filters.fecha_fin) {
        dateParts.push(`${formatLocalDate(filters.fecha_inicio)} al ${formatLocalDate(filters.fecha_fin)}`);
      } else if (filters.fecha_inicio) {
        dateParts.push(`Desde ${formatLocalDate(filters.fecha_inicio)}`);
      } else if (filters.fecha_fin) {
        dateParts.push(`Hasta ${formatLocalDate(filters.fecha_fin)}`);
      }
      
      const filterParts = [];
      if (dateParts.length > 0) {
        filterParts.push(`Periodo: ${dateParts.join('')}`);
      }
      if (filters.clasificacion) {
        filterParts.push(`Clasificación: ${filters.clasificacion}`);
      }
      if (filters.origen_web) {
        filterParts.push(`Origen: ${filters.origen_web}`);
      }
      
      filtroTexto = filterParts.length > 0 ? filterParts.join(' | ') : 'Filtro: Histórico Completo';

      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text(`Generado: ${new Date().toLocaleDateString('es-ES')}`, 196, 16, { align: 'right' });
      doc.setTextColor(254, 242, 242); // Rose 50
      doc.text(filtroTexto, 196, 24, { align: 'right' });
      
      let currentY = 45;

      // ==========================================
      // 1. KPI CARDS (RESUMEN ESTADÍSTICO DE NEGATIVOS)
      // ==========================================
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text('Métricas de Valoraciones Negativas', 14, currentY);
      currentY += 8;

      const drawCard = (x, y, w, h, title, value, titleColor, valColor, bgColor, borderColor) => {
        doc.setFillColor(...bgColor);
        doc.setDrawColor(...borderColor);
        doc.setLineWidth(0.5);
        doc.roundedRect(x, y, w, h, 2, 2, 'FD');
        
        doc.setFontSize(8);
        doc.setTextColor(...titleColor);
        doc.setFont('helvetica', 'bold');
        doc.text(title, x + 5, y + 7);
        
        doc.setFontSize(16);
        doc.setTextColor(...valColor);
        doc.setFont('helvetica', 'bold');
        doc.text(value, x + 5, y + 17);
      };

      const cardW = 57;
      const cardH = 24;
      const gapX = 4;
      const gapY = 4;

      // Fila 1
      drawCard(14, currentY, cardW, cardH, 'SCORE PROMEDIO', promTotal.toString(), [225, 29, 72], [159, 18, 57], [254, 242, 242], [254, 205, 211]);
      drawCard(14 + cardW + gapX, currentY, cardW, cardH, 'PROM. PUNTUALIDAD', promPuntualidad.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + (cardW + gapX) * 2, currentY, cardW, cardH, 'PROM. SERVICIO', promServicio.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      currentY += cardH + gapY;

      // Fila 2
      drawCard(14, currentY, cardW, cardH, 'PROM. CALIDAD BUS', promCalidad.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + cardW + gapX, currentY, cardW, cardH, 'PROM. LIMPIEZA', promLimpieza.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + (cardW + gapX) * 2, currentY, cardW, cardH, 'TOTAL REGISTROS', totalOpiniones.toString(), [225, 29, 72], [159, 18, 57], [254, 242, 242], [254, 205, 211]);
      currentY += cardH + gapY;

      // Fila 3: Gestión Crítica (Ancha)
      drawCard(14, currentY, (cardW * 3) + (gapX * 2), cardH, 'ESTADO DE GESTIÓN CRÍTICA', `${contactadosCriticos} de ${totalOpiniones} contactados (${porcentajeContactados}%)`, [159, 18, 57], [15, 23, 42], [254, 244, 243], [254, 226, 222]);
      
      currentY += cardH + 15;

      // ==========================================
      // 2. DETALLE DE VALORACIONES NEGATIVAS
      // ==========================================
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text('Detalle de Calificaciones Negativas', 14, currentY);
      currentY += 6;

      const tableRows = [];

      sortedNegatives.forEach((f) => {
        const tripulacion = f.conductor1 || f.auxiliar || 'Tripulación no id.';
        const fecha = f.fecha_salida ? new Date(f.fecha_salida).toLocaleDateString('es-ES') : '-';
        const origen = f.origen_web || 'Desc.';
        const estado = f.contactado ? 'CONTACTADO' : 'PENDIENTE';
        const obs = f.observaciones && f.observaciones.trim() !== '' ? f.observaciones : 'Sin respuesta.';
        const opinionText = f.opinion && f.opinion.trim() !== '' ? f.opinion : '(Sin comentario escrito)';

        const reevalSolicitadaTexto = f.reevaluacion_solicitada ? 'SÍ' : 'NO';
        const reevaluadaTexto = f.re_evaluada ? 'SÍ' : 'NO';
        const reevalInfo = `Solicitada: ${reevalSolicitadaTexto}\nCompletada: ${reevaluadaTexto}`;

        tableRows.push([
          `${tripulacion}\nFecha: ${fecha} | Bus: ${f.bus || '-'}\nTicket: ${f.pasajes || '-'}`,
          `${f.total_punt_web}\n${origen}`,
          opinionText,
          `${estado}\n${obs}`,
          reevalInfo
        ]);
      });

      if (tableRows.length > 0) {
        autoTable(doc, {
          startY: currentY,
          head: [['Tripulación y Viaje', 'Nota', 'Comentario del Cliente', 'Estado Gestión', 'Re-evaluación']],
          body: tableRows,
          theme: 'plain',
          styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak', textColor: [51, 65, 85] },
          headStyles: { fillColor: [254, 242, 242], textColor: [159, 18, 57], fontStyle: 'bold', lineWidth: 0.1, lineColor: [254, 205, 211] },
          bodyStyles: { lineWidth: { bottom: 0.1 }, lineColor: [226, 232, 240] },
          columnStyles: {
            0: { cellWidth: 42 },
            1: { cellWidth: 15, halign: 'center', fontStyle: 'bold' },
            2: { cellWidth: 60, fontStyle: 'italic' },
            3: { cellWidth: 35 },
            4: { cellWidth: 30 }
          },
          didParseCell: function(data) {
            // Colorear Notas
            if (data.section === 'body' && data.column.index === 1 && typeof data.cell.raw === 'string') {
              data.cell.styles.textColor = [225, 29, 72];
            }
            // Colorear Estado
            if (data.section === 'body' && data.column.index === 3 && typeof data.cell.raw === 'string') {
               if (data.cell.raw.includes('CONTACTADO')) {
                 data.cell.styles.textColor = [16, 185, 129]; 
               } else if (data.cell.raw.includes('PENDIENTE')) {
                 data.cell.styles.textColor = [245, 158, 11]; 
               }
            }
            // Colorear Re-evaluación
            if (data.section === 'body' && data.column.index === 4 && typeof data.cell.raw === 'string') {
               if (data.cell.raw.includes('Completada: SÍ')) {
                 data.cell.styles.textColor = [16, 185, 129]; // Verde
               } else if (data.cell.raw.includes('Solicitada: SÍ')) {
                 data.cell.styles.textColor = [168, 85, 247]; // Púrpura (Solicitada)
               } else {
                 data.cell.styles.textColor = [148, 163, 184]; // Gris
               }
            }
          }
        });
      } else {
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text('No hay valoraciones negativas registradas en este periodo.', 14, currentY + 10);
      }
      
      doc.save('Valoraciones_Negativas_Narbus.pdf');
    } catch (e) {
      console.error(e);
      alert('Error al generar el PDF. Revisa la consola para más detalles.');
    } finally {
      setIsGeneratingNegativePdf(false);
    }
  };

  useEffect(() => {
    const fetchSernacData = async () => {
      try {
        const claims = await getSernacClaims({ limit: 1000 });
        if (Array.isArray(claims)) {
          const total = claims.length;
          const resolved = claims.filter(c => c.resolucion && c.resolucion.trim() !== '').length;
          const percentage = total > 0 ? (resolved / total) * 100 : 0;
          setSernacStats({ total, resolved, percentage });
        }
      } catch (error) {
        console.error('Error fetching SERNAC stats:', error);
      }
    };
    fetchSernacData();
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    updateFilters({ [name]: value });
  };

  const { inicio, fin } = useMemo(() => ({
    inicio: filters.fecha_inicio,
    fin: filters.fecha_fin
  }), [filters.fecha_inicio, filters.fecha_fin]);

  const classification = useMemo(() => {
    const s = Number(stats?.promedio_total || 0);
    let label = 'CRÍTICO', color = '#f43f5e', bg = isDarkMode ? 'rgba(244,63,94,0.1)' : '#fff1f2';
    if (s >= 4.5) { label = 'EXCELENTE'; color = '#10b981'; bg = isDarkMode ? 'rgba(16,185,129,0.1)' : '#f0fdf4'; }
    else if (s >= 4.0) { label = 'MUY BUENO'; color = '#3b82f6'; bg = isDarkMode ? 'rgba(59,130,246,0.1)' : '#eff6ff'; }
    else if (s >= 3.5) { label = 'BUENO'; color = '#f59e0b'; bg = isDarkMode ? 'rgba(245,158,11,0.1)' : '#fffbeb'; }
    else if (s >= 3.0) { label = 'REGULAR'; color = '#ec4899'; bg = isDarkMode ? 'rgba(236,72,153,0.1)' : '#fdf2f8'; }
    
    let Icon = Frown;
    if (s >= 4.0) Icon = Smile;
    else if (s >= 3.0) Icon = Meh;
    
    return { label, color, bg, Icon };
  }, [stats?.promedio_total, isDarkMode]);

  const radialData = useMemo(() => [
    { name: 'Limpieza', score: stats?.promedio_limpieza || 0, fill: '#f59e0b', id: 0 },
    { name: 'Servicio', score: stats?.promedio_servicio || 0, fill: '#ec4899', id: 1 },
    { name: 'Calidad', score: stats?.promedio_calidad || 0, fill: '#06b6d4', id: 2 },
    { name: 'Puntualidad', score: stats?.promedio_puntualidad || 0, fill: '#8b5cf6', id: 3 },
  ].map(d => ({ 
    ...d, 
    value: (Number(d.score) / 5) * 100,
  })), [stats]);

  const evolutionData = useMemo(() => 
    evolutionMode === 'month' ? timeGeneral : weekRecent
  , [evolutionMode, timeGeneral, weekRecent]);

  const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

  const criticalRoute = routeAnalytics && routeAnalytics.length > 0 
    ? [...routeAnalytics].sort((a, b) => a.promedio - b.promedio)[0]
    : null;

  const bellData = useMemo(() => {
    if (!conductorAnalytics || conductorAnalytics.length === 0) return { points: [], mean: 0, stdDev: 0 };
    
    const scores = conductorAnalytics.map(c => Number(c.promedio));
    const n = scores.length;
    const mean = scores.reduce((a, b) => a + b, 0) / n;
    const stdDev = Math.sqrt(scores.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n) || 0.4;
    
    const points = [];
    for (let x = 1.0; x <= 5.0; x += 0.1) {
      const exponent = -Math.pow(x - mean, 2) / (2 * Math.pow(stdDev, 2));
      const y = (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.pow(Math.E, exponent);
      points.push({
        score: x.toFixed(1),
        probabilidad: y,
      });
    }
    return { points, mean, stdDev };
  }, [conductorAnalytics]);

  return (
    <div style={{ 
      padding: '2.5rem', 
      minHeight: '100vh', 
      background: isDarkMode 
        ? 'radial-gradient(circle at 50% 0%, #17172c 0%, #0a0b10 70%, #020408 100%)' 
        : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', 
      transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)' 
    }}>
      
      {/* Header Section */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'flex-start', 
        marginBottom: '3rem',
        flexWrap: 'wrap',
        gap: '2rem'
      }}>
        <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <PageTitle icon={Star} title="Calificaciones y Feedback de Clientes" subtitle="Monitoreo en tiempo real de la satisfacción del cliente." color="#fbbf24" />
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              background: isDarkMode ? 'rgba(15, 23, 42, 0.5)' : '#fff', 
              padding: '0.5rem 1rem', 
              borderRadius: '0.75rem', 
              border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid var(--border-color)',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
            }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>CANTIDAD TOP:</span>
              <input 
                type="number" 
                min="1" 
                max="200" 
                value={reportLimit} 
                onChange={(e) => setReportLimit(Number(e.target.value))}
                style={{ width: '45px', background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 800, outline: 'none', fontSize: '0.9rem' }} 
              />
            </div>
            
            <button 
              onClick={handleDownloadReport} 
              disabled={isGeneratingPdf}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem', width: 'fit-content',
                background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', color: '#fff', border: 'none', borderRadius: '0.75rem',
                padding: '0.7rem 1.25rem', fontSize: '0.85rem', fontWeight: 700, cursor: isGeneratingPdf ? 'wait' : 'pointer',
                opacity: isGeneratingPdf ? 0.7 : 1, transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
                boxShadow: '0 4px 15px rgba(59,130,246,0.3)',
                transform: 'translateY(0)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(59,130,246,0.45)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(59,130,246,0.3)';
              }}
            >
              <Download size={16} />
              {isGeneratingPdf ? 'Generando PDF...' : 'Descargar Informe'}
            </button>
 
            <button 
              onClick={handleDownloadNegativeReport} 
              disabled={isGeneratingNegativePdf}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.6rem', width: 'fit-content',
                background: 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)', color: '#fff', border: 'none', borderRadius: '0.75rem',
                padding: '0.7rem 1.25rem', fontSize: '0.85rem', fontWeight: 700, cursor: isGeneratingNegativePdf ? 'wait' : 'pointer',
                opacity: isGeneratingNegativePdf ? 0.7 : 1, transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
                boxShadow: '0 4px 15px rgba(225,29,72,0.3)',
                transform: 'translateY(0)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(225,29,72,0.45)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(225,29,72,0.3)';
              }}
            >
              <AlertTriangle size={16} />
              {isGeneratingNegativePdf ? 'Generando PDF...' : 'Descargar Valoraciones Negativas'}
            </button>
          </div>
        </div>
        
        {/* Date Filters */}
        <div className="glass-card animate-in" style={{ 
          display: 'flex', 
          gap: '1.5rem', 
          padding: '1.25rem 2rem',
          alignItems: 'center',
          background: isDarkMode ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(15, 23, 42, 0.08)',
          borderRadius: '1.25rem',
          boxShadow: isDarkMode ? '0 12px 40px 0 rgba(0, 0, 0, 0.25)' : '0 12px 40px 0 rgba(31, 38, 135, 0.04)',
        }}>
          <div 
            style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', cursor: 'pointer' }}
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              if (input) {
                try { input.showPicker(); } catch (err) {}
              }
            }}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer' }}>Desde</span>
            <div style={{ position: 'relative' }}>
              <input 
                type="date" 
                name="fecha_inicio" 
                value={filters.fecha_inicio} 
                onChange={handleFilterChange} 
                style={{ ...INPUT_STYLE(isDarkMode), width: '175px', paddingLeft: '2.6rem', cursor: 'pointer' }} 
              />
              <Calendar size={14} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6', pointerEvents: 'none' }} />
            </div>
          </div>
          <div style={{ width: 1, height: 32, background: isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)', margin: '0 0.25rem' }}></div>
          <div 
            style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', cursor: 'pointer' }}
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              if (input) {
                try { input.showPicker(); } catch (err) {}
              }
            }}
          >
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer' }}>Hasta</span>
            <div style={{ position: 'relative' }}>
              <input 
                type="date" 
                name="fecha_fin" 
                value={filters.fecha_fin} 
                onChange={handleFilterChange} 
                style={{ ...INPUT_STYLE(isDarkMode), width: '175px', paddingLeft: '2.6rem', cursor: 'pointer' }} 
              />
              <Calendar size={14} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6', pointerEvents: 'none' }} />
            </div>
          </div>
          <div style={{ width: 1, height: 32, background: isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)', margin: '0 0.25rem' }}></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Clasificación</span>
            <div style={{ position: 'relative' }}>
              <select 
                name="clasificacion" 
                value={filters.clasificacion} 
                onChange={handleFilterChange} 
                style={{ ...INPUT_STYLE(isDarkMode), width: '185px', paddingLeft: '2.6rem', appearance: 'none' }} 
              >
                <option value="">Todas</option>
                {catalogs?.clasificaciones?.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <Filter size={14} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
            </div>
          </div>
          <div style={{ width: 1, height: 32, background: isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)', margin: '0 0.25rem' }}></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Origen</span>
            <div style={{ position: 'relative' }}>
              <select 
                name="origen_web" 
                value={filters.origen_web} 
                onChange={handleFilterChange} 
                style={{ ...INPUT_STYLE(isDarkMode), width: '185px', paddingLeft: '2.6rem', appearance: 'none' }} 
              >
                <option value="">Todos</option>
                {catalogs?.origenes?.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              <Globe size={14} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#3b82f6' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <StatCard icon={MessageSquare} label="Volumen Total" value={stats?.cantidad_total || '0'} unit="Opiniones" color="#3b82f6" loading={loading} isDarkMode={isDarkMode} />
        <StatCard icon={ThumbsUp} label="Score General" value={stats?.promedio_total || '0'} unit="/ 5.0" color="#f59e0b" loading={loading} isDarkMode={isDarkMode} />
        <StatCard 
          icon={CheckCircle} 
          label="Reclamos" 
          value={sernacStats.total || '0'} 
          unit="Casos" 
          color="#10b981" 
          loading={loading} 
          isDarkMode={isDarkMode} 
          subText={`${sernacStats.percentage.toFixed(1)}% Resueltos exitosamente`} 
        />
        <StatCard 
          icon={AlertTriangle} 
          label="Ruta Peor Evaluada" 
          value={criticalRoute ? criticalRoute.label : 'N/A'} 
          unit={criticalRoute ? `(${criticalRoute.promedio})` : ''} 
          color="#f43f5e" 
          loading={loading} 
          isDarkMode={isDarkMode} 
          subText="ALERTA: Se requiere revisión de servicio" 
        />
      </div>

      {/* Main Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2rem', marginBottom: '2rem' }}>
        
        {/* Radar Satisfaction Card */}
        <div 
          id="chart-desglose" 
          className="premium-card animate-slide-up" 
          style={{ 
            padding: '2.5rem',
            background: isDarkMode ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(15, 23, 42, 0.08)',
            borderRadius: '1.5rem',
            boxShadow: isDarkMode ? '0 12px 40px 0 rgba(0, 0, 0, 0.25)' : '0 12px 40px 0 rgba(31, 38, 135, 0.04)',
            transition: 'all 0.3s ease'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
             <div>
               <h3 style={{ color: 'var(--text-primary)', fontSize: '1.35rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Desglose de Calidad</h3>
               <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0', fontWeight: 500 }}>Promedio ponderado por categoría</p>
             </div>
             <div style={{ 
               padding: '0.6rem 1.25rem', 
               borderRadius: '2rem', 
               background: classification.bg, 
               color: classification.color, 
               fontWeight: 800, 
               fontSize: '0.8rem',
               border: `1px solid ${classification.color}25`,
               letterSpacing: '0.05em',
               boxShadow: `0 0 15px ${classification.color}15`
             }}>
                {classification.label}
             </div>
          </div>
 
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '2rem', alignItems: 'center' }}>
            <div style={{ height: 320, position: 'relative', minHeight: 0, minWidth: 0 }}>
                <div style={{ 
                  position: 'absolute', 
                  width: '140px',
                  height: '140px',
                  left: 'calc(50% - 70px)',
                  top: 'calc(50% - 70px)',
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  zIndex: 1,
                  pointerEvents: 'none',
                  background: isDarkMode ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.75)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  borderRadius: '50%',
                  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid rgba(15, 23, 42, 0.05)',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)'
                }}>
                    <classification.Icon size={32} style={{ 
                       color: classification.color, 
                       marginBottom: '0.25rem',
                       filter: `drop-shadow(0 0 8px ${classification.color}66)` 
                      }} />
                   <span style={{ fontSize: '2.25rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.03em', lineHeight: '2.25rem' }}>{stats?.promedio_total || '0.0'}</span>
                   <span style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.15em', marginTop: '0.25rem' }}>Promedio</span>
                </div>
                <div style={{ width: '100%', height: '100%', position: 'relative', zIndex: 2 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart 
                      innerRadius="55%" 
                      outerRadius="100%" 
                      data={radialData} 
                      startAngle={90} 
                      endAngle={450}
                    >
                      <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                      <RadialBar 
                        minAngle={15} 
                        clockWise={true} 
                        dataKey="value" 
                        background={{ fill: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f1f5f9' }}
                        cornerRadius={10}
                      />
                      <Tooltip 
                        cursor={false}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="glass-card" style={{ 
                                padding: '0.75rem 1.25rem', 
                                boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                                background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                                border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)',
                                borderRadius: '10px'
                              }}>
                                <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 800, color: data.fill, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{data.name}</p>
                                <p style={{ margin: '0.25rem 0 0', fontSize: '1.35rem', fontWeight: 900, color: 'var(--text-primary)' }}>{data.score} <span style={{fontSize:'0.85rem', opacity: 0.6}}>/ 5.0</span></p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
            </div>
 
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {[
                { label: 'Puntualidad', value: stats?.promedio_puntualidad, color: '#8b5cf6', icon: Clock, grad: 'linear-gradient(90deg, #7c3aed, #a78bfa)' },
                { label: 'Servicio', value: stats?.promedio_servicio, color: '#ec4899', icon: ThumbsUp, grad: 'linear-gradient(90deg, #db2777, #f472b6)' },
                { label: 'Calidad', value: stats?.promedio_calidad, color: '#06b6d4', icon: Star, grad: 'linear-gradient(90deg, #0891b2, #22d3ee)' },
                { label: 'Limpieza', value: stats?.promedio_limpieza, color: '#f59e0b', icon: Brush, grad: 'linear-gradient(90deg, #d97706, #fbbf24)' },
              ].map((item, idx) => (
                <div key={idx} style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '0.6rem',
                  padding: '0.85rem 1.1rem',
                  borderRadius: '1rem',
                  background: isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(15, 23, 42, 0.02)',
                  border: isDarkMode ? '1px solid rgba(255,255,255,0.03)' : '1px solid rgba(15, 23, 42, 0.03)',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'default'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : 'rgba(15, 23, 42, 0.04)';
                  e.currentTarget.style.transform = 'translateX(6px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(15, 23, 42, 0.02)';
                  e.currentTarget.style.transform = 'translateX(0)';
                }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ 
                        width: 28, 
                        height: 28, 
                        borderRadius: '0.5rem', 
                        background: `${item.color}15`, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        border: `1px solid ${item.color}25`
                      }}>
                        <item.icon size={14} style={{ color: item.color }} />
                      </div>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{item.label}</span>
                    </div>
                    <span style={{ fontSize: '1rem', fontWeight: 900, color: item.color }}>{Number(item.value || 0).toFixed(2)}</span>
                  </div>
                  <div style={{ width: '100%', height: 6, background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                    <div style={{ 
                      width: `${(item.value / 5) * 100}%`, 
                      height: '100%', 
                      background: item.grad,
                      borderRadius: 10,
                      boxShadow: `0 0 8px ${item.color}40`,
                      transition: 'width 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)'
                    }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
 
        {/* Temporal Evolution Card */}
        <div 
          className="premium-card animate-slide-up" 
          style={{ 
            padding: '2.5rem',
            background: isDarkMode ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(15, 23, 42, 0.08)',
            borderRadius: '1.5rem',
            boxShadow: isDarkMode ? '0 12px 40px 0 rgba(0, 0, 0, 0.25)' : '0 12px 40px 0 rgba(31, 38, 135, 0.04)',
            transition: 'all 0.3s ease'
          }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
               <div>
                  <h3 style={{ color: 'var(--text-primary)', fontSize: '1.35rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Evolución del Servicio</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0', fontWeight: 500 }}>
                    {evolutionMode === 'month' ? 'Tendencia histórica mensual' : 'Desempeño semanal'}
                  </p>
               </div>
               <div style={{ 
                 display: 'flex', 
                 background: isDarkMode ? 'rgba(15, 23, 42, 0.5)' : 'rgba(15, 23, 42, 0.05)', 
                 padding: '0.25rem', 
                 borderRadius: '0.75rem',
                 border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(15,23,42,0.05)'
               }}>
                 {['month', 'week'].map(mode => (
                   <button
                     key={mode}
                     onClick={() => setEvolutionMode(mode)}
                     style={{
                       padding: '0.5rem 1rem',
                       borderRadius: '0.6rem',
                       border: 'none',
                       fontSize: '0.75rem',
                       fontWeight: 800,
                       cursor: 'pointer',
                       transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                       background: evolutionMode === mode 
                         ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' 
                         : 'transparent',
                       color: evolutionMode === mode ? '#fff' : 'var(--text-secondary)',
                       boxShadow: evolutionMode === mode ? '0 4px 12px rgba(59,130,246,0.3)' : 'none'
                     }}
                   >
                     {mode === 'month' ? 'Mensual' : 'Semanal'}
                   </button>
                 ))}
               </div>
            </div>
            <div style={{ height: 280, minHeight: 0, minWidth: 0 }}>
               {loading ? <Skeleton h={280} /> : (
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={evolutionData}>
                        <defs>
                          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                            <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.2} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} />
                        <XAxis 
                          dataKey="label" 
                          axisLine={{ stroke: '#475569', strokeWidth: 1 }} 
                          tickLine={false} 
                          tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 10, fontWeight: 600}} 
                          tickFormatter={(val) => evolutionMode === 'week' ? val.split('-W')[1] : val}
                        />
                        <YAxis axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 11, fontWeight: 600}} domain={[0, 5]} />
                        <Tooltip 
                          cursor={{fill: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'}} 
                          contentStyle={{
                            background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
                            backdropFilter: 'blur(12px)',
                            WebkitBackdropFilter: 'blur(12px)',
                            borderRadius: 12, 
                            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)', 
                            boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                            color: isDarkMode ? '#f8fafc' : '#0f172a',
                            fontSize: '0.85rem'
                          }} 
                          itemStyle={{ color: isDarkMode ? '#cbd5e1' : '#1e293b' }}
                          labelStyle={{ color: isDarkMode ? '#94a3b8' : '#475569', fontWeight: 'bold' }}
                          formatter={(value) => [Number(value).toFixed(2), 'Puntaje']}
                          labelFormatter={(label) => evolutionMode === 'week' ? `Semana ${label}` : label}
                        />
                        <Bar 
                          dataKey="promedio" 
                          fill="url(#barGradient)" 
                          stroke="#3b82f6"
                          strokeWidth={1}
                          radius={[8, 8, 0, 0]} 
                          barSize={evolutionMode === 'week' ? 40 : 24} 
                        />
                    </BarChart>
                 </ResponsiveContainer>
               )}
            </div>
        </div>
      </div>
 
      {/* PERFORMANCE GAUSSIAN BELL - FULL WIDTH */}
      <div 
        className="premium-card animate-slide-up" 
        style={{ 
          padding: '2.5rem', 
          marginBottom: '2.5rem',
          background: isDarkMode ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(15, 23, 42, 0.08)',
          borderRadius: '1.5rem',
          boxShadow: isDarkMode ? '0 12px 40px 0 rgba(0, 0, 0, 0.25)' : '0 12px 40px 0 rgba(31, 38, 135, 0.04)',
          transition: 'all 0.3s ease'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem' }}>
          <div>
            <h3 style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 900, margin: 0, letterSpacing: '-0.02em' }}>Distribución de Desempeño Flota</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: '0.5rem 0 0', fontWeight: 500 }}>
              Análisis estadístico de la densidad de puntuación. Media: <span style={{color: '#3b82f6', fontWeight: 800}}>{bellData.mean?.toFixed(2)}</span>
            </p>
          </div>
          <div style={{ background: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(15, 23, 42, 0.05)', padding: '0.75rem 1.25rem', borderRadius: '1rem', border: '1px solid var(--border-color)' }}>
             <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Desviación Estándar: </span>
             <span style={{ fontSize: '0.9rem', fontWeight: 900, color: 'var(--text-primary)' }}>{bellData.stdDev?.toFixed(3)}</span>
          </div>
        </div>
 
        <div style={{ height: 280, minHeight: 0, minWidth: 0, position: 'relative' }}>
           {loading ? <Skeleton h={280} /> : (
              <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={bellData.points} margin={{ top: 20, right: 30, left: 0, bottom: 10 }}>
                    <defs>
                      <linearGradient id="bellGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                        <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#3b82f6" floodOpacity="0.3" />
                        <stop offset="0%" stopColor="#f43f5e" />
                        <stop offset="40%" stopColor="#f59e0b" />
                        <stop offset="70%" stopColor="#3b82f6" />
                        <stop offset="100%" stopColor="#10b981" />
                      </linearGradient>
                      <filter id="bellGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#3b82f6" floodOpacity="0.3" />
                      </filter>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'} />
                    <XAxis 
                      dataKey="score" 
                      tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                      ticks={['1.0', '2.0', '3.0', '4.0', '5.0']}
                    />
                    <YAxis hide domain={[0, 'dataMax + 0.2']} />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="glass-card" style={{ 
                              padding: '1rem', 
                              boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                              background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                              border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.08)',
                              borderRadius: '10px'
                            }}>
                              <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Puntaje Estimado</p>
                              <p style={{ margin: '0.25rem 0 0', fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-primary)' }}>{data.score} <Star size={16} fill="#f59e0b" stroke="none" style={{display:'inline', verticalAlign:'middle', marginLeft: '0.25rem'}} /></p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="probabilidad" 
                      stroke="url(#lineGrad)" 
                      strokeWidth={4}
                      fillOpacity={1} 
                      fill="url(#bellGradient)" 
                      filter="url(#bellGlow)"
                      animationDuration={2500}
                    />
                 </AreaChart>
              </ResponsiveContainer>
           )}
           {/* Median Indicator Line */}
           {!loading && (
             <div style={{ 
               position: 'absolute', 
               left: `${((bellData.mean - 1) / 4) * 100}%`, 
               top: 0, 
               bottom: 40, 
               width: 2, 
               borderLeft: '2px dashed rgba(59, 130, 246, 0.5)',
               display: 'flex',
               flexDirection: 'column',
               alignItems: 'center',
               zIndex: 5
             }}>
                <div style={{ 
                  background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', 
                  color: '#fff', 
                  fontSize: '0.65rem', 
                  fontWeight: 900, 
                  padding: '0.35rem 0.75rem', 
                  borderRadius: '2rem', 
                  transform: 'translateY(-100%)',
                  boxShadow: '0 4px 10px rgba(59,130,246,0.3)',
                  letterSpacing: '0.05em'
                }}>
                  MEDIA: {bellData.mean?.toFixed(2)}
                </div>
                <div style={{ 
                  width: 8, 
                  height: 8, 
                  borderRadius: '50%', 
                  background: '#3b82f6', 
                  boxShadow: '0 0 10px #3b82f6', 
                  position: 'absolute', 
                  top: 0 
                }} />
             </div>
           )}
        </div>
      </div>
 
      {/* Distribution Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
        
        {/* Source Distribution Card */}
        <div 
          className="premium-card animate-slide-up" 
          style={{ 
            padding: '2.5rem',
            background: isDarkMode ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(15, 23, 42, 0.08)',
            borderRadius: '1.5rem',
            boxShadow: isDarkMode ? '0 12px 40px 0 rgba(0, 0, 0, 0.25)' : '0 12px 40px 0 rgba(31, 38, 135, 0.04)',
            transition: 'all 0.3s ease'
          }}
        >
           <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.35rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Canales de Entrada</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0', fontWeight: 500 }}>Distribución por origen de datos</p>
           </div>
           <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
              <div style={{ height: 220, width: '50%', minHeight: 0, minWidth: 0 }}>
                 {loading ? <Skeleton h={220} /> : (
                   <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={sourceAnalytics.length > 0 ? sourceAnalytics : [{label: 'Sin Datos', cantidad: 1}]} 
                          dataKey="cantidad" 
                          nameKey="label"
                          innerRadius={65} 
                          outerRadius={90} 
                          paddingAngle={6}
                          cornerRadius={6}
                          stroke="none"
                        >
                          {sourceAnalytics.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                      </PieChart>
                   </ResponsiveContainer>
                 )}
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                 {sourceAnalytics.map((item, index) => (
                    <div 
                      key={item.label} 
                      style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        padding: '0.85rem 1.25rem', 
                        borderRadius: '1rem', 
                        background: isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(15, 23, 42, 0.02)',
                        border: isDarkMode ? '1px solid rgba(255,255,255,0.03)' : '1px solid rgba(15, 23, 42, 0.03)',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : 'rgba(15, 23, 42, 0.04)';
                        e.currentTarget.style.transform = 'scale(1.02)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(15, 23, 42, 0.02)';
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ 
                          width: 12, 
                          height: 12, 
                          borderRadius: '50%', 
                          background: PIE_COLORS[index % PIE_COLORS.length],
                          boxShadow: `0 0 8px ${PIE_COLORS[index % PIE_COLORS.length]}60`
                        }} />
                        <span style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700 }}>{item.label}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 900, fontSize: '1rem', display: 'block' }}>{item.cantidad}</span>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600 }}>{( (item.cantidad / (stats?.cantidad_total || 1)) * 100 ).toFixed(1)}%</span>
                      </div>
                    </div>
                 ))}
              </div>
           </div>
        </div>
 
        {/* Route Performance Highlights */}
        <div 
          className="premium-card animate-slide-up" 
          style={{ 
            padding: '2.5rem',
            background: isDarkMode ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.75)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(15, 23, 42, 0.08)',
            borderRadius: '1.5rem',
            boxShadow: isDarkMode ? '0 12px 40px 0 rgba(0, 0, 0, 0.25)' : '0 12px 40px 0 rgba(31, 38, 135, 0.04)',
            transition: 'all 0.3s ease'
          }}
        >
           <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.35rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Ranking de Rutas</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0', fontWeight: 500 }}>Top 5 rutas con mayor participación</p>
           </div>
           <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {routeAnalytics.slice(0, 5).map((route, idx) => (
                <div 
                  key={idx} 
                  style={{ 
                    padding: '1.1rem 1.25rem', 
                    borderRadius: '1.25rem', 
                    background: isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(15, 23, 42, 0.02)',
                    border: isDarkMode ? '1px solid rgba(255,255,255,0.03)' : '1px solid rgba(15, 23, 42, 0.03)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = isDarkMode ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = isDarkMode ? '0 4px 20px rgba(0,0,0,0.2)' : '0 4px 20px rgba(0,0,0,0.03)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(15, 23, 42, 0.02)';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ 
                      width: 36, 
                      height: 36, 
                      borderRadius: '50%', 
                      background: idx === 0 
                        ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' 
                        : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', 
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.9rem',
                      fontWeight: 900,
                      boxShadow: idx === 0 ? '0 4px 10px rgba(245,158,11,0.3)' : '0 4px 10px rgba(59,130,246,0.2)'
                    }}>
                      {idx + 1}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{route.label}</p>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{route.cantidad} opiniones registradas</p>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'flex-end' }}>
                       <Star size={14} fill="#f59e0b" stroke="none" />
                       <span style={{ fontWeight: 900, color: 'var(--text-primary)', fontSize: '1.25rem', letterSpacing: '-0.02em' }}>{route.promedio}</span>
                    </div>
                    <div style={{ width: 70, height: 6, background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#e2e8f0', borderRadius: 10, marginTop: '0.4rem', overflow: 'hidden' }}>
                       <div style={{ 
                         width: `${(route.promedio / 5) * 100}%`, 
                         height: '100%', 
                         background: route.promedio > 4 ? 'linear-gradient(90deg, #10b981, #34d399)' : 'linear-gradient(90deg, #f59e0b, #fbbf24)',
                         borderRadius: 10
                       }}></div>
                    </div>
                  </div>
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default FeedbackResumen;
