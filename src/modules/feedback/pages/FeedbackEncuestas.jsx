import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, Eye, Search, Filter, RefreshCw, ClipboardList, 
  Star, Compass, Calendar, Award, MessageSquare, ShieldAlert, Edit2, Trash2,
  PhoneCall, Download, MoreVertical, UserCheck
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import { getEncuestasList, deleteEncuesta } from '../services/feedbackService';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import PageTitle from '../../../components/ui/PageTitle';

const StatCard = ({ icon: Icon, label, value, unit, color, loading, isDarkMode, onClick, clickable }) => (
  <div 
    className="premium-card animate-slide-up" 
    onClick={onClick}
    style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between',
      padding: '1.5rem',
      minHeight: '110px',
      cursor: clickable ? 'pointer' : 'default',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      transform: 'translateY(0)',
      border: clickable ? `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'}` : undefined
    }}
    onMouseEnter={(e) => {
      if (clickable) {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = isDarkMode 
          ? '0 12px 20px rgba(0,0,0,0.4), 0 0 0 1px var(--brand-primary)' 
          : '0 12px 20px rgba(0,0,0,0.06), 0 0 0 1px var(--brand-primary)';
      }
    }}
    onMouseLeave={(e) => {
      if (clickable) {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }
    }}
  >
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </span>
      {loading ? (
        <div style={{ width: '60px', height: '28px', background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#e5e7eb', borderRadius: '4px' }} className="animate-pulse"></div>
      ) : (
        <span style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}>
          {value}
          {unit && <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{unit}</span>}
        </span>
      )}
    </div>
    <div style={{ 
      width: '48px', 
      height: '48px', 
      borderRadius: '1rem', 
      background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f3f4f6', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      color: color || 'var(--brand-primary)',
      border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e5e7eb',
      transition: 'all 0.2s'
    }}>
      <Icon size={22} />
    </div>
  </div>
);

