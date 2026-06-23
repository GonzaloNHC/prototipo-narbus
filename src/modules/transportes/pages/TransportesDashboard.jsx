import React, { useEffect, useState, useMemo } from 'react';
import { DollarSign, Bus, Clock, FileText, Search, User, RefreshCw, AlertCircle } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import { getDashboardStats, getDashboardRows, getInstituciones } from '../services/transportesService';

const TransportesDashboard = () => {
  const { isDarkMode } = useTheme();
  const [stats, setStats] = useState({ total_ventas: 0, total_recaudado: 0, saldo_pendiente: 0, total_viajes: 0 });
  const [rows, setRows] = useState([]);
  const [instituciones, setInstituciones] = useState([]);
  const [selectedCliente, setSelectedCliente] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error("Error fetching dashboard stats:", err);
      setError("Error al cargar estadísticas del dashboard.");
    }
  };

  const fetchRows = async () => {
    try {
      const data = await getDashboardRows({
        search: search.trim() || undefined,
        cliente: selectedCliente || undefined
      });
      setRows(data);
    } catch (err) {
      console.error("Error fetching dashboard rows:", err);
      setError("Error al cargar viajes del dashboard.");
    }
  };

  const fetchClients = async () => {
    try {
      const data = await getInstituciones();
      setInstituciones(data);
    } catch (err) {
      console.error("Error fetching institutions:", err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    await Promise.all([fetchStats(), fetchRows(), fetchClients()]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    fetchRows();
  }, [selectedCliente]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRows();
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(val);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  return (
    <div className="p-8 min-h-screen" style={{
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'
    }}>
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
        <PageTitle
          icon={Bus}
          title="Dashboard de Viajes Especiales"
          subtitle="Resumen de facturación, cobros y operaciones del módulo de transportes especiales."
          color="#3b82f6"
        />
        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--card-bg)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-xl hover:bg-[var(--border-color)] transition-all cursor-pointer ambient-shadow font-medium"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refrescar
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 flex items-center gap-3">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* TOTAL VENTAS */}
        <div className="premium-card p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--text-secondary)] mb-1">Total Ventas</p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)]">
              {loading ? '...' : formatCurrency(stats.total_ventas)}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500">
            <DollarSign size={24} />
          </div>
        </div>

        {/* RECAUDADO */}
        <div className="premium-card p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--text-secondary)] mb-1">Total Recaudado</p>
            <h3 className="text-2xl font-bold text-emerald-500">
              {loading ? '...' : formatCurrency(stats.total_recaudado)}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500">
            <DollarSign size={24} />
          </div>
        </div>

        {/* SALDO PENDIENTE */}
        <div className="premium-card p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--text-secondary)] mb-1">Saldo Pendiente</p>
            <h3 className="text-2xl font-bold text-amber-500">
              {loading ? '...' : formatCurrency(stats.saldo_pendiente)}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-500">
            <Clock size={24} />
          </div>
        </div>

        {/* TOTAL VIAJES */}
        <div className="premium-card p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--text-secondary)] mb-1">Total Viajes</p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)]">
              {loading ? '...' : stats.total_viajes}
            </h3>
          </div>
          <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-500">
            <Bus size={24} />
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="premium-card p-6 mb-8">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-1 w-full md:w-auto gap-4 flex-wrap md:flex-nowrap">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={18} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por N° viaje, institución o servicio..."
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            
            {/* Client selector */}
            <div className="w-full md:w-[240px]">
              <select
                value={selectedCliente}
                onChange={(e) => setSelectedCliente(e.target.value)}
                className="w-full px-4 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Todas las instituciones</option>
                {instituciones.map((inst) => (
                  <option key={inst.id} value={inst.nombre}>
                    {inst.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full md:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors cursor-pointer"
          >
            Filtrar Resultados
          </button>
        </form>
      </div>

      {/* MAIN TABLE */}
      <div className="premium-card overflow-hidden">
        <div className="p-6 border-b border-[var(--border-color)] flex justify-between items-center">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Viajes Especiales</h2>
          <span className="text-sm text-[var(--text-secondary)]">{rows.length} viajes encontrados</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-primary)] border-b border-[var(--border-color)] text-[var(--text-secondary)] font-semibold text-sm">
                <th className="px-6 py-4">N°</th>
                <th className="px-6 py-4">Fecha Salida</th>
                <th className="px-6 py-4">Institución / Cliente</th>
                <th className="px-6 py-4">Servicio</th>
                <th className="px-6 py-4 text-right">Valor</th>
                <th className="px-6 py-4 text-right">Abonado</th>
                <th className="px-6 py-4 text-right">Saldo</th>
                <th className="px-6 py-4 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-blue-500" />
                    Cargando listado de viajes...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-[var(--text-secondary)]">
                    No se encontraron registros.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--bg-primary)]/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">#{row.numero}</td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{formatDate(row.fecha_salida)}</td>
                    <td className="px-6 py-4 font-medium text-[var(--text-primary)]">{row.institucion}</td>
                    <td className="px-6 py-4 text-[var(--text-secondary)]">{row.servicio}</td>
                    <td className="px-6 py-4 text-right font-medium text-[var(--text-primary)]">{formatCurrency(row.valor)}</td>
                    <td className="px-6 py-4 text-right font-medium text-emerald-500">{formatCurrency(row.monto_pagado)}</td>
                    <td className={`px-6 py-4 text-right font-medium ${row.saldo > 0 ? 'text-amber-500' : 'text-[var(--text-primary)]'}`}>
                      {formatCurrency(row.saldo)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                        row.estado_pago === 'pagado'
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      }`}>
                        {row.estado_pago ? row.estado_pago.toUpperCase() : 'PENDIENTE'}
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

export default TransportesDashboard;
