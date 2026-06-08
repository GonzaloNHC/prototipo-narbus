import React, { useState, useEffect, useMemo } from 'react';
import {
  Upload, FileText, CheckCircle, AlertTriangle, Eye, History, Info, CloudUpload, Search,
  Filter, Trash2, X, Plus, Check, MoreVertical
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import { uploadSernacPdf, getSernacClaims, deleteSernacClaim } from '../services/sernacService';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Download } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';

const FeedbackSernac = () => {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('Todos');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [claimToDelete, setClaimToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [openActionsId, setOpenActionsId] = useState(null);

  // Close actions menu on click outside
  useEffect(() => {
    const closeActionsMenu = () => setOpenActionsId(null);
    document.addEventListener('click', closeActionsMenu);
    return () => document.removeEventListener('click', closeActionsMenu);
  }, []);

  // Fetch claims on mount
  useEffect(() => {
    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const data = await getSernacClaims();
      setClaims(data || []);
    } catch (error) {
      console.error('Error fetching claims:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file || file.type !== 'application/pdf') {
      alert('Por favor, selecciona un archivo PDF válido.');
      return;
    }

    setUploading(true);
    try {
      const result = await uploadSernacPdf(file);
      // Refresh list
      fetchClaims();
      // Navigate to the new claim
      if (result && result.id) {
        navigate(`/feedback/sernac/${result.id}`);
      }
    } catch (error) {
      console.error('Error uploading PDF:', error);
      alert('Error al procesar el PDF. Asegúrate de que es un formulario SERNAC válido.');
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = (claim) => {
    setClaimToDelete(claim);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteClaim = async () => {
    if (!claimToDelete) return;

    setIsDeleting(true);
    try {
      await deleteSernacClaim(claimToDelete.id);
      setClaims(prev => prev.filter(c => c.id !== claimToDelete.id));
      setIsDeleteModalOpen(false);
      setClaimToDelete(null);
    } catch (error) {
      console.error('Error deleting claim:', error);
      alert('No se pudo eliminar el reclamo.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadReport = () => {
    if (filteredClaims.length === 0) {
      alert('No hay reclamos para generar el informe.');
      return;
    }
    setIsGeneratingPdf(true);
    try {
      const doc = new jsPDF('p', 'mm', 'a4');

      // ==========================================
      // DISEÑO: BANNER SUPERIOR PREMIUM
      // ==========================================
      doc.setFillColor(15, 23, 42); // Slate 900
      doc.rect(0, 0, 210, 35, 'F');

      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('INFORME GLOBAL DE RECLAMOS', 14, 16);

      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184); // Slate 400
      doc.setFont('helvetica', 'normal');
      doc.text('Narbus Internacional | Gestión Legal', 14, 24);

      const filtroTexto = `Filtro Clasificación: ${classificationFilter}`;

      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text(`Generado: ${new Date().toLocaleDateString('es-ES')}`, 196, 16, { align: 'right' });
      doc.setTextColor(56, 189, 248); // Sky 400
      doc.text(filtroTexto, 196, 24, { align: 'right' });

      let currentY = 45;

      // ==========================================
      // 1. KPI CARDS
      // ==========================================
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text('Métricas Globales de Reclamos', 14, currentY);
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

      const total = filteredClaims.length;
      const resueltos = filteredClaims.filter(c => c.resolucion).length;
      const pendientes = total - resueltos;
      const tasaRes = total > 0 ? ((resueltos / total) * 100).toFixed(1) : 0;

      const reclamosTripulacion = filteredClaims.filter(c => c.clasificacion && !['Agencia', 'Bus', 'Otro', 'No asignado'].includes(c.clasificacion)).length;
      const reclamosBus = filteredClaims.filter(c => c.clasificacion === 'Bus').length;
      const reclamosAgencia = filteredClaims.filter(c => c.clasificacion === 'Agencia').length;
      const reclamosOtros = total - (reclamosTripulacion + reclamosBus + reclamosAgencia);

      const cardW = 43;
      const cardH = 22;
      const gapX = 3;
      const gapY = 4;

      // Fila 1
      drawCard(14, currentY, cardW, cardH, 'TOTAL CASOS', total.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + cardW + gapX, currentY, cardW, cardH, 'RESUELTOS', resueltos.toString(), [100, 116, 139], [16, 185, 129], [236, 253, 245], [167, 243, 208]);
      drawCard(14 + (cardW + gapX) * 2, currentY, cardW, cardH, 'PENDIENTES', pendientes.toString(), [100, 116, 139], [245, 158, 11], [255, 251, 235], [253, 230, 138]);
      drawCard(14 + (cardW + gapX) * 3, currentY, cardW, cardH, 'TASA RESOLUCIÓN', `${tasaRes}%`, [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);

      currentY += cardH + gapY;

      // Fila 2
      drawCard(14, currentY, cardW, cardH, 'TRIPULACIÓN', reclamosTripulacion.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + cardW + gapX, currentY, cardW, cardH, 'BUS / MÁQUINA', reclamosBus.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + (cardW + gapX) * 2, currentY, cardW, cardH, 'AGENCIA', reclamosAgencia.toString(), [100, 116, 139], [15, 23, 42], [248, 250, 252], [226, 232, 240]);
      drawCard(14 + (cardW + gapX) * 3, currentY, cardW, cardH, 'OTROS/S.A.', reclamosOtros.toString(), [100, 116, 139], [100, 116, 139], [241, 245, 249], [226, 232, 240]);

      currentY += cardH + 15;

      // ==========================================
      // 2. EXTRACCIÓN DE TABLA DE RECLAMOS
      // ==========================================
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text('Detalle de Reclamos', 14, currentY);
      currentY += 6;

      const tableRows = [];

      filteredClaims.forEach((c) => {
        const fecha = c.fecha_ingreso ? new Date(c.fecha_ingreso).toLocaleDateString('es-ES') : 'N/A';
        const tripulacion = c.conductor1 ? `${c.conductor1}${c.auxiliar ? ' / ' + c.auxiliar : ''}` : 'No id.';
        const estado = c.resolucion ? 'RESUELTO' : 'PENDIENTE';
        const monto = c.tramo_precio || '-';

        tableRows.push([
          `Caso N°: ${c.numero_caso || '-'}\nIngreso: ${fecha}\nMonto: ${monto}`,
          `${c.clasificacion || 'No asignado'}`,
          `Consumidor: ${c.consumidor_nombre || '-'}\nRuta: ${c.ruta || '-'}\nBus: ${c.bus || '-'} | Tripulación: ${tripulacion}`,
          `${estado}`
        ]);
      });

      if (tableRows.length > 0) {
        autoTable(doc, {
          startY: currentY,
          head: [['Expediente', 'Clasificación', 'Información del Viaje', 'Estado']],
          body: tableRows,
          theme: 'plain',
          styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak', textColor: [51, 65, 85] },
          headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', lineWidth: 0.1, lineColor: [203, 213, 225] },
          bodyStyles: { lineWidth: { bottom: 0.1 }, lineColor: [226, 232, 240] },
          columnStyles: {
            0: { cellWidth: 35 },
            1: { cellWidth: 30, halign: 'center', fontStyle: 'bold' },
            2: { cellWidth: 85 },
            3: { cellWidth: 30, halign: 'center', fontStyle: 'bold' }
          },
          didParseCell: function (data) {
            // Colorear Estado
            if (data.section === 'body' && data.column.index === 3 && typeof data.cell.raw === 'string') {
              if (data.cell.raw === 'RESUELTO') {
                data.cell.styles.textColor = [16, 185, 129];
              } else if (data.cell.raw === 'PENDIENTE') {
                data.cell.styles.textColor = [245, 158, 11];
              }
            }
          }
        });
      }

      doc.save('Informe_Reclamos_Narbus.pdf');
    } catch (e) {
      console.error(e);
      alert('Error al generar el PDF. Revisa la consola para más detalles.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const filteredClaims = claims.filter(c => {
    const matchesSearch =
      c.numero_caso?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.consumidor_nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.consumidor_rut?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClassification = classificationFilter === 'Todos' || c.clasificacion === classificationFilter;

    return matchesSearch && matchesClassification;
  });

  // Reset page when search or classification filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, classificationFilter]);

  const totalPages = Math.ceil(filteredClaims.length / itemsPerPage);

  const paginatedClaims = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredClaims.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredClaims, currentPage]);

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

  const getClasificacionColor = (clas) => {
    switch (clas) {
      case 'Tripulacion': return { bg: 'rgba(59,130,246,0.1)', text: '#3b82f6', label: 'Tripulación' };
      case 'Agencia': return { bg: 'rgba(245,158,11,0.1)', text: '#f59e0b', label: 'Agencia' };
      case 'Bus': return { bg: 'rgba(16,185,129,0.1)', text: '#10b981', label: 'Bus' };
      case 'Suspension de servicio': return { bg: 'rgba(239,68,68,0.1)', text: '#ef4444', label: 'Suspensión de Servicio' };
      case 'Pasaje no reconocido': return { bg: 'rgba(139,92,246,0.1)', text: '#8b5cf6', label: 'Pasaje no Reconocido' };
      case 'Cambio de asiento': return { bg: 'rgba(6,182,212,0.1)', text: '#06b6d4', label: 'Cambio de Asiento' };
      case 'Perdida de equipaje': return { bg: 'rgba(236,72,153,0.1)', text: '#ec4899', label: 'Perdida de Equipaje' };
      case 'Otro': return { bg: 'rgba(100,116,139,0.1)', text: '#64748b', label: 'Otro' };
      default: return { bg: 'rgba(107,114,128,0.1)', text: '#6b7280', label: 'No asignado' };
    }
  };

  return (
    <div style={{
      padding: '2.5rem',
      minHeight: '100vh',
      background: isDarkMode
        ? 'radial-gradient(circle at bottom left, #1e1b4b 0%, #020617 100%)'
        : 'var(--bg-secondary)',
      transition: 'all 0.5s ease'
    }}>

      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem' }} className="animate-in">
        <PageTitle icon={FileText} title="Reclamos" subtitle="Carga y gestión de reclamos extraídos automáticamente de formularios PDF." color="#8b5cf6" />
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button
            onClick={handleDownloadReport}
            disabled={isGeneratingPdf}
            style={{
              padding: '0.75rem 1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              fontSize: '0.9rem',
              fontWeight: 700,
              background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '0.75rem',
              cursor: isGeneratingPdf ? 'wait' : 'pointer',
              opacity: isGeneratingPdf ? 0.7 : 1,
              transition: 'all 0.2s ease',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}
          >
            <Download size={18} strokeWidth={2.5} />
            <span>{isGeneratingPdf ? 'Generando...' : 'Descargar Informe'}</span>
          </button>

          <button
            onClick={() => navigate('/feedback/sernac/nuevo')}
            className="premium-button"
            style={{
              padding: '0.75rem 1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              fontSize: '0.9rem',
              fontWeight: 700,
              background: 'var(--brand-primary)',
              color: 'white',
              border: 'none',
              borderRadius: '0.75rem',
              boxShadow: '0 4px 12px rgba(0, 94, 164, 0.25)',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = 'var(--brand-secondary)';
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 6px 15px rgba(0, 94, 164, 0.3)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'var(--brand-primary)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 94, 164, 0.25)';
            }}
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>Ingreso Manual</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>

        {/* Upload Zone */}
        <div className="premium-card animate-slide-up" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Procesar Nuevo Reclamo</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0.2rem 0 0' }}>Sube el PDF oficial de SERNAC</p>
            </div>
            <div style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '0.6rem',
              background: isDarkMode ? 'rgba(59,130,246,0.1)' : '#eff6ff',
              color: '#3b82f6',
              fontWeight: 700,
              fontSize: '0.75rem',
              border: '1px solid rgba(59,130,246,0.1)'
            }}>
              AUTO-EXTRACCIÓN AI
            </div>
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files[0];
              handleFileUpload(file);
            }}
            style={{
              border: `2px dashed ${dragActive ? 'var(--brand-primary)' : 'var(--border-color)'}`,
              borderRadius: '1.5rem',
              padding: '3rem 1.5rem',
              textAlign: 'center',
              background: dragActive ? 'rgba(0, 94, 164, 0.03)' : (isDarkMode ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)'),
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              position: 'relative'
            }}
            onClick={() => document.getElementById('sernac-upload').click()}
          >
            <input
              type="file"
              id="sernac-upload"
              style={{ display: 'none' }}
              accept=".pdf"
              onChange={(e) => handleFileUpload(e.target.files[0])}
            />

            {uploading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <div className="animate-spin" style={{ width: 40, height: 40, border: '4px solid var(--brand-primary)', borderTopColor: 'transparent', borderRadius: '50%' }}></div>
                <p style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Procesando y extrayendo datos...</p>
              </div>
            ) : (
              <>
                <div style={{
                  width: 60, height: 60, borderRadius: '1.5rem',
                  background: 'var(--grad-blue)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', margin: '0 auto 1.5rem',
                  boxShadow: '0 10px 20px rgba(0, 94, 164, 0.2)',
                }}>
                  <CloudUpload size={30} strokeWidth={1.5} />
                </div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                  Arrastra el PDF aquí
                </h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 300, margin: '0 auto', fontWeight: 500 }}>
                  El sistema identificará automáticamente RUT, caso, hechos y soluciones solicitadas.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Instructions/Info */}
        <div className="premium-card animate-slide-up" style={{ padding: '2rem', background: 'var(--grad-blue)', color: 'white', border: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <Info size={20} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Guía de Extracción</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[
              'Utilice solo el PDF oficial del SERNAC (FAP).',
              'El sistema procesa texto y tablas dentro del PDF.',
              'Los reclamos se vinculan automáticamente por RUT.',
              'Puede visualizar el PDF original en cualquier momento.'
            ].map((text, i) => (
              <div key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <div style={{ minWidth: 20, height: 20, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 900 }}>{i + 1}</div>
                <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 500, opacity: 0.9 }}>{text}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 'auto', paddingTop: '1.5rem', display: 'flex', gap: '1rem' }}>
            <div style={{ flex: 1, padding: '1rem', background: 'rgba(255,255,255,0.1)', borderRadius: '1rem' }}>
              <p style={{ fontSize: '1.5rem', fontWeight: 900, margin: 0 }}>{claims.length}</p>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, opacity: 0.8, textTransform: 'uppercase' }}>Casos Procesados</p>
            </div>
            <div style={{ flex: 1, padding: '1rem', background: 'rgba(255,255,255,0.1)', borderRadius: '1rem' }}>
              <p style={{ fontSize: '1.5rem', fontWeight: 900, margin: 0 }}>100%</p>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, opacity: 0.8, textTransform: 'uppercase' }}>Precisión Datos</p>
            </div>
          </div>
        </div>
      </div>

      {/* Claims List Table */}
      <div className="premium-card animate-slide-up" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isDarkMode ? 'rgba(255,255,255,0.02)' : 'white' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Historial de Reclamos</h3>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '220px' }}>
              <Filter size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <select
                value={classificationFilter}
                onChange={(e) => setClassificationFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem 0.6rem 2.8rem',
                  borderRadius: '0.75rem',
                  background: isDarkMode ? 'rgba(0,0,0,0.2)' : '#f8fafc',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  appearance: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="Todos">Todas las Clasificaciones</option>
                <option value="No asignado">No asignado</option>
                <option value="Tripulacion">Tripulación</option>
                <option value="Agencia">Agencia</option>
                <option value="Bus">Bus</option>
                <option value="Suspension de servicio">Suspensión de Servicio</option>
                <option value="Pasaje no reconocido">Pasaje no Reconocido</option>
                <option value="Cambio de asiento">Cambio de Asiento</option>
                <option value="Perdida de equipaje">Perdida de Equipaje</option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            <div style={{ position: 'relative', width: '300px' }}>
              <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input
                type="text"
                placeholder="Buscar por caso, nombre o RUT..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem 0.6rem 2.8rem',
                  borderRadius: '0.75rem',
                  background: isDarkMode ? 'rgba(0,0,0,0.2)' : '#f8fafc',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem'
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr style={{ background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#fcfcfd' }}>
                {['Caso', 'Fecha Ingreso', 'Consumidor', 'Ruta', 'Bus', 'Conductor(es)', 'Auxiliar', 'Clasificación', 'Fecha Hecho', 'Monto', 'Estado', 'Acciones'].map(h => (
                  <th key={h} style={{ textAlign: h === 'Estado' ? 'center' : 'left', padding: '1.25rem 1.5rem', fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan="12" style={{ padding: '1.5rem' }}>
                      <div className="animate-pulse" style={{ height: 40, background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9', borderRadius: 10 }} />
                    </td>
                  </tr>
                ))
              ) : paginatedClaims.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ padding: '4rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', opacity: 0.5 }}>
                      <FileText size={48} />
                      <p style={{ fontWeight: 700 }}>No se han encontrado reclamos procesados.</p>
                    </div>
                  </td>
                </tr>
              ) : paginatedClaims.map((claim) => (
                <tr 
                  key={claim.id} 
                  style={{ 
                    borderBottom: '1px solid var(--border-color)', 
                    transition: 'all 0.2s',
                    position: 'relative',
                    zIndex: openActionsId === claim.id ? 100 : 1,
                    transform: openActionsId === claim.id ? 'translateZ(0)' : undefined
                  }} 
                  className="hover-row"
                >
                  <td style={{ padding: '1.25rem 1.5rem', fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {claim.numero_caso || 'N/A'}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
                    {claim.fecha_ingreso ? new Date(claim.fecha_ingreso).toLocaleDateString() : 'N/A'}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.85rem' }}>
                    {claim.consumidor_nombre || 'N/A'}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600 }}>
                    {claim.clasificacion === 'Agencia' ? '-' : (claim.ruta || '-')}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', color: 'var(--brand-primary)', fontSize: '0.85rem', fontWeight: 800 }}>
                    {claim.clasificacion === 'Agencia' ? '-' : (claim.bus || '-')}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    {(claim.clasificacion === 'Agencia' || claim.clasificacion === 'Bus') ? '-' : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                        <span style={{ fontWeight: 600 }}>{claim.conductor1 || '-'}</span>
                        {claim.conductor2 && <span style={{ opacity: 0.7, fontSize: '0.75rem' }}>{claim.conductor2}</span>}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 500 }}>
                    {(claim.clasificacion === 'Agencia' || claim.clasificacion === 'Bus') ? '-' : (claim.auxiliar || '-')}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <div style={{
                      padding: '0.3rem 0.6rem',
                      borderRadius: '0.5rem',
                      background: getClasificacionColor(claim.clasificacion).bg,
                      color: getClasificacionColor(claim.clasificacion).text,
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      display: 'inline-block'
                    }}>
                      {getClasificacionColor(claim.clasificacion).label}
                    </div>
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    {claim.fecha_hecho ? new Date(claim.fecha_hecho).toLocaleDateString() : 'N/A'}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem', fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.85rem' }}>
                    {claim.tramo_precio || 'N/A'}
                  </td>
                  <td style={{ padding: '1.25rem 1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <div style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '0.6rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: claim.resolucion ? (isDarkMode ? 'rgba(16, 185, 129, 0.1)' : '#ecfdf5') : (isDarkMode ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2'),
                        color: claim.resolucion ? '#10b981' : '#ef4444',
                        border: `1px solid ${claim.resolucion ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
                      }}>
                        {claim.resolucion ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
                      </div>
                    </div>
                  </td>
                  <td style={{
                    padding: '1.25rem 1.5rem',
                    textAlign: 'left',
                    position: 'relative',
                    zIndex: openActionsId === claim.id ? 50 : 1,
                    width: '240px',
                    minWidth: '240px'
                  }}>
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                      <button
                        onClick={(evt) => {
                          evt.stopPropagation();
                          setOpenActionsId(openActionsId === claim.id ? null : claim.id);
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

                      {openActionsId === claim.id && (
                        <div
                          onClick={(evt) => evt.stopPropagation()}
                          style={{
                            position: 'absolute',
                            left: '42px',
                            top: '-10px',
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
                              navigate(`/feedback/sernac/${claim.id}`);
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
                            <Eye size={15} /> Ver Detalle
                          </button>
                          <button
                            onClick={() => {
                              setOpenActionsId(null);
                              confirmDelete(claim);
                            }}
                            style={{
                              padding: '0.65rem 0.75rem',
                              border: 'none',
                              borderRadius: '0.55rem',
                              background: 'transparent',
                              color: '#ef4444',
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
        </div>

        {/* Control de paginación premium */}
        {!loading && totalPages > 1 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            padding: '1.5rem', 
            borderTop: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f3f4f6',
            flexWrap: 'wrap',
            gap: '1rem',
            background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#fff'
          }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
              Mostrando <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{(currentPage - 1) * itemsPerPage + 1}</span> a{' '}
              <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>
                {Math.min(currentPage * itemsPerPage, filteredClaims.length)}
              </span>{' '}
              de <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{filteredClaims.length}</span> reclamos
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

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '1.5rem'
        }} className="animate-in">
          <div style={{
            background: isDarkMode ? '#1e293b' : 'white',
            width: '100%',
            maxWidth: '450px',
            borderRadius: '1.5rem',
            padding: '2.5rem',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            position: 'relative',
            textAlign: 'center',
            border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : 'none'
          }}>
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              style={{
                position: 'absolute',
                top: '1.5rem',
                right: '1.5rem',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <X size={24} />
            </button>

            <div style={{
              width: '80px',
              height: '80px',
              background: 'rgba(239, 68, 68, 0.1)',
              borderRadius: '2rem',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              margin: '0 auto 1.5rem',
              color: '#ef4444'
            }}>
              <Trash2 size={40} />
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '1rem' }}>
              ¿Eliminar Reclamo?
            </h2>

            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: '1.6', marginBottom: '2rem' }}>
              Estás a punto de eliminar el reclamo <strong style={{ color: 'var(--text-primary)' }}>#{claimToDelete?.numero_caso}</strong>.
              Esta acción es permanente y no se podrá recuperar la información.
            </p>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                style={{
                  flex: 1,
                  padding: '1rem',
                  borderRadius: '1rem',
                  background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                  color: 'var(--text-primary)',
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteClaim}
                disabled={isDeleting}
                style={{
                  flex: 1,
                  padding: '1rem',
                  borderRadius: '1rem',
                  background: '#ef4444',
                  color: 'white',
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 10px 15px -3px rgba(239, 68, 68, 0.4)',
                  transition: 'all 0.2s',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                {isDeleting ? 'Eliminando...' : 'Sí, Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackSernac;