const FeedbackEncuestas = () => {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  
  const [encuestas, setEncuestas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [surveyToDelete, setSurveyToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [openActionsId, setOpenActionsId] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const dateFilteredEncuestas = useMemo(() => {
    return encuestas.filter(e => {
      let matchesDate = true;
      if (startDate || endDate) {
        const createdDateStr = (e.creado_en || '').substring(0, 10); // "YYYY-MM-DD"
        if (startDate && createdDateStr < startDate) {
          matchesDate = false;
        }
        if (endDate && createdDateStr > endDate) {
          matchesDate = false;
        }
      }
      return matchesDate;
    });
  }, [encuestas, startDate, endDate]);

  useEffect(() => {
    const closeActionsMenu = () => setOpenActionsId(null);
    document.addEventListener('click', closeActionsMenu);
    return () => document.removeEventListener('click', closeActionsMenu);
  }, []);

  const handleDeleteClick = (encuesta) => {
    setSurveyToDelete(encuesta);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!surveyToDelete) return;
    setDeleting(true);
    try {
      await deleteEncuesta(surveyToDelete.id);
      alert('¡Encuesta eliminada permanentemente con éxito!');
      setDeleteModalOpen(false);
      setSurveyToDelete(null);
      fetchEncuestas(); // Recargar el listado y KPIs
    } catch (err) {
      console.error('Error deleting survey:', err);
      alert('Ocurrió un error al intentar eliminar la encuesta.');
    } finally {
      setDeleting(false);
    }
  };
  
  useEffect(() => {
    fetchEncuestas();
  }, []);

  const fetchEncuestas = async () => {
    setLoading(true);
    try {
      const data = await getEncuestasList(1, 5000);
      setEncuestas(data || []);
    } catch (err) {
      console.error('Error fetching encuestas:', err);
    } finally {
      setLoading(false);
    }
  };

  const downloadExecutivePDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const today = new Date().toLocaleDateString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // 1. Encabezado corporativo premium (Diseño Minimalista Ecológico - Ahorro de Tinta)
      doc.setFillColor(245, 158, 11); // Amber Accent Bar
      doc.rect(0, 35, 210, 1.5, 'F');

      // Título
      doc.setTextColor(15, 23, 42); // Slate-900 Navy
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('NARBUS - INFORME GERENCIAL DE SATISFACCIÓN', 14, 18);

      // Subtítulo / Metadata
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(75, 85, 99); // Slate-600 grey
      let dateRangeStr = 'Todos los registros';
      if (startDate && endDate) {
        dateRangeStr = `${startDate} a ${endDate}`;
      } else if (startDate) {
        dateRangeStr = `Desde ${startDate}`;
      } else if (endDate) {
        dateRangeStr = `Hasta ${endDate}`;
      }
      doc.text(`Fecha de Emisión: ${today}  |  Rango: ${dateRangeStr}`, 14, 25);
      doc.text('Módulo de Feedback de Pasajeros y Calidad de Servicio a Bordo', 14, 30);

      // Calcular los promedios restantes de calificaciones de la encuesta
      const promClima = completadasCount > 0 
        ? (dateFilteredEncuestas.reduce((acc, e) => acc + (e.calificacion_climatizacion || 0), 0) / completadasCount).toFixed(1) 
        : '0.0';

      const promConduccion = completadasCount > 0 
        ? (dateFilteredEncuestas.reduce((acc, e) => acc + (e.calificacion_conduccion || 0), 0) / completadasCount).toFixed(1) 
        : '0.0';

      const promAtencion = completadasCount > 0 
        ? (dateFilteredEncuestas.reduce((acc, e) => acc + (e.calificacion_atencion || 0), 0) / completadasCount).toFixed(1) 
        : '0.0';

      // 2. Sección de KPIs en Bloques (Resumen Ejecutivo)
      // Left colored vertical indicator bar for Section 1 Title
      doc.setFillColor(15, 23, 42);
      doc.rect(14, 46.2, 1.5, 4.5, 'F');
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('1. RESUMEN DE PARTICIPACIÓN Y CONTACTOS', 18, 50);

      // Fila 1: Resumen de Contactabilidad (5 Tarjetas) - Estilo Aéreo Premium
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.2);

      // Card 1: TOTAL CONTACTADOS
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, 56, 27, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(59, 130, 246); // Blue left stripe
      doc.rect(14, 56, 1.5, 22, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(107, 114, 128);
      doc.text('TOTAL CONTACTADOS', 17, 62);
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${totalCount} Pax`, 17, 72);

      // Card 2: COMPLETADAS
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(45, 56, 27, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(16, 185, 129); // Emerald left stripe
      doc.rect(45, 56, 1.5, 22, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(107, 114, 128);
      doc.text('COMPLETADAS', 48, 62);
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${completadasCount}`, 48, 72);

      // Card 3: YA CONTACTADOS
      const yaContactadoCount = dateFilteredEncuestas.filter(e => e.estado === 'YA_CONTACTADO').length;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(76, 56, 27, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(99, 102, 241); // Indigo left stripe
      doc.rect(76, 56, 1.5, 22, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(107, 114, 128);
      doc.text('YA CONTACTADOS', 79, 62);
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${yaContactadoCount}`, 79, 72);

      // Card 4: RELLAMADAS
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(107, 56, 27, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(245, 158, 11); // Amber left stripe
      doc.rect(107, 56, 1.5, 22, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(107, 114, 128);
      doc.text('RELLAMADAS AGEND.', 110, 62);
      doc.setFontSize(10);
      doc.setTextColor(245, 158, 11);
      doc.text(`${pendingCount}`, 110, 72);

      // Card 5: NO CONTESTA
      const noContestaCount = dateFilteredEncuestas.filter(e => e.estado === 'NO_CONTESTA').length;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(138, 56, 27, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(107, 114, 128); // Slate left stripe
      doc.rect(138, 56, 1.5, 22, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(107, 114, 128);
      doc.text('NO CONTESTA', 141, 62);
      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.text(`${noContestaCount}`, 141, 72);

      // Card 6: NO DESEA PARTICIPAR
      const noDeseaCount = dateFilteredEncuestas.filter(e => e.estado === 'NO_DESEA').length;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(169, 56, 27, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(239, 68, 68); // Red left stripe
      doc.rect(169, 56, 1.5, 22, 'F');
      doc.setFontSize(5.5);
      doc.setTextColor(107, 114, 128);
      doc.text('RECHAZARON PART.', 172, 62);
      doc.setFontSize(10);
      doc.setTextColor(239, 68, 68);
      doc.text(`${noDeseaCount}`, 172, 72);

      // Fila 2: Índices de Satisfacción Promedio (5 Tarjetas)
      doc.setFillColor(15, 23, 42);
      doc.rect(14, 84.2, 1.5, 4.5, 'F');
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('2. ÍNDICES DE SATISFACCIÓN PROMEDIO (ESCALA 1.0 A 5.0)', 18, 88);

      // Card 1: LIMPIEZA
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(14, 94, 34, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(16, 185, 129); // Emerald
      doc.rect(14, 94, 1.5, 22, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(107, 114, 128);
      doc.text('PROM. LIMPIEZA', 17, 100);
      doc.setFontSize(10.5);
      doc.setTextColor(16, 185, 129);
      doc.text(`${promLimpieza} / 5.0`, 17, 110);

      // Card 2: CLIMA
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(51, 94, 34, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(6, 182, 212); // Cyan
      doc.rect(51, 94, 1.5, 22, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(107, 114, 128);
      doc.text('PROM. CLIMA', 54, 100);
      doc.setFontSize(10.5);
      doc.setTextColor(6, 182, 212);
      doc.text(`${promClima} / 5.0`, 54, 110);

      // Card 3: CONDUCCIÓN
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(88, 94, 34, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(139, 92, 246); // Violet
      doc.rect(88, 94, 1.5, 22, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(107, 114, 128);
      doc.text('PROM. CONDUCCIÓN', 91, 100);
      doc.setFontSize(10.5);
      doc.setTextColor(139, 92, 246);
      doc.text(`${promConduccion} / 5.0`, 91, 110);

      // Card 4: ATENCIÓN
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(125, 94, 34, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(236, 72, 153); // Pink
      doc.rect(125, 94, 1.5, 22, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(107, 114, 128);
      doc.text('PROM. ATENCIÓN', 128, 100);
      doc.setFontSize(10.5);
      doc.setTextColor(236, 72, 153);
      doc.text(`${promAtencion} / 5.0`, 128, 110);

      // Card 5: CALIDAD GENERAL
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(162, 94, 34, 22, 1.5, 1.5, 'FD');
      doc.setFillColor(245, 158, 11); // Amber
      doc.rect(162, 94, 1.5, 22, 'F');
      doc.setFontSize(6.5);
      doc.setTextColor(107, 114, 128);
      doc.text('CALIDAD GENERAL', 165, 100);
      doc.setFontSize(10.5);
      doc.setTextColor(217, 119, 6);
      doc.text(`${promCalidad} / 5.0`, 165, 110);

      // 3. Tabla Desglose Detallado
      doc.setFillColor(15, 23, 42);
      doc.rect(14, 122.2, 1.5, 4.5, 'F');
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('3. DESGLOSE DETALLADO DE OPINIONES DE PASAJEROS', 18, 126);

      // Generar filas para la tabla autotable ordenadas por: Completada, Rellamar, No Contesta, No Desea
      const getEstadoWeight = (estado) => {
        if (!estado || estado === 'COMPLETADA') return 1;
        if (estado === 'RELLAMAR') return 2;
        if (estado === 'NO_DESEA') return 3;
        if (estado === 'NO_CONTESTA') return 4;
        return 5;
      };

      const sortedEncuestas = [...dateFilteredEncuestas].sort((a, b) => {
        const wA = getEstadoWeight(a.estado);
        const wB = getEstadoWeight(b.estado);
        if (wA !== wB) return wA - wB;
        return new Date(b.creado_en) - new Date(a.creado_en);
      });

      const filteredEncuestasForTable = sortedEncuestas.filter(e => 
        e.estado !== 'NO_CONTESTA' && e.estado !== 'NO_DESEA'
      );

      const tableData = filteredEncuestasForTable.map(e => {
        let estadoLabel = 'Completada';
        if (e.estado === 'RELLAMAR') {
          const dateStr = e.fecha_rellamada 
            ? new Date(e.fecha_rellamada).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
            : '';
          estadoLabel = `Rellamar (${dateStr})`;
        } else if (e.estado === 'YA_CONTACTADO') {
          estadoLabel = 'Ya Contactado';
        }

        const formatRating = (val) => (val !== null && val !== undefined) ? `${val}.0` : '-';
        const ratings = `• Limpieza: ${formatRating(e.calificacion_limpieza)}\n• Clima: ${formatRating(e.calificacion_climatizacion)}\n• Conducción: ${formatRating(e.calificacion_conduccion)}\n• Atención: ${formatRating(e.calificacion_atencion)}\n• Calidad Gral: ${formatRating(e.calificacion_calidad_general)}`;

        // Extraer todos los comentarios y opiniones ingresados por el pasajero
        const commentsList = [];
        if (e.experiencia_comentario && e.experiencia_comentario.trim()) {
          commentsList.push(`Exp: "${e.experiencia_comentario.trim()}"`);
        }
        if (e.transporte_anterior_comentario && e.transporte_anterior_comentario.trim()) {
          commentsList.push(`Transp: "${e.transporte_anterior_comentario.trim()}"`);
        }
        if (e.sugerencia_horario_salida && e.sugerencia_horario_salida.trim()) {
          commentsList.push(`Surg. Salida: "${e.sugerencia_horario_salida.trim()}"`);
        }
        if (e.sugerencia_horario_llegada && e.sugerencia_horario_llegada.trim()) {
          commentsList.push(`Surg. Llegada: "${e.sugerencia_horario_llegada.trim()}"`);
        }

        let opinion = 'Sin comentarios';
        if (e.estado === 'RELLAMAR') {
          opinion = '(Llamada agendada para más tarde)';
        } else if (e.estado === 'YA_CONTACTADO') {
          opinion = '(Ya cuenta con encuesta contestada)';
        } else if (commentsList.length > 0) {
          opinion = commentsList.join('\n\n');
        }

        return [
          `#${e.id_pasaje}`,
          e.nombre_pasajero || 'N/A',
          e.origen_viaje ? e.origen_viaje.replace(/_/g, ' ') : 'N/A',
          estadoLabel,
          ratings,
          opinion
        ];
      });

      autoTable(doc, {
        startY: 132,
        head: [['ID Pasaje', 'Cliente', 'Origen Viaje', 'Estado / Contacto', 'Calificaciones', 'Comentarios / Opinión']],
        body: tableData,
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 4,
          lineColor: [229, 231, 235],
          lineWidth: 0.1
        },
        headStyles: {
          fillColor: [243, 244, 246], // Light Slate Grey background (Toner Saver)
          textColor: [15, 23, 42], // Slate dark gray/black #0f172a
          fontSize: 8.5,
          fontStyle: 'bold',
          halign: 'left',
          cellPadding: 5
        },
        bodyStyles: {
          valign: 'top'
        },
        columnStyles: {
          0: { cellWidth: 16, fontStyle: 'bold' },
          1: { cellWidth: 25 },
          2: { cellWidth: 24 },
          3: { cellWidth: 27 },
          4: { cellWidth: 28 },
          5: { cellWidth: 62 }
        },
        theme: 'striped',
        margin: { top: 10, left: 14, right: 14, bottom: 15 },
        didParseCell: function(data) {
          if (data.section === 'body') {
            // Columna 3: Estado / Contacto - Colorear dinámicamente
            if (data.column.index === 3) {
              const statusText = data.cell.text.join('\n');
              if (statusText.startsWith('Completada')) {
                data.cell.styles.textColor = [16, 185, 129]; // Emerald Green
                data.cell.styles.fontStyle = 'bold';
              } else if (statusText.startsWith('Rellamar')) {
                data.cell.styles.textColor = [245, 158, 11]; // Amber/Orange
                data.cell.styles.fontStyle = 'bold';
              } else if (statusText.startsWith('Ya Contactado')) {
                data.cell.styles.textColor = [99, 102, 241]; // Indigo
                data.cell.styles.fontStyle = 'bold';
              }
            }

            // Columna 5: Comentarios / Opinión - Resaltar sugerencias (Gris claro para impresión B&W de alta visibilidad)
            if (data.column.index === 5) {
              const cellText = data.cell.text.join('\n');
              if (cellText.includes('Surg. Salida') || cellText.includes('Surg. Llegada')) {
                data.cell.styles.fillColor = [243, 244, 246]; // Light Grey background #f3f4f6 (excellent B&W print shade)
              }
            }
          }
        },
        didDrawCell: function(data) {
          if (data.section === 'body' && data.column.index === 5) {
            const cellText = data.cell.text.join('\n');
            if (cellText.includes('Surg. Salida') || cellText.includes('Surg. Llegada')) {
              // Dibujar un recuadro limpio en Gris Oscuro en el contorno de la celda
              doc.setDrawColor(15, 23, 42); // Navy Slate
              doc.setLineWidth(0.35);
              doc.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, 'S');

              // Dibujar una franja lateral de acento de 1.5mm en Slate Oscuro
              doc.setFillColor(15, 23, 42);
              doc.rect(data.cell.x, data.cell.y, 1.5, data.cell.height, 'F');
            }
          }
        },
        didDrawPage: function(data) {
          // Pie de página con numeración
          doc.setFontSize(8);
          doc.setTextColor(150, 150, 150);
          doc.text(
            `Página ${data.pageNumber} de ${doc.internal.getNumberOfPages()}`, 
            doc.internal.pageSize.width / 2, 
            doc.internal.pageSize.height - 10, 
            { align: 'center' }
          );
        }
      });

      // Descargar el documento PDF
      doc.save(`Reporte_Gerencial_Satisfaccion_Narbus_${new Date().toISOString().split('T')[0]}.pdf`);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Hubo un error al generar el PDF: ' + error.message);
    }
  };

  // Filtrado de encuestas según término de búsqueda (id_pasaje) y filtro de estado, ordenadas por Completada, Rellamar, No Contesta, No desea participar
  // Reset page when search, status filter or dates change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, startDate, endDate]);

  const filteredEncuestas = useMemo(() => {
    return dateFilteredEncuestas
      .filter(e => {
        const matchesSearch = !searchTerm.trim() || (e.id_pasaje || '').toLowerCase().includes(searchTerm.toLowerCase());
        
        let matchesStatus = true;
        if (statusFilter === 'COMPLETADA') {
          matchesStatus = e.estado === 'COMPLETADA' || !e.estado;
        } else if (statusFilter === 'YA_CONTACTADO') {
          matchesStatus = e.estado === 'YA_CONTACTADO';
        } else if (statusFilter === 'NO_CONTESTA') {
          matchesStatus = e.estado === 'NO_CONTESTA';
        } else if (statusFilter === 'NO_DESEA') {
          matchesStatus = e.estado === 'NO_DESEA';
        } else if (statusFilter === 'RELLAMAR') {
          matchesStatus = e.estado === 'RELLAMAR';
        }
        
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const getWeight = (st) => {
          if (!st || st === 'COMPLETADA') return 1;
          if (st === 'YA_CONTACTADO') return 2;
          if (st === 'RELLAMAR') return 3;
          if (st === 'NO_DESEA') return 4;
          if (st === 'NO_CONTESTA') return 5;
          return 6;
        };
        const wA = getWeight(a.estado);
        const wB = getWeight(b.estado);
        if (wA !== wB) return wA - wB;
        return new Date(b.creado_en) - new Date(a.creado_en);
      });
  }, [dateFilteredEncuestas, searchTerm, statusFilter]);

  // Paginated encuestas
  const paginatedEncuestas = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredEncuestas.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredEncuestas, currentPage]);

  const totalPages = Math.ceil(filteredEncuestas.length / itemsPerPage);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, currentPage + 2);
      if (start === 1) {
        end = maxVisible;
      } else if (end === totalPages) {
        start = totalPages - maxVisible + 1;
      }
      for (let i = start; i <= end; i++) pages.push(i);
    }
    return pages;
  };

  // Cálculo dinámico de KPIs basados en el listado filtrado por fecha (para consistencia global)
  const totalCount = dateFilteredEncuestas.length;
  const completadasCount = dateFilteredEncuestas.filter(e => e.estado === 'COMPLETADA' || !e.estado).length;
  const pendingCount = dateFilteredEncuestas.filter(e => e.estado === 'RELLAMAR').length;
  
  const promCalidad = completadasCount > 0 
    ? (dateFilteredEncuestas.reduce((acc, e) => acc + (e.calificacion_calidad_general || 0), 0) / completadasCount).toFixed(1) 
    : '0.0';

  const promLimpieza = completadasCount > 0 
    ? (dateFilteredEncuestas.reduce((acc, e) => acc + (e.calificacion_limpieza || 0), 0) / completadasCount).toFixed(1) 
    : '0.0';

  const pctNuevos = completadasCount > 0
    ? ((dateFilteredEncuestas.filter(e => e.historial_pasajero === 'PRIMER_VIAJE').length / completadasCount) * 100).toFixed(0)
    : '0';

  return (
    <>
      <div style={{ padding: '2.5rem' }}>
      
      {/* Header Central */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <PageTitle icon={ClipboardList} title="Encuestas de Satisfacción" subtitle="Dashboard analítico e historial de encuestas aplicadas a los pasajeros a bordo." color="#3b82f6" />
        
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            onClick={fetchEncuestas} 
            className="icon-button" 
            style={{ padding: '0.75rem' }} 
            title="Refrescar datos"
            disabled={loading}
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          
          <button 
            onClick={downloadExecutivePDF}
            style={{ 
              padding: '0.75rem 1.25rem', 
              borderRadius: '0.75rem', 
              background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff', 
              color: 'var(--text-primary)', 
              border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #d1d5db', 
              fontWeight: 700, 
              fontSize: '0.85rem',
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#f3f4f6';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <Download size={18} /> Reporte Gerencial PDF
          </button>

          <button 
            onClick={() => navigate('/feedback/encuestas/nueva')}
            style={{ 
              padding: '0.75rem 1.25rem', 
              borderRadius: '0.75rem', 
              background: 'var(--brand-primary)', 
              color: 'white', 
              border: 'none', 
              fontWeight: 700, 
              fontSize: '0.85rem',
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem',
              cursor: 'pointer',
              boxShadow: '0 4px 12px var(--brand-primary-light)',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <Plus size={18} /> Registrar Encuesta
          </button>
        </div>
      </div>

      {/* Grid de KPIs Estadísticos */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <StatCard 
          icon={ClipboardList} 
          label="Total Encuestas" 
          value={totalCount} 
          unit="enc" 
          color="#3b82f6" 
          loading={loading} 
          isDarkMode={isDarkMode} 
          onClick={() => setStatusFilter('ALL')}
          clickable={true}
        />
        <StatCard 
          icon={PhoneCall} 
          label="Llamadas Pendientes" 
          value={pendingCount} 
          unit="pnd" 
          color="#f59e0b" 
          loading={loading} 
          isDarkMode={isDarkMode} 
          onClick={() => setStatusFilter(statusFilter === 'RELLAMAR' ? 'ALL' : 'RELLAMAR')}
          clickable={true}
        />
        <StatCard 
          icon={Star} 
          label="Calidad General" 
          value={promCalidad} 
          unit="/ 5.0" 
          color="#fbbf24" 
          loading={loading} 
          isDarkMode={isDarkMode} 
          onClick={() => setStatusFilter('COMPLETADA')}
          clickable={true}
        />
        <StatCard 
          icon={Award} 
          label="Limpieza Promedio" 
          value={promLimpieza} 
          unit="/ 5.0" 
          color="#10b981" 
          loading={loading} 
          isDarkMode={isDarkMode} 
          onClick={() => setStatusFilter('COMPLETADA')}
          clickable={true}
        />
        <StatCard 
          icon={Compass} 
          label="Pasajeros Nuevos" 
          value={pctNuevos} 
          unit="%" 
          color="#8b5cf6" 
          loading={loading} 
          isDarkMode={isDarkMode} 
          onClick={() => setStatusFilter('COMPLETADA')}
          clickable={true}
        />
      </div>

      {/* Sección Filtros e Historial */}
      <div className="premium-card" style={{ padding: '2rem' }}>
        
        {/* Barra de Filtros */}
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column',
          gap: '1.25rem', 
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800 }}>
              Historial de Encuestas a Bordo
            </h3>
            
            {/* Status Pills */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: 'Todos', count: totalCount, color: 'var(--brand-primary)' },
                { id: 'COMPLETADA', label: 'Completadas', count: completadasCount, color: '#10b981' },
                { id: 'YA_CONTACTADO', label: 'Ya Contactado', count: dateFilteredEncuestas.filter(e => e.estado === 'YA_CONTACTADO').length, color: '#6366f1' },
                { id: 'NO_CONTESTA', label: 'No Contesta', count: dateFilteredEncuestas.filter(e => e.estado === 'NO_CONTESTA').length, color: '#6b7280' },
                { id: 'NO_DESEA', label: 'No desea participar', count: dateFilteredEncuestas.filter(e => e.estado === 'NO_DESEA').length, color: '#ef4444' },
                { id: 'RELLAMAR', label: 'Llamar más Tarde', count: pendingCount, color: '#f59e0b' }
              ].map((pill) => {
                const isActive = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    onClick={() => setStatusFilter(pill.id)}
                    style={{
                      padding: '0.55rem 1rem',
                      borderRadius: '0.75rem',
                      border: 'none',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      background: isActive 
                        ? (pill.id === 'ALL' ? 'var(--brand-primary)' : pill.color)
                        : (isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#f3f4f6'),
                      color: isActive 
                        ? '#fff' 
                        : 'var(--text-secondary)',
                      border: isDarkMode 
                        ? `1px solid ${isActive ? 'transparent' : 'rgba(255, 255, 255, 0.06)'}`
                        : `1px solid ${isActive ? 'transparent' : '#e5e7eb'}`,
                      transition: 'all 0.2s',
                      boxShadow: isActive ? `0 4px 12px ${pill.id === 'ALL' ? 'var(--brand-primary-light)' : pill.color + '30'}` : 'none'
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';
                        e.currentTarget.style.color = 'var(--text-primary)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#f3f4f6';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }
                    }}
                  >
                    {pill.label}
                    <span style={{
                      padding: '0.1rem 0.4rem',
                      borderRadius: '0.35rem',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      background: isActive 
                        ? 'rgba(255, 255, 255, 0.2)' 
                        : (isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'),
                      color: isActive ? '#fff' : 'var(--text-primary)'
                    }}>
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1.5rem',
            flexWrap: 'wrap',
            paddingTop: '1rem',
            borderTop: isDarkMode ? '1px dashed rgba(255, 255, 255, 0.08)' : '1px dashed #e2e8f0'
          }}>
            {/* Rango de Fechas */}
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Desde:</span>
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={(e) => setStartDate(e.target.value)} 
                  style={{
                    padding: '0.45rem 0.75rem',
                    background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
                    borderRadius: '0.65rem',
                    color: 'var(--text-primary)',
                    fontSize: '0.82rem',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = 'var(--brand-primary)'}
                  onBlur={(e) => e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'var(--border-color)'}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Hasta:</span>
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)} 
                  style={{
                    padding: '0.45rem 0.75rem',
                    background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
                    borderRadius: '0.65rem',
                    color: 'var(--text-primary)',
                    fontSize: '0.82rem',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = 'var(--brand-primary)'}
                  onBlur={(e) => e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'var(--border-color)'}
                />
              </div>

              {(startDate || endDate) && (
                <button
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '0.65rem',
                    background: isDarkMode ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    color: '#ef4444',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  Limpiar Fechas
                </button>
              )}
            </div>

            {/* Search Input */}
            <div style={{ position: 'relative', width: '250px' }}>
              <input 
                type="text" 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
                placeholder="Buscar por ID de Pasaje..." 
                style={{
                  width: '100%',
                  padding: '0.55rem 1rem 0.55rem 2.5rem',
                  background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
                  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  transition: 'all 0.2s'
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = 'var(--brand-primary)'}
                onBlur={(e) => e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'var(--border-color)'}
              />
              <div style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }}>
                <Search size={16} />
              </div>
            </div>
          </div>
        </div>

        {/* Tabla del Historial */}
        <div style={{ overflowX: 'auto', margin: '0 -2rem 0', borderTop: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f3f4f6' }}>
          {loading ? (
            <div style={{ padding: '4rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', color: 'var(--text-secondary)' }}>
              <RefreshCw size={24} className="animate-spin" />
              <span>Cargando historial de encuestas...</span>
            </div>
          ) : paginatedEncuestas.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#f9fafb', borderBottom: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f3f4f6' }}>
                  <th style={{ padding: '1.25rem 2rem', fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>ID Pasaje</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Origen Viaje</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Estado / Contacto</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', textAlign: 'center' }}>Limpieza</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', textAlign: 'center' }}>Clima</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', textAlign: 'center' }}>Conducción</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', textAlign: 'center' }}>Atención</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', textAlign: 'center' }}>Calidad</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Fecha Registro</th>
                  <th style={{ padding: '1.25rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', textAlign: 'left', width: '240px', minWidth: '240px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedEncuestas.map((e, index) => (
                  <tr 
                    key={e.id || index} 
                    className="hover-row"
                    style={{ 
                      borderBottom: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f3f4f6',
                      background: index % 2 === 0 ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.01)' : '#f9fafb'),
                      position: 'relative',
                      zIndex: openActionsId === e.id ? 100 : 1,
                      transform: openActionsId === e.id ? 'translateZ(0)' : undefined
                    }}
                  >
                    <td style={{ padding: '1.5rem 2rem', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      #{e.id_pasaje}
                    </td>
                    <td style={{ padding: '1.5rem 1rem', fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {e.origen_viaje ? e.origen_viaje.replace(/_/g, ' ') : 'N/A'}
                    </td>
                    
                    {/* Columna de Estado / Contacto */}
                    <td style={{ padding: '1.5rem 1rem' }}>
                      {e.estado === 'RELLAMAR' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <span style={{ 
                            padding: '0.25rem 0.5rem', 
                            borderRadius: '0.35rem', 
                            fontSize: '0.82rem', 
                            fontWeight: 800,
                            background: 'rgba(245, 158, 11, 0.1)',
                            color: '#f59e0b',
                            display: 'inline-block',
                            width: 'fit-content'
                          }}>
                            Llamar más Tarde
                          </span>
                          {e.fecha_rellamada && (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                              <Calendar size={10} />
                              {new Date(e.fecha_rellamada).toLocaleDateString('es-CL', { 
                                day: '2-digit', 
                                month: '2-digit', 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                          )}
                        </div>
                      ) : e.estado === 'YA_CONTACTADO' ? (
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.35rem', 
                          fontSize: '0.82rem', 
                          fontWeight: 800,
                          background: 'rgba(99, 102, 241, 0.1)',
                          color: '#6366f1',
                          display: 'inline-block',
                          width: 'fit-content'
                        }}>
                          Ya Contactado
                        </span>
                      ) : e.estado === 'NO_CONTESTA' ? (
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.35rem', 
                          fontSize: '0.82rem', 
                          fontWeight: 800,
                          background: 'rgba(107, 114, 128, 0.1)',
                          color: '#6b7280',
                          display: 'inline-block',
                          width: 'fit-content'
                        }}>
                          No Contesta
                        </span>
                      ) : e.estado === 'NO_DESEA' ? (
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.35rem', 
                          fontSize: '0.82rem', 
                          fontWeight: 800,
                          background: 'rgba(239, 68, 68, 0.1)',
                          color: '#ef4444',
                          display: 'inline-block',
                          width: 'fit-content'
                        }}>
                          No desea participar
                        </span>
                      ) : (
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.35rem', 
                          fontSize: '0.82rem', 
                          fontWeight: 800,
                          background: 'rgba(16, 185, 129, 0.1)',
                          color: '#10b981',
                          display: 'inline-block',
                          width: 'fit-content'
                        }}>
                          Completada
                        </span>
                      )}
                    </td>
                    
                    {/* Calificaciones */}
                    {[
                      e.calificacion_limpieza, 
                      e.calificacion_climatizacion, 
                      e.calificacion_conduccion, 
                      e.calificacion_atencion, 
                      e.calificacion_calidad_general
                    ].map((rating, idx) => (
                      <td key={idx} style={{ padding: '1.5rem 1rem', textAlign: 'center' }}>
                        {rating !== null && rating !== undefined ? (
                          <span style={{ 
                            padding: '0.4rem 0.8rem', 
                            borderRadius: '0.5rem', 
                            fontSize: '0.88rem', 
                            fontWeight: 800,
                            background: rating >= 4 ? 'rgba(16, 185, 129, 0.1)' : (rating >= 3.0 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)'),
                            color: rating >= 4 ? '#10b981' : (rating >= 3.0 ? '#f59e0b' : '#ef4444')
                          }}>
                            {Number(rating).toFixed(1)} ★
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: 600 }}>-</span>
                        )}
                      </td>
                    ))}
                    
                    <td style={{ padding: '1.5rem 1rem', fontSize: '0.92rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                      {new Date(e.creado_en).toLocaleDateString('es-CL', {
                        day: '2-digit', month: '2-digit', year: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    
                    <td style={{ 
                      padding: '1.5rem 1rem', 
                      textAlign: 'left', 
                      position: 'relative',
                      zIndex: openActionsId === e.id ? 50 : 1,
                      width: '240px',
                      minWidth: '240px'
                    }}>
                      <div style={{ position: 'relative', display: 'inline-block' }}>
                        <button
                          onClick={(evt) => {
                            evt.stopPropagation();
                            setOpenActionsId(openActionsId === e.id ? null : e.id);
                          }}
                          title="Acciones"
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '0.65rem',
                            background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff',
                            border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s'
                          }}
                        >
                          <MoreVertical size={18} />
                        </button>

                        {openActionsId === e.id && (
                          <div
                            onClick={(evt) => evt.stopPropagation()}
                            style={{
                              position: 'absolute',
                              left: '42px', // Abre a la derecha del botón
                              top: '-10px', // Alineado verticalmente con el botón
                              width: 170,
                              zIndex: 100,
                              padding: '0.4rem',
                              borderRadius: '0.75rem',
                              background: isDarkMode ? '#111827' : '#fff',
                              border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid var(--border-color)',
                              boxShadow: isDarkMode ? '5px 5px 30px rgba(0,0,0,0.5)' : '5px 5px 30px rgba(15,23,42,0.15)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.15rem'
                            }}
                          >
                          <button
                            onClick={() => {
                              setOpenActionsId(null);
                              navigate(`/feedback/encuestas/${e.id}`);
                            }}
                            style={{
                              padding: '0.65rem 0.75rem',
                              border: 'none',
                              borderRadius: '0.55rem',
                              background: 'transparent',
                              color: 'var(--text-primary)',
                              fontSize: '0.85rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.6rem',
                              textAlign: 'left'
                            }}
                          >
                            <Eye size={15} /> Ver
                          </button>
                          <button
                            onClick={() => {
                              setOpenActionsId(null);
                              navigate(`/feedback/encuestas/editar/${e.id}`);
                            }}
                            style={{
                              padding: '0.65rem 0.75rem',
                              border: 'none',
                              borderRadius: '0.55rem',
                              background: 'transparent',
                              color: '#d97706',
                              fontSize: '0.85rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.6rem',
                              textAlign: 'left'
                            }}
                          >
                            <Edit2 size={15} /> Editar
                          </button>
                          <button
                            onClick={() => {
                              setOpenActionsId(null);
                              handleDeleteClick(e);
                            }}
                            style={{
                              padding: '0.65rem 0.75rem',
                              border: 'none',
                              borderRadius: '0.55rem',
                              background: 'transparent',
                              color: '#dc2626',
                              fontSize: '0.85rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.6rem',
                              textAlign: 'left'
                            }}
                          >
                            <Trash2 size={15} /> Eliminar
                          </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ padding: '4rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ color: 'var(--text-secondary)' }}><ShieldAlert size={48} /></div>
              <div>
                <p style={{ margin: 0, fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>No se encontraron encuestas</p>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Asegúrese de registrar encuestas de opinión a bordo para que se visualicen en este listado.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Control de paginación premium */}
        {!loading && totalPages > 1 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            padding: '1.5rem 0 0 0', 
            borderTop: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f3f4f6',
            flexWrap: 'wrap',
            gap: '1rem',
            marginTop: '1.5rem'
          }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Mostrando <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{(currentPage - 1) * itemsPerPage + 1}</span> a{' '}
              <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>
                {Math.min(currentPage * itemsPerPage, filteredEncuestas.length)}
              </span>{' '}
              de <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{filteredEncuestas.length}</span> encuestas
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button 
                disabled={currentPage === 1}
                onClick={(evt) => { evt.stopPropagation(); setCurrentPage(prev => Math.max(prev - 1, 1)); }}
                style={{
                  background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#fff',
                  border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  padding: '0.5rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: currentPage === 1 ? 'var(--text-secondary)' : 'var(--text-primary)',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.5 : 1,
                  transition: 'all 0.2s ease',
                }}
                className="hover-card"
              >
                Anterior
              </button>
              
              {getPageNumbers().map(pageNum => (
                <button
                  key={pageNum}
                  onClick={(evt) => { evt.stopPropagation(); setCurrentPage(pageNum); }}
                  style={{
                    background: currentPage === pageNum 
                      ? 'var(--brand-primary, #3b82f6)' 
                      : (isDarkMode ? 'rgba(255,255,255,0.03)' : '#fff'),
                    border: currentPage === pageNum 
                      ? '1px solid var(--brand-primary, #3b82f6)' 
                      : (isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid var(--border-color)'),
                    borderRadius: '0.75rem',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    color: currentPage === pageNum ? '#fff' : 'var(--text-primary)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  className={currentPage !== pageNum ? "hover-card" : ""}
                >
                  {pageNum}
                </button>
              ))}

              <button 
                disabled={currentPage === totalPages}
                onClick={(evt) => { evt.stopPropagation(); setCurrentPage(prev => Math.min(prev + 1, totalPages)); }}
                style={{
                  background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#fff',
                  border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  padding: '0.5rem 1rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: currentPage === totalPages ? 'var(--text-secondary)' : 'var(--text-primary)',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages ? 0.5 : 1,
                  transition: 'all 0.2s ease',
                }}
                className="hover-card"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}

      </div>
    </div>

    {/* Modal Premium de Confirmación de Borrado */}
    {deleteModalOpen && (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        animation: 'fadeIn 0.2s ease-out'
      }}>
        <div className="premium-card animate-scale-up" style={{
          width: '450px',
          padding: '2.5rem',
          textAlign: 'center',
          background: isDarkMode ? 'var(--card-background-dark)' : '#ffffff',
          border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e5e7eb',
          borderRadius: '1.25rem',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: isDarkMode ? 'rgba(239, 68, 68, 0.1)' : '#fee2e2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ef4444',
            margin: '0 auto 1.5rem',
            border: '1px solid rgba(239, 68, 68, 0.2)'
          }}>
            <Trash2 size={32} />
          </div>
          
          <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.35rem', fontWeight: 900, color: 'var(--text-primary)' }}>
            ¿Eliminar Encuesta?
          </h3>
          <p style={{ margin: '0 0 2rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Esta acción eliminará de forma **permanente** la encuesta de opinión asociada al pasaje **#{surveyToDelete?.id_pasaje}** de la base de datos Neon. Esta operación no se puede deshacer.
          </p>
          
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button
              onClick={() => {
                setDeleteModalOpen(false);
                setSurveyToDelete(null);
              }}
              disabled={deleting}
              style={{
                flex: 1,
                padding: '0.75rem',
                borderRadius: '0.75rem',
                background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f3f4f6',
                border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #d1d5db',
                color: 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#e5e7eb'}
              onMouseLeave={(e) => e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f3f4f6'}
            >
              Cancelar
            </button>
            
            <button
              onClick={confirmDelete}
              disabled={deleting}
              style={{
                flex: 1,
                padding: '0.75rem',
                borderRadius: '0.75rem',
                background: '#ef4444',
                border: 'none',
                color: '#white',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: deleting ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#dc2626'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#ef4444'}
            >
              {deleting ? (
                <div className="animate-spin" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }}></div>
              ) : (
                'Eliminar Físicamente'
              )}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export default FeedbackEncuestas;
