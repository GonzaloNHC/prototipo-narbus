import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, X, RefreshCw, AlertCircle, FileText, Calendar, Eye, User, Mail, MapPin } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import { getCotizaciones, createCotizacion, updateCotizacion, deleteCotizacion } from '../services/transportesService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const TransportesCotizaciones = () => {
  const { isDarkMode } = useTheme();
  const [cotizaciones, setCotizaciones] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCot, setCurrentCot] = useState(null); // null is create
  const [selectedDetails, setSelectedDetails] = useState(null); // popover
  
  // Form states
  const [formData, setFormData] = useState({
    numero: '',
    cliente_nombre: '',
    cliente_rut: '',
    cliente_direccion: '',
    cliente_correo: '',
    detalle: '',
    cantidad: 1,
    fecha_salida: '',
    fecha_regreso: '',
    valor_unitario: 0,
    valor_total: 0,
  });

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCotizaciones = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getCotizaciones({ search: search.trim() || undefined });
      setCotizaciones(data);
    } catch (err) {
      console.error("Error loading cotizaciones:", err);
      setError("Error al cargar el listado de cotizaciones.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCotizaciones();
  }, [search]);

  // Autocalculate total value based on unit value and quantity
  useEffect(() => {
    const qty = parseInt(formData.cantidad) || 0;
    const unitVal = parseInt(formData.valor_unitario) || 0;
    setFormData(prev => ({
      ...prev,
      valor_total: qty * unitVal
    }));
  }, [formData.cantidad, formData.valor_unitario]);

  const handleOpenCreate = () => {
    setCurrentCot(null);
    setFormData({
      numero: 'COT-' + Math.floor(1000 + Math.random() * 9000),
      cliente_nombre: '',
      cliente_rut: '',
      cliente_direccion: '',
      cliente_correo: '',
      detalle: '',
      cantidad: 1,
      fecha_salida: new Date().toISOString().split('T')[0],
      fecha_regreso: '',
      valor_unitario: 0,
      valor_total: 0,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c) => {
    setCurrentCot(c);
    setFormData({
      numero: c.numero,
      cliente_nombre: c.cliente_nombre || '',
      cliente_rut: c.cliente_rut || '',
      cliente_direccion: c.cliente_direccion || '',
      cliente_correo: c.cliente_correo || '',
      detalle: c.detalle || '',
      cantidad: c.cantidad || 1,
      fecha_salida: c.fecha_salida ? c.fecha_salida.split('T')[0] : '',
      fecha_regreso: c.fecha_regreso ? c.fecha_regreso.split('T')[0] : '',
      valor_unitario: c.valor_unitario || 0,
      valor_total: c.valor_total || 0,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleDelete = async (cId, cNum) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar la cotización N° ${cNum}?`)) {
      try {
        await deleteCotizacion(cId);
        fetchCotizaciones();
      } catch (err) {
        console.error("Error deleting cotizacion:", err);
        alert("Ocurrió un error al eliminar la cotización.");
      }
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.numero) {
      setFormError("El número de cotización es requerido");
      return;
    }
    if (!formData.cliente_nombre) {
      setFormError("El nombre del cliente es requerido");
      return;
    }
    
    setSubmitting(true);
    setFormError('');

    const payload = {
      ...formData,
      cantidad: parseInt(formData.cantidad) || 1,
      valor_unitario: parseInt(formData.valor_unitario) || 0,
      valor_total: parseInt(formData.valor_total) || 0,
      fecha_regreso: formData.fecha_regreso || null,
      fecha_salida: formData.fecha_salida || null
    };

    try {
      if (currentCot) {
        await updateCotizacion(currentCot.id, payload);
      } else {
        await createCotizacion(payload);
      }
      setIsModalOpen(false);
      fetchCotizaciones();
    } catch (err) {
      console.error("Error saving cotizacion:", err);
      setFormError("Ocurrió un error al guardar la cotización.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(val);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const cleanStr = String(dateStr).includes('T') || String(dateStr).includes(' ') 
      ? dateStr 
      : `${dateStr}T00:00:00`;
    const d = new Date(cleanStr);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const exportPDF = (cot) => {
    try {
      const doc = new jsPDF();
      
      const img = new Image();
      img.src = '/logo.png';
      
      img.onload = () => {
        try {
          // Render cropped logo (aspect ratio ~4.74)
          doc.addImage(img, 'PNG', 14, 12, 65, 13.7);
          
          // Business Info (Below Logo)
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(40, 40, 40);
          doc.text("Transportes Nar Bus S.A   Rut: 96.550.300-5", 14, 33);
          doc.text("Balmaceda 995   Giro: Transporte   Tel: 452407718", 14, 38);
          
          // Quote Title (Right Side)
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(13);
          doc.setTextColor(0, 0, 0);
          doc.text(`COTIZACIÓN N° ${cot.numero}`, 135, 21);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(10);
          doc.setTextColor(60, 60, 60);
          doc.text(`Fecha: ${formatDate(cot.created_at || new Date().toISOString())}`, 155, 27);
          
          // Blue Divider Line
          doc.setDrawColor(10, 50, 110); // Dark Blue
          doc.setLineWidth(0.8);
          doc.line(14, 42, 196, 42);
          
          // Customer Info Section
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 0, 0);
          doc.text("INFORMACIÓN DEL CLIENTE", 14, 50);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(10);
          doc.text(`Nombre: ${cot.cliente_nombre || '---'}`, 14, 58);
          doc.text(`RUT: ${cot.cliente_rut || '---'}`, 130, 58);
          doc.text(`Dirección: ${cot.cliente_direccion || '---'}`, 14, 64);
          
          // Construct details body
          let detallesText = cot.detalle || "Servicio especial de transporte";
          detallesText += `\n\nSALIDA: ${formatDate(cot.fecha_salida)}`;
          if (cot.fecha_regreso) {
            detallesText += `\nREGRESO: ${formatDate(cot.fecha_regreso)}`;
          }
          
          const head = [['CANT', 'DETALLES DEL REQUERIMIENTO', 'VALOR']];
          const body = [
            [
              String(cot.cantidad || 1),
              detallesText,
              formatCurrency(cot.valor_total || 0)
            ]
          ];
          
          autoTable(doc, {
            head: head,
            body: body,
            startY: 72,
            theme: 'grid',
            styles: {
              fontSize: 10,
              cellPadding: 6,
              valign: 'middle',
              lineColor: [200, 200, 200]
            },
            headStyles: {
              fillColor: [10, 50, 110], // Dark Blue #0a326e
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              halign: 'center'
            },
            columnStyles: {
              0: { halign: 'center', cellWidth: 22 },
              1: { halign: 'left', fontStyle: 'normal' },
              2: { halign: 'right', fontStyle: 'bold', cellWidth: 35 }
            }
          });
          
          // Total (Right-aligned under the table)
          const finalY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : 120) + 10;
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 0, 0);
          doc.text(`TOTAL: ${formatCurrency(cot.valor_total || 0)}`, 150, finalY);
          
          doc.save(`Cotizacion_${cot.numero}.pdf`);
        } catch (innerErr) {
          console.error("Error al construir contenido del PDF:", innerErr);
          alert("Error al construir contenido del PDF: " + innerErr.message);
        }
      };
      
      img.onerror = () => {
        console.warn("Logo image failed to load, falling back to text-based header.");
        try {
          // Fallback to text logo
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(22);
          doc.setTextColor(10, 50, 110);
          doc.text("NAR*BUS", 14, 21);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(40, 40, 40);
          doc.text("Transportes Nar Bus S.A   Rut: 96.550.300-5", 14, 33);
          doc.text("Balmaceda 995   Giro: Transporte   Tel: 452407718", 14, 38);
          
          // Quote Title (Right Side)
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(13);
          doc.setTextColor(0, 0, 0);
          doc.text(`COTIZACIÓN N° ${cot.numero}`, 135, 21);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(10);
          doc.setTextColor(60, 60, 60);
          doc.text(`Fecha: ${formatDate(cot.created_at || new Date().toISOString())}`, 155, 27);
          
          // Blue Divider Line
          doc.setDrawColor(10, 50, 110);
          doc.setLineWidth(0.8);
          doc.line(14, 42, 196, 42);
          
          // Customer Info Section
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 0, 0);
          doc.text("INFORMACIÓN DEL CLIENTE", 14, 50);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(10);
          doc.text(`Nombre: ${cot.cliente_nombre || '---'}`, 14, 58);
          doc.text(`RUT: ${cot.cliente_rut || '---'}`, 130, 58);
          doc.text(`Dirección: ${cot.cliente_direccion || '---'}`, 14, 64);
          
          // Construct details body
          let detallesText = cot.detalle || "Servicio especial de transporte";
          detallesText += `\n\nSALIDA: ${formatDate(cot.fecha_salida)}`;
          if (cot.fecha_regreso) {
            detallesText += `\nREGRESO: ${formatDate(cot.fecha_regreso)}`;
          }
          
          const head = [['CANT', 'DETALLES DEL REQUERIMIENTO', 'VALOR']];
          const body = [
            [
              String(cot.cantidad || 1),
              detallesText,
              formatCurrency(cot.valor_total || 0)
            ]
          ];
          
          autoTable(doc, {
            head: head,
            body: body,
            startY: 72,
            theme: 'grid',
            styles: {
              fontSize: 10,
              cellPadding: 6,
              valign: 'middle',
              lineColor: [200, 200, 200]
            },
            headStyles: {
              fillColor: [10, 50, 110],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              halign: 'center'
            },
            columnStyles: {
              0: { halign: 'center', cellWidth: 22 },
              1: { halign: 'left', fontStyle: 'normal' },
              2: { halign: 'right', fontStyle: 'bold', cellWidth: 35 }
            }
          });
          
          // Total
          const finalY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : 120) + 10;
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(0, 0, 0);
          doc.text(`TOTAL: ${formatCurrency(cot.valor_total || 0)}`, 150, finalY);
          
          doc.save(`Cotizacion_${cot.numero}.pdf`);
        } catch (fallbackErr) {
          console.error("Error al generar PDF en fallback:", fallbackErr);
          alert("Error al generar PDF: " + fallbackErr.message);
        }
      };
    } catch (err) {
      console.error("Error al generar PDF:", err);
      alert("Error al generar PDF: " + err.message);
    }
  };


  return (
    <div className="p-8 min-h-screen" style={{
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'
    }}>
      {/* HEADER */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <PageTitle
          icon={FileText}
          title="Cotizaciones de Servicios"
          subtitle="Generación de presupuestos comerciales para viajes especiales y excursiones."
          color="#3b82f6"
        />
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all cursor-pointer ambient-shadow"
        >
          <Plus size={18} />
          Nueva Cotización
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-3">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* FILTER BAR */}
      <div className="premium-card p-6 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-[380px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente, RUT o cotización..."
            className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <button
          onClick={fetchCotizaciones}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--card-bg)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl hover:bg-[var(--border-color)] transition-all cursor-pointer"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refrescar Cotizaciones
        </button>
      </div>

      {/* TABLE */}
      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-primary)] border-b border-[var(--border-color)] text-[var(--text-secondary)] font-semibold text-sm">
                <th className="px-6 py-4">N°</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">RUT</th>
                <th className="px-6 py-4">Fecha Salida</th>
                <th className="px-6 py-4">Regreso</th>
                <th className="px-6 py-4 text-center">Buses</th>
                <th className="px-6 py-4 text-right">Total Neto</th>
                <th className="px-6 py-4 text-center">Requerimiento</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-blue-500" />
                    Cargando cotizaciones...
                  </td>
                </tr>
              ) : cotizaciones.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    No se encontraron cotizaciones.
                  </td>
                </tr>
              ) : (
                cotizaciones.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-primary)]/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">{c.numero}</td>
                    <td className="px-6 py-4 font-medium text-[var(--text-primary)]">{c.cliente_nombre}</td>
                    <td className="px-6 py-4 font-mono text-[var(--text-secondary)]">{c.cliente_rut || '-'}</td>
                    <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">{formatDate(c.fecha_salida)}</td>
                    <td className="px-6 py-4 text-sm text-[var(--text-secondary)]">{formatDate(c.fecha_regreso)}</td>
                    <td className="px-6 py-4 text-center font-medium text-[var(--text-primary)]">{c.cantidad}</td>
                    <td className="px-6 py-4 text-right font-medium text-emerald-500">{formatCurrency(c.valor_total)}</td>
                    <td className="px-6 py-4 text-center">
                      {c.detalle ? (
                        <button
                          onClick={() => setSelectedDetails(c)}
                          className="p-1.5 bg-[var(--bg-primary)] hover:bg-[var(--border-color)] rounded-lg text-blue-500 transition-colors cursor-pointer"
                          title="Ver requerimientos"
                        >
                          <Eye size={16} />
                        </button>
                      ) : (
                        <span className="text-[var(--text-secondary)]/40">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center gap-3">
                        <button
                          onClick={() => exportPDF(c)}
                          className="p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-xl transition-all cursor-pointer"
                          title="Propuesta PDF"
                        >
                          <FileText size={16} />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(c)}
                          className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-xl transition-all cursor-pointer"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(c.id, c.numero)}
                          className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETALLES DIALOG */}
      {selectedDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Requerimiento Cotización {selectedDetails.numero}</h3>
              <button
                onClick={() => setSelectedDetails(null)}
                className="text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] p-1.5 rounded-xl cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-[var(--text-primary)] whitespace-pre-line text-sm leading-relaxed">{selectedDetails.detalle}</p>
            </div>
            <div className="flex justify-end p-4 border-t border-[var(--border-color)] bg-[var(--bg-primary)]/30">
              <button
                onClick={() => setSelectedDetails(null)}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl font-medium cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT DIALOG */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {currentCot ? `Editar Cotización ${currentCot.numero}` : 'Nueva Cotización'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] p-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-2 text-sm">
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">N° Cotización</label>
                  <input
                    type="text"
                    required
                    value={formData.numero}
                    onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Nombre Cliente</label>
                  <input
                    type="text"
                    required
                    value={formData.cliente_nombre}
                    onChange={(e) => setFormData({ ...formData, cliente_nombre: e.target.value })}
                    placeholder="Ej: Juan Pérez o Empresa XYZ"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">RUT Cliente</label>
                  <input
                    type="text"
                    value={formData.cliente_rut}
                    onChange={(e) => setFormData({ ...formData, cliente_rut: e.target.value })}
                    placeholder="Ej: 12.345.678-9"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Correo Electrónico</label>
                  <input
                    type="email"
                    value={formData.cliente_correo}
                    onChange={(e) => setFormData({ ...formData, cliente_correo: e.target.value })}
                    placeholder="Ej: cliente@correo.com"
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Dirección Cliente</label>
                <input
                  type="text"
                  value={formData.cliente_direccion}
                  onChange={(e) => setFormData({ ...formData, cliente_direccion: e.target.value })}
                  placeholder="Calle, Número, Comuna, Ciudad"
                  className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Fecha Salida</label>
                  <input
                    type="date"
                    value={formData.fecha_salida}
                    onChange={(e) => setFormData({ ...formData, fecha_salida: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Fecha Regreso</label>
                  <input
                    type="date"
                    value={formData.fecha_regreso}
                    onChange={(e) => setFormData({ ...formData, fecha_regreso: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Cantidad Buses</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.cantidad}
                    onChange={(e) => setFormData({ ...formData, cantidad: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Valor Unitario Neto</label>
                  <input
                    type="number"
                    value={formData.valor_unitario}
                    onChange={(e) => setFormData({ ...formData, valor_unitario: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Valor Total Neto</label>
                  <input
                    type="text"
                    disabled
                    value={formatCurrency(formData.valor_total)}
                    className="w-full px-4 py-2.5 bg-[var(--bg-primary)]/50 border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1 font-semibold">Detalle del Requerimiento / Ruta</label>
                <textarea
                  value={formData.detalle}
                  onChange={(e) => setFormData({ ...formData, detalle: e.target.value })}
                  placeholder="Especificaciones sobre la ruta, paradas intermedias, itinerario, etc."
                  rows="3"
                  className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
                ></textarea>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[var(--border-color)] text-[var(--text-secondary)] rounded-xl hover:bg-[var(--bg-primary)] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-500/50 text-white rounded-xl font-medium transition-colors cursor-pointer"
                >
                  {submitting ? 'Guardando...' : 'Guardar Cotización'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransportesCotizaciones;
