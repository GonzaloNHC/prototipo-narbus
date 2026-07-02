import React, { useEffect, useState } from 'react';
import { Landmark, Calendar, Search, FileText, Printer, AlertCircle, RefreshCw, DollarSign, Award } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import { getReporte, getInstituciones } from '../services/transportesService';

const TransportesReportes = () => {
  const { isDarkMode } = useTheme();
  
  // Date boundaries: default to start of current year to end of current year
  const getStartOfCurrentMonth = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
  };

  const getEndOfCurrentMonth = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
  };

  const [fechaInicio, setFechaInicio] = useState(getStartOfCurrentMonth());
  const [fechaFin, setFechaFin] = useState(getEndOfCurrentMonth());
  const [cliente, setCliente] = useState('');
  const [instituciones, setInstituciones] = useState([]);
  
  const [reportData, setReportData] = useState({
    total_viajes: 0,
    total_recaudado: 0,
    total_liberado: 0,
    saldo_pendiente: 0,
    viajes: []
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchInstituciones = async () => {
    try {
      const data = await getInstituciones();
      setInstituciones(data);
    } catch (err) {
      console.error("Error loading institutions:", err);
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getReporte({
        fecha_inicio: fechaInicio || undefined,
        fecha_fin: fechaFin || undefined,
        cliente: cliente || undefined
      });
      setReportData(data);
    } catch (err) {
      console.error("Error generating report:", err);
      setError("Error al generar el reporte financiero.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstituciones();
    fetchReport();
  }, []);

  const handleFilter = (e) => {
    e.preventDefault();
    fetchReport();
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(val);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const escapeHtml = (value) => {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=1200,height=800');
    if (!printWindow) return;

    const rows = reportData.viajes || [];
    const generatedAt = new Date().toLocaleString('es-CL');
    const filtersText = `Rango ${formatDate(fechaInicio)} al ${formatDate(fechaFin)}${cliente ? ` | Cliente: ${cliente}` : ''}`;
    const rowsHtml = rows.length
      ? rows.map((v) => `
          <tr>
            <td>#${escapeHtml(v.numero)}</td>
            <td>${escapeHtml(formatDate(v.fecha_salida))}</td>
            <td>${escapeHtml(v.institucion)}</td>
            <td>${escapeHtml(v.servicio)}</td>
            <td>${escapeHtml(v.factura ? `Factura N° ${v.factura}` : (v.sin_factura ? 'Sin Factura' : 'Pendiente'))}</td>
            <td class="right">${escapeHtml(formatCurrency(v.valor))}</td>
            <td class="right">${escapeHtml(formatCurrency(v.monto_pagado))}</td>
            <td class="right">${escapeHtml(formatCurrency(v.saldo))}</td>
            <td>${escapeHtml((v.estado_pago || 'Pendiente').toUpperCase())}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="9" class="empty">No se encontraron registros para imprimir.</td></tr>';

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Detalle Viajes Especiales</title>
          <style>
            @page { size: landscape; margin: 12mm; }
            body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; }
            header { border-bottom: 2px solid #2563eb; padding-bottom: 10px; margin-bottom: 14px; }
            h1 { margin: 0; color: #1d4ed8; font-size: 20px; }
            .meta { margin-top: 6px; color: #475569; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; }
            th { background: #e2e8f0; color: #0f172a; text-align: left; font-weight: 700; }
            th, td { border: 1px solid #cbd5e1; padding: 6px; vertical-align: top; }
            .right { text-align: right; white-space: nowrap; }
            .empty { text-align: center; padding: 18px; color: #64748b; }
          </style>
        </head>
        <body>
          <header>
            <h1>NARBUS - DETALLE DE VIAJES ESPECIALES</h1>
            <div class="meta">${escapeHtml(filtersText)}</div>
            <div class="meta">Generado: ${escapeHtml(generatedAt)} | Registros: ${rows.length}</div>
          </header>
          <table>
            <thead>
              <tr>
                <th>Viaje N°</th>
                <th>Fecha</th>
                <th>Institución / Cliente</th>
                <th>Servicio / Destino</th>
                <th>Factura N°</th>
                <th>Valor Neto</th>
                <th>Monto Pagado</th>
                <th>Saldo Pendiente</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  return (
    <div className="p-8 min-h-screen print:p-0 print:bg-white" style={{
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'
    }}>
      {/* Dynamic @media print Stylesheet */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
            font-size: 11px !important;
          }
          .no-print {
            display: none !important;
          }
          .print-card {
            background-color: #ffffff !important;
            border: 1px solid #cbd5e1 !important;
            box-shadow: none !important;
            margin-bottom: 12px !important;
            padding: 12px !important;
            border-radius: 8px !important;
          }
          .print-title {
            font-size: 20px !important;
            color: #005ea4 !important;
            font-weight: bold !important;
            margin-bottom: 4px !important;
          }
          .print-table th {
            background-color: #f1f5f9 !important;
            color: #0f172a !important;
            border: 1px solid #cbd5e1 !important;
            font-weight: bold !important;
            padding: 6px 12px !important;
          }
          .print-table td {
            border: 1px solid #cbd5e1 !important;
            padding: 6px 12px !important;
            color: #000000 !important;
          }
          .print-header {
            display: flex !important;
            justify-content: space-between !important;
            align-items: center !important;
            margin-bottom: 24px !important;
            border-bottom: 2px solid #cbd5e1 !important;
            padding-bottom: 12px !important;
          }
        }
      `}} />

      {/* HEADER (hides during print) */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4 no-print">
        <PageTitle
          icon={FileText}
          title="Reportes Financieros"
          subtitle="Balances, totales cobrados, montos liberados y saldos pendientes."
          color="#3b82f6"
        />
        <div className="flex gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all cursor-pointer ambient-shadow"
          >
            <Printer size={18} />
            Imprimir Reporte
          </button>
        </div>
      </div>

      {/* PRINT HEADER CONTAINER (only visible during print) */}
      <div className="hidden print:flex print-header">
        <div>
          <h1 className="print-title">NARBUS — REPORTE DE VIAJES ESPECIALES</h1>
          <p className="text-sm text-slate-500">Módulo Financiero y Liquidación de Servicios</p>
          <p className="text-xs text-slate-400 mt-1">
            Filtros: Rango {formatDate(fechaInicio)} al {formatDate(fechaFin)} {cliente ? `| Cliente: ${cliente}` : ''}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-bold text-slate-800">Fecha Generación</p>
          <p className="text-sm text-slate-600">{new Date().toLocaleDateString('es-CL')}</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-3 no-print">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* FILTERS PANEL (hides during print) */}
      <div className="premium-card p-6 mb-8 no-print">
        <form onSubmit={handleFilter} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-1">Fecha Inicio</label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-1">Fecha Fin</label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-1">Cliente / Institución</label>
            <select
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
              className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)]"
            >
              <option value="">Todos los clientes</option>
              {instituciones.map((inst) => (
                <option key={inst.id} value={inst.nombre}>
                  {inst.nombre}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors cursor-pointer w-full"
          >
            <Search size={16} />
            Buscar Reporte
          </button>
        </form>
      </div>

      {/* KPI METRICS BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        
        {/* TOTAL VIAJES */}
        <div className="premium-card p-6 flex items-center justify-between print-card">
          <div>
            <p className="text-sm font-semibold text-[var(--text-secondary)] print:text-slate-500 mb-1">Total Viajes</p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)] print:text-black">
              {loading ? '...' : reportData.total_viajes}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500 no-print">
            <Landmark size={24} />
          </div>
        </div>

        {/* TOTAL RECAUDADO */}
        <div className="premium-card p-6 flex items-center justify-between print-card">
          <div>
            <p className="text-sm font-semibold text-[var(--text-secondary)] print:text-slate-500 mb-1">Total Recaudado</p>
            <h3 className="text-2xl font-bold text-emerald-500 print:text-black">
              {loading ? '...' : formatCurrency(reportData.total_recaudado)}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 no-print">
            <DollarSign size={24} />
          </div>
        </div>

        {/* TOTAL LIBERADO */}
        <div className="premium-card p-6 flex items-center justify-between print-card animate-pulse-slow">
          <div>
            <p className="text-sm font-semibold text-[var(--text-secondary)] print:text-slate-500 mb-1">Monto Liberado</p>
            <h3 className="text-2xl font-bold text-blue-500 print:text-black">
              {loading ? '...' : formatCurrency(reportData.total_liberado)}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500 no-print">
            <Award size={24} />
          </div>
        </div>

        {/* SALDO PENDIENTE */}
        <div className="premium-card p-6 flex items-center justify-between print-card">
          <div>
            <p className="text-sm font-semibold text-[var(--text-secondary)] print:text-slate-500 mb-1">Saldo Pendiente</p>
            <h3 className="text-2xl font-bold text-amber-500 print:text-black">
              {loading ? '...' : formatCurrency(reportData.saldo_pendiente)}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-500 no-print">
            <DollarSign size={24} />
          </div>
        </div>
      </div>

      {/* REPORT SHEET TABLE */}
      <div className="premium-card overflow-hidden print-card">
        <div className="p-6 border-b border-[var(--border-color)] flex justify-between items-center no-print">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Resumen Detallado de Operaciones</h2>
          <span className="text-sm text-[var(--text-secondary)]">{reportData.viajes.length} servicios</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left print-table">
            <thead>
              <tr className="bg-[var(--bg-primary)] border-b border-[var(--border-color)] text-[var(--text-secondary)] font-semibold text-sm">
                <th className="px-6 py-4">Viaje N°</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Institución / Cliente</th>
                <th className="px-6 py-4">Servicio / Destino</th>
                <th className="px-6 py-4">Factura N°</th>
                <th className="px-6 py-4 text-right">Valor Neto</th>
                <th className="px-6 py-4 text-right">Monto Pagado</th>
                <th className="px-6 py-4 text-right">Saldo Pendiente</th>
                <th className="px-6 py-4 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-blue-500" />
                    Cargando reporte...
                  </td>
                </tr>
              ) : reportData.viajes.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    No se encontraron registros en el rango de fechas seleccionado.
                  </td>
                </tr>
              ) : (
                reportData.viajes.map((v) => (
                  <tr key={v.id} className="hover:bg-[var(--bg-primary)]/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-[var(--text-primary)] print:text-black">#{v.numero}</td>
                    <td className="px-6 py-4 text-[var(--text-secondary)] print:text-black">{formatDate(v.fecha_salida)}</td>
                    <td className="px-6 py-4 font-medium text-[var(--text-primary)] print:text-black">{v.institucion}</td>
                    <td className="px-6 py-4 text-[var(--text-secondary)] print:text-black">{v.servicio}</td>
                    <td className="px-6 py-4 text-sm font-semibold print:text-black">
                      {v.factura ? `Factura N° ${v.factura}` : (v.sin_factura ? 'Sin Factura' : 'Pendiente')}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-[var(--text-primary)] print:text-black">{formatCurrency(v.valor)}</td>
                    <td className="px-6 py-4 text-right font-medium text-emerald-500 print:text-black">{formatCurrency(v.monto_pagado)}</td>
                    <td className={`px-6 py-4 text-right font-medium print:text-black ${v.saldo > 0 ? 'text-amber-500' : 'text-[var(--text-primary)]'}`}>
                      {formatCurrency(v.saldo)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${
                        v.estado_pago === 'pagado'
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      } print:border-none print:bg-transparent print:text-black print:p-0`}>
                        {v.estado_pago ? v.estado_pago.toUpperCase() : 'PENDIENTE'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TransportesReportes;
