import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  Users, Activity, PieChart as PieChartIcon, Filter, AlertTriangle, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useViajes } from '../hooks/useViajes';
import { useTheme } from '../../../context/ThemeContext';
import PageTitle from '../../../components/ui/PageTitle';

/* ─── Style tokens ─────────────────────────────────────────────────────── */
const CARD = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'var(--card-bg)',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid var(--border-color)',
  borderRadius: '1.25rem',
  padding: '1.5rem',
  boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0, 0, 0, 0.3)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
  transition: 'transform 0.2s ease',
});

const INPUT_STYLE = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(15, 23, 42, 0.5)' : '#ffffff',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
  borderRadius: '0.75rem',
  padding: '0.65rem 1rem',
  color: isDarkMode ? '#f8fafc' : '#1e293b',
  fontSize: '0.9rem',
  fontWeight: 600,
  outline: 'none',
  width: '100%',
  transition: 'all 0.2s ease',
  colorScheme: isDarkMode ? 'dark' : 'light',
  boxShadow: isDarkMode ? 'none' : '0 1px 2px rgba(0,0,0,0.05)',
});

/* ─── Sub-components ────────────────────────────────────────────────────── */

const Skeleton = ({ h = 28, w = '100%', mt = 4 }) => (
  <div style={{
    height: h, width: w, borderRadius: 8, marginTop: mt,
    background: 'rgba(255,255,255,0.08)',
    animation: 'pulse 1.5s ease-in-out infinite',
  }} />
);

const parseMetricNumber = (value) => {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  const normalized = String(value)
    .replace(',', '.')
    .replace(/[^0-9.-]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getPassengerCount = (viaje) => parseMetricNumber(viaje.boletos);

const parseOccupancyValue = (value) => {
  const parsed = Number.parseFloat(String(value ?? '').replace(',', '.').replace('%', ''));
  return Number.isFinite(parsed) ? parsed : null;
};

const ViajesAnalisisOcupacion = () => {
  const { isDarkMode } = useTheme();

  const getSortedOptions = useCallback((options, selectedKeys, searchTerm = '') => {
    const selected = Array.isArray(selectedKeys) ? selectedKeys : [];
    let filtered = options || [];
    if (searchTerm) {
      filtered = filtered.filter(opt => String(opt).toLowerCase().includes(searchTerm.toLowerCase()));
    }
    return [...filtered].sort((a, b) => {
      const aSel = selected.some(s => String(s) === String(a));
      const bSel = selected.some(s => String(s) === String(b));
      if (aSel && !bSel) return -1;
      if (!aSel && bSel) return 1;
      return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    });
  }, []);

  const {
    loading,
    error,
    viajes,
    stats,
    routeAnalytics,
    lowOccupancy,
    dailyPerformance,
    catalogs,
    filters,
    updateFilters,
  } = useViajes();

  const fechaInicioRef = useRef(null);
  const fechaFinRef = useRef(null);
  const trayectoRef = useRef(null);
  const rutaRef = useRef(null);

  const [isTrayectoOpen, setIsTrayectoOpen] = useState(false);
  const [isRutaOpen, setIsRutaOpen] = useState(false);
  const [isHoraOpen, setIsHoraOpen] = useState(false);
  const [tablePage, setTablePage] = useState(1);
  const itemsPerPage = 10;
  const [occupancyView, setOccupancyView] = useState('trayecto'); // 'trayecto' or 'ruta'

  const [manualFilters, setManualFilters] = useState({
    trayecto: [],
    ruta: [],
    hora_salida: []
  });

  const [localSearch, setLocalSearch] = useState('');
  const [trayectoSearch, setTrayectoSearch] = useState('');
  const [rutaSearch, setRutaSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [alertsExpanded, setAlertsExpanded] = useState(false);

  const applyManualFilters = useCallback((field) => {
    setManualFilters(currentManual => {
      if (field === 'trayecto') {
        updateFilters({
          trayecto: currentManual.trayecto,
          ruta: currentManual.ruta,
          hora_salida: currentManual.hora_salida,
          page: 1
        });
      } else {
        updateFilters({
          [field]: currentManual[field],
          page: 1
        });
      }
      return currentManual;
    });
  }, [updateFilters]);

  const closeAndApplyFilter = (field) => {
    if (field === 'trayecto') {
      setIsTrayectoOpen(false);
      applyManualFilters('trayecto');
    } else if (field === 'ruta') {
      setIsRutaOpen(false);
      applyManualFilters('ruta');
    }
  };

  // Click Outside Hook to manage closing dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (trayectoRef.current && !trayectoRef.current.contains(event.target)) {
        setIsTrayectoOpen(open => {
          if (open) applyManualFilters('trayecto');
          return false;
        });
      }
      if (rutaRef.current && !rutaRef.current.contains(event.target)) {
        setIsRutaOpen(open => {
          if (open) applyManualFilters('ruta');
          return false;
        });
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [applyManualFilters]);

  // Reset search state when dropdowns close
  useEffect(() => {
    if (!isTrayectoOpen) setTrayectoSearch('');
  }, [isTrayectoOpen]);

  useEffect(() => {
    if (!isRutaOpen) setRutaSearch('');
  }, [isRutaOpen]);

  const ocupacionPromedioPowerBI = useMemo(() => {
    const valores = viajes
      .map((viaje) => {
        const boletos = getPassengerCount(viaje);
        const asientos = parseMetricNumber(viaje.cant_asientos);
        return boletos > 0 && asientos > 0 ? (boletos / asientos) * 100 : null;
      })
      .filter((value) => value !== null);

    if (!valores.length) return stats?.ocupacion_promedio_dia || 0;
    const promedio = valores.reduce((sum, value) => sum + value, 0) / valores.length;
    return Number(promedio.toFixed(2));
  }, [viajes, stats?.ocupacion_promedio_dia]);



  useEffect(() => {
    setManualFilters({
      trayecto: filters.trayecto,
      ruta: filters.ruta,
      hora_salida: filters.hora_salida
    });
  }, [filters.trayecto, filters.ruta, filters.hora_salida]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    // We no longer reset all selectable filters when a dynamic parameter changes
    // to allow refined analysis across date ranges.
    updateFilters({
      [name]: value,
      page: 1
    });
  };

  const handleMonthYearChange = (type, value) => {
    const now = new Date();
    let year, month;

    if (filters.fecha_inicio) {
      const parts = filters.fecha_inicio.split('-');
      year = parseInt(parts[0]);
      month = parseInt(parts[1]);
    } else {
      year = now.getFullYear();
      month = now.getMonth() + 1;
    }

    if (type === 'month') month = parseInt(value);
    if (type === 'year') year = parseInt(value);

    if (month && year) {
      const firstDay = new Date(year, month - 1, 1);
      const lastDay = new Date(year, month, 0);

      const formatDate = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      };

      updateFilters({
        fecha_inicio: formatDate(firstDay),
        fecha_fin: formatDate(lastDay),
        page: 1
      });
    }
  };

  const toggleManualFilter = (field, value) => {
    setManualFilters(prev => {
      const current = prev[field] || [];
      const updated = current.includes(value)
        ? current.filter(item => item !== value)
        : [...current, value];

      if (field === 'trayecto') {
        const reset = {
          ruta: [],
          hora_salida: []
        };
        return { ...prev, ...reset, [field]: updated };
      }

      return { ...prev, [field]: updated };
    });
  };

  const handleSelectAllManual = (field, all = true) => {
    const catalogMap = {
      trayecto: catalogs.trayectos,
      ruta: catalogs.rutas,
      hora_salida: catalogs.horas_salida
    };
    const updated = all ? [...(catalogMap[field] || [])] : [];

    setManualFilters(prev => {
      const newState = { ...prev, [field]: updated };
      if (field === 'trayecto') {
        newState.ruta = [];
        newState.hora_salida = [];
      }
      return newState;
    });
  };

  const routePerformance = useMemo(() => {
    const map = {};
    viajes.forEach(v => {
      const name = v.nombre || v.trayecto;
      if (!map[name]) map[name] = { name, total_pax: 0, total_seats: 0 };

      const pax = getPassengerCount(v);
      const seats = parseMetricNumber(v.cant_asientos);

      map[name].total_pax += pax;
      map[name].total_seats += seats;
    });
    return Object.values(map)
      .map(r => ({
        name: r.name,
        ocupacion_promedio: r.total_seats > 0 ? (r.total_pax / r.total_seats) * 100 : 0
      }))
      .sort((a, b) => b.ocupacion_promedio - a.ocupacion_promedio);
  }, [viajes]);

  const hourlyOccupancy = useMemo(() => {
    const map = {};
    viajes.forEach(v => {
      const hour = v.hora_salida ? v.hora_salida.slice(0, 5) : '00:00';
      if (!map[hour]) map[hour] = { hour, total_pax: 0, total_seats: 0 };

      const pax = getPassengerCount(v);
      const seats = parseMetricNumber(v.cant_asientos);

      map[hour].total_pax += pax;
      map[hour].total_seats += seats;
    });
    return Object.values(map)
      .map(h => ({
        hour: h.hour,
        ocupacion_promedio: h.total_seats > 0 ? (h.total_pax / h.total_seats) * 100 : 0
      }))
      .sort((a, b) => a.hour.localeCompare(b.hour));
  }, [viajes]);

  const filteredRouteAnalytics = useMemo(() => {
    let data = [...routeAnalytics].sort((a, b) => b.ocupacion_promedio - a.ocupacion_promedio);
    if (localSearch) {
      data = data.filter(r => r.trayecto.toLowerCase().includes(localSearch.toLowerCase()));
    }
    return showAll ? data : data.slice(0, 15);
  }, [routeAnalytics, localSearch, showAll]);

  const filteredRoutePerformance = useMemo(() => {
    let data = [...routePerformance].sort((a, b) => b.ocupacion_promedio - a.ocupacion_promedio);
    if (localSearch) {
      data = data.filter(r => r.name.toLowerCase().includes(localSearch.toLowerCase()));
    }
    return showAll ? data : data.slice(0, 15);
  }, [routePerformance, localSearch, showAll]);

  const handleExport = () => {
    if (!viajes.length) return;
    const headers = ['ID Viaje', 'Fecha', 'Hora', 'Trayecto', 'Bus', 'Boletos', 'Ocupación'];
    const rows = viajes.map(v => [
      v.id_viaje,
      v.fecha_salida,
      v.hora_salida,
      v.trayecto,
      v.n_bus,
      v.boletos,
      v.ocupacion
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ocupacion_${filters.fecha_inicio || 'inicio'}_${filters.fecha_fin || 'fin'}.csv`;
    link.click();
  };

  return (
    <div
      className="p-6 md:p-8 min-h-screen text-[var(--text-primary)] transition-all duration-500"
      style={{
        background: isDarkMode
          ? 'radial-gradient(circle at top left, #0f172a, #020617)'
          : 'var(--bg-secondary)'
      }}
    >
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <PageTitle icon={Users} title="Análisis de Ocupación" subtitle="Monitoreo en tiempo real de la eficiencia operativa y capacidad de carga" color="#10b981" />
        <button
          onClick={handleExport}
          disabled={loading || !viajes.length}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-xl hover:bg-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold transition-all duration-200 cursor-pointer self-end sm:self-auto"
        >
          <Download size={18} /> Exportar Datos
        </button>
      </div>

      {/* FILTERS PANEL */}
      <div className="relative z-50 flex flex-col gap-4 mb-6 overflow-visible" style={{ overflow: 'visible' }}>
        {/* BLOCK 1: DYNAMIC FILTERS */}
        <div className="premium-card p-5 border-emerald-500/10 bg-emerald-500/[0.02]">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-emerald-500" />
            <h2 className="text-[var(--text-primary)] text-xs font-black uppercase tracking-wider">Parámetros Dinámicos</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
            {/* Rango Inicio Container */}
            <div
              className="flex flex-col gap-1.5 cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) {
                  try { input.showPicker(); } catch (err) { }
                }
              }}
            >
              <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer">Rango Inicio</label>
              <input
                type="date"
                name="fecha_inicio"
                value={filters.fecha_inicio}
                onChange={handleFilterChange}
                className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                style={{ colorScheme: isDarkMode ? 'dark' : 'light' }}
              />
            </div>
            {/* Rango Fin Container */}
            <div
              className="flex flex-col gap-1.5 cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) {
                  try { input.showPicker(); } catch (err) { }
                }
              }}
            >
              <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer">Rango Fin</label>
              <input
                type="date"
                name="fecha_fin"
                value={filters.fecha_fin}
                onChange={handleFilterChange}
                className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                style={{ colorScheme: isDarkMode ? 'dark' : 'light' }}
              />
            </div>
            <div>
              <label htmlFor="year-select" style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.35rem', display: 'block', cursor: 'pointer' }}>Año</label>
              <select
                id="year-select"
                value={filters.fecha_inicio ? filters.fecha_inicio.split('-')[0] : ''}
                onChange={(e) => handleMonthYearChange('year', e.target.value)}
                style={{ ...INPUT_STYLE(isDarkMode), padding: '0.45rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <option value="">Año</option>
                {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="month-select" style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.35rem', display: 'block', cursor: 'pointer' }}>Mes</label>
              <select
                id="month-select"
                value={filters.fecha_inicio ? parseInt(filters.fecha_inicio.split('-')[1]) : ''}
                onChange={(e) => handleMonthYearChange('month', e.target.value)}
                style={{ ...INPUT_STYLE(isDarkMode), padding: '0.45rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <option value="">Mes</option>
                {[
                  { v: 1, l: 'Enero' }, { v: 2, l: 'Febrero' }, { v: 3, l: 'Marzo' },
                  { v: 4, l: 'Abril' }, { v: 5, l: 'Mayo' }, { v: 6, l: 'Junio' },
                  { v: 7, l: 'Julio' }, { v: 8, l: 'Agosto' }, { v: 9, l: 'Septiembre' },
                  { v: 10, l: 'Octubre' }, { v: 11, l: 'Noviembre' }, { v: 12, l: 'Diciembre' }
                ].map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="clasificacion-select" style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.35rem', display: 'block', cursor: 'pointer' }}>Clasificación</label>
              <select
                id="clasificacion-select"
                name="clasificacion"
                value={filters.clasificacion}
                onChange={handleFilterChange}
                style={{ ...INPUT_STYLE(isDarkMode), padding: '0.45rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <option value="">Todas</option>
                {(catalogs.clasificaciones || []).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="threshold-input" style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.35rem', display: 'block', cursor: 'pointer' }}>Umbral (%)</label>
              <input
                id="threshold-input"
                type="number"
                name="threshold"
                value={filters.threshold}
                onChange={handleFilterChange}
                min="1"
                max="100"
                style={{ ...INPUT_STYLE(isDarkMode), padding: '0.45rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }}
              />
            </div>
          </div>
        </div>

        {/* BLOCK 2: SELECTABLE FILTERS */}
        <div className="premium-card relative z-50 overflow-visible p-5 border-blue-500/10 bg-blue-500/[0.02]" style={{ overflow: 'visible' }}>
          <div className="flex items-center gap-2 mb-4">
            <Filter size={16} className="text-blue-500" />
            <h2 className="text-[var(--text-primary)] text-xs font-black uppercase tracking-wider">Filtros de Refinamiento</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            {/* TRAYECTO (ORIGEN - DESTINO) -> Labeled as Ruta */}
            <div
              ref={trayectoRef}
              style={{ position: 'relative', zIndex: isTrayectoOpen ? 80 : 2 }}
            >
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.35rem', display: 'block', cursor: 'pointer' }}>Ruta</label>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsTrayectoOpen(!isTrayectoOpen);
                }}
                style={{ ...INPUT_STYLE(isDarkMode), padding: '0.45rem 0.75rem', fontSize: '0.8rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              >
                <span className="truncate">{manualFilters.trayecto.length === 0 ? 'Todas' : `${manualFilters.trayecto.length} sel.`}</span>
                <Filter size={12} className="text-[var(--text-secondary)]" />
              </button>
              <AnimatePresence>
                {isTrayectoOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    onClick={(e) => e.stopPropagation()}
                    style={{ position: 'absolute', top: 'calc(100% + 0.5rem)', left: 0, right: 0, zIndex: 9999, background: isDarkMode ? '#1e293b' : '#ffffff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '0.75rem', padding: '0.75rem', boxShadow: '0 18px 45px rgba(0,0,0,0.28)' }}
                  >
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <button onClick={() => handleSelectAllManual('trayecto', true)} style={{ flex: 1, padding: '0.35rem', fontSize: '0.7rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}>Todos</button>
                      <button onClick={() => handleSelectAllManual('trayecto', false)} style={{ flex: 1, padding: '0.35rem', fontSize: '0.7rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}>Limpiar</button>
                    </div>
                    {/* BUSCADOR DE TRAYECTO */}
                    <input
                      type="text"
                      placeholder="Buscar ruta..."
                      value={trayectoSearch}
                      onChange={(e) => setTrayectoSearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg py-1.5 px-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-blue-500 mb-2"
                      style={{ background: isDarkMode ? 'rgba(15, 23, 42, 0.3)' : '#f8fafc' }}
                    />
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {getSortedOptions(catalogs.trayectos, manualFilters.trayecto, trayectoSearch).map(t => (
                        <label key={t} className="flex items-center gap-2 p-1 text-xs font-medium text-[var(--text-primary)] cursor-pointer hover:bg-[var(--bg-secondary)] rounded-md transition select-none">
                          <input type="checkbox" checked={manualFilters.trayecto.includes(t)} onChange={() => toggleManualFilter('trayecto', t)} className="w-3.5 h-3.5 text-blue-500 rounded border-[var(--border-color)] focus:ring-0 cursor-pointer" />
                          <span className="truncate">{t}</span>
                        </label>
                      ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem', borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, paddingTop: '0.5rem' }}>
                      <button
                        onClick={() => closeAndApplyFilter('trayecto')}
                        style={{ padding: '0.4rem 1rem', fontSize: '0.75rem', background: '#3b82f6', color: '#ffffff', border: 'none', borderRadius: '0.4rem', fontWeight: 'bold', cursor: 'pointer' }}
                      >
                        Aplicar
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* RUTA (NOMBRE DEL SERVICIO) -> Labeled as Trayecto */}
            <div
              ref={rutaRef}
              style={{ position: 'relative', zIndex: isRutaOpen ? 80 : 2 }}
            >
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.35rem', display: 'block', cursor: 'pointer' }}>Trayecto</label>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRutaOpen(!isRutaOpen);
                }}
                style={{ ...INPUT_STYLE(isDarkMode), padding: '0.45rem 0.75rem', fontSize: '0.8rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              >
                <span className="truncate">{manualFilters.ruta.length === 0 ? 'Todos' : `${manualFilters.ruta.length} sel.`}</span>
                <Filter size={12} className="text-[var(--text-secondary)]" />
              </button>
              <AnimatePresence>
                {isRutaOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    onClick={(e) => e.stopPropagation()}
                    style={{ position: 'absolute', top: 'calc(100% + 0.5rem)', left: 0, right: 0, zIndex: 9999, background: isDarkMode ? '#1e293b' : '#ffffff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '0.75rem', padding: '0.75rem', boxShadow: '0 18px 45px rgba(0,0,0,0.28)' }}
                  >
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <button onClick={() => handleSelectAllManual('ruta', true)} style={{ flex: 1, padding: '0.35rem', fontSize: '0.7rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}>Todos</button>
                      <button onClick={() => handleSelectAllManual('ruta', false)} style={{ flex: 1, padding: '0.35rem', fontSize: '0.7rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', border: 'none', borderRadius: '0.4rem', cursor: 'pointer' }}>Limpiar</button>
                    </div>
                    {/* BUSCADOR DE RUTA */}
                    <input
                      type="text"
                      placeholder="Buscar trayecto..."
                      value={rutaSearch}
                      onChange={(e) => setRutaSearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg py-1.5 px-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-blue-500 mb-2"
                      style={{ background: isDarkMode ? 'rgba(15, 23, 42, 0.3)' : '#f8fafc' }}
                    />
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {getSortedOptions(catalogs.rutas, manualFilters.ruta, rutaSearch).map(r => (
                        <label key={r} className="flex items-center gap-2 p-1 text-xs font-medium text-[var(--text-primary)] cursor-pointer hover:bg-[var(--bg-secondary)] rounded-md transition select-none">
                          <input type="checkbox" checked={manualFilters.ruta.includes(r)} onChange={() => toggleManualFilter('ruta', r)} className="w-3.5 h-3.5 text-blue-500 rounded border-[var(--border-color)] focus:ring-0 cursor-pointer" />
                          <span className="truncate">{r}</span>
                        </label>
                      ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem', borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, paddingTop: '0.5rem' }}>
                      <button
                        onClick={() => closeAndApplyFilter('ruta')}
                        style={{ padding: '0.4rem 1rem', fontSize: '0.75rem', background: '#3b82f6', color: '#ffffff', border: 'none', borderRadius: '0.4rem', fontWeight: 'bold', cursor: 'pointer' }}
                      >
                        Aplicar
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        {/* LOW OCCUPANCY ALERTS */}
        <AnimatePresence>
          {lowOccupancy.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="premium-card p-5 mb-6 border-red-500/20 bg-red-500/5"
            >
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center text-red-500 animate-pulse">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h3 className="text-red-500 font-extrabold text-lg">Alertas de Ocupación Crítica</h3>
                    <p className="text-red-400 text-xs font-bold">Viajes con ocupación menor al {filters.threshold}% ({lowOccupancy.length} alertas)</p>
                  </div>
                </div>

                {lowOccupancy.length > 8 && (
                  <button
                    onClick={() => setAlertsExpanded(!alertsExpanded)}
                    className="px-4 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-500 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    {alertsExpanded ? 'Contraer' : `Ver todas las ${lowOccupancy.length} alertas`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto pr-1">
                {(alertsExpanded ? lowOccupancy : lowOccupancy.slice(0, 8)).map((v, idx) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={`${v.n_bus}-${v.fecha_salida}-${idx}`}
                    className="bg-[var(--card-bg)] border border-[var(--border-color)] p-3.5 rounded-xl flex justify-between items-center shadow-sm"
                  >
                    <div>
                      <div className="text-[var(--text-primary)] text-sm font-bold">Bus {v.n_bus}</div>
                      <div className="text-[var(--text-secondary)] text-[11px] font-semibold mt-0.5">{v.fecha_salida} | {v.hora_salida} hrs</div>
                      <div className="text-[var(--text-secondary)] text-xs font-bold mt-1 truncate max-w-[150px]">{v.nombre || v.trayecto}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-red-500 text-lg font-black">{v.ocupacion}</div>
                      <div className="text-[var(--text-secondary)] text-[9px] uppercase font-bold tracking-wider">Ocupación</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          {/* GAUGE CHART - OCUPACION GLOBAL */}
          <div className="premium-card p-5 lg:col-span-4 flex flex-col items-center justify-center min-h-[300px]">
            <h3 className="text-[var(--text-primary)] text-lg font-bold mb-4">Ocupación Promedio</h3>
            <div className="h-48 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={[{ value: ocupacionPromedioPowerBI }, { value: Math.max(0, 100 - ocupacionPromedioPowerBI) }]} cx="50%" cy="80%" startAngle={180} endAngle={0} innerRadius={60} outerRadius={85} paddingAngle={0} dataKey="value">
                    <Cell fill={ocupacionPromedioPowerBI > 80 ? '#10b981' : ocupacionPromedioPowerBI > 50 ? '#f59e0b' : '#ef4444'} />
                    <Cell fill={isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9'} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', top: '65%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: '2.5rem', fontWeight: 900, color: 'var(--text-primary)' }}>{ocupacionPromedioPowerBI}%</p>
                <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Global</p>
              </div>
            </div>
          </div>

          {/* OCUPACION POR DIA */}
          <div className="premium-card p-5 lg:col-span-8 flex flex-col min-h-[300px]">
            <h3 className="text-[var(--text-primary)] text-lg font-bold mb-6">Ocupación por Día de la Semana</h3>
            <div className="h-48 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyPerformance}>
                  <defs>
                    <linearGradient id="colorOptimo" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0.25} />
                    </linearGradient>
                    <linearGradient id="colorRegular" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.25} />
                    </linearGradient>
                    <linearGradient id="colorAlerta" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.25} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"} />
                  <XAxis dataKey="dia_semana" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }} unit="%" />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    contentStyle={{
                      background: isDarkMode ? '#0f172a' : '#fff',
                      borderRadius: '12px',
                      border: '1px solid var(--border-color)',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem'
                    }}
                    labelStyle={{ fontWeight: 'bold' }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                  />
                  <Bar dataKey="ocupacion_avg" radius={[8, 8, 0, 0]} barSize={40}>
                    {dailyPerformance.map((entry, index) => {
                      const fillUrl = entry.ocupacion_avg > 85 ? 'url(#colorOptimo)' : entry.ocupacion_avg > 60 ? 'url(#colorRegular)' : 'url(#colorAlerta)';
                      const strokeColor = entry.ocupacion_avg > 85 ? '#10b981' : entry.ocupacion_avg > 60 ? '#3b82f6' : '#f59e0b';
                      return (
                        <Cell
                          key={`cell-${index}`}
                          fill={fillUrl}
                          stroke={strokeColor}
                          strokeWidth={1}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* RANKING DE OCUPACION */}
        <div className="premium-card p-5 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <Activity size={18} />
              </div>
              <div>
                <h3 className="text-[var(--text-primary)] text-lg font-bold">Ranking de Eficiencia</h3>
                <p className="text-[var(--text-secondary)] text-xs">Análisis profundo por {occupancyView === 'trayecto' ? 'Ruta' : 'Trayecto Específico'}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center w-full sm:w-auto">
              {/* Search Bar for Ranking */}
              <div className="relative flex-1 sm:flex-initial">
                <input
                  type="text"
                  placeholder="Filtrar por nombre..."
                  value={localSearch || ''}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-1.5 pl-9 pr-3 text-[var(--text-primary)] font-semibold text-xs outline-none focus:border-blue-500"
                />
                <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              </div>

              <div className="flex bg-[var(--bg-secondary)] p-1 rounded-xl border border-[var(--border-color)]">
                <button
                  onClick={() => setShowAll(!showAll)}
                  className={`px-3 py-1 rounded-lg border-none cursor-pointer text-xs font-bold transition-all ${showAll ? 'bg-blue-500 text-white shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                >
                  {showAll ? 'Ver Top 15' : 'Ver Todos'}
                </button>
              </div>

              <div className="flex bg-[var(--bg-secondary)] p-1 rounded-xl border border-[var(--border-color)]">
                <button onClick={() => setOccupancyView('trayecto')} className={`px-3.5 py-1 rounded-lg border-none cursor-pointer text-xs font-bold transition-all ${occupancyView === 'trayecto' ? 'bg-emerald-500 text-white shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>Por Ruta</button>
                <button onClick={() => setOccupancyView('ruta')} className={`px-3.5 py-1 rounded-lg border-none cursor-pointer text-xs font-bold transition-all ${occupancyView === 'ruta' ? 'bg-emerald-500 text-white shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>Por Trayecto</button>
              </div>
            </div>
          </div>

          {/* CHART CONTAINER WITH INDEPENDENT SCROLL */}
          <div className="h-[480px] overflow-y-auto pr-2 divide-y divide-[var(--border-color)]/20">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${occupancyView}-${showAll}-${localSearch}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                style={{
                  height: Math.max(450, (
                    (occupancyView === 'trayecto' ? filteredRouteAnalytics : filteredRoutePerformance).length
                  ) * 35)
                }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={occupancyView === 'trayecto' ? filteredRouteAnalytics : filteredRoutePerformance}
                    layout="vertical"
                    margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient id="colorDeepOptimo" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#065f46" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#065f46" stopOpacity={0.9} />
                      </linearGradient>
                      <linearGradient id="colorRankingOptimo" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.9} />
                      </linearGradient>
                      <linearGradient id="colorRankingMedium" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#facc15" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#facc15" stopOpacity={0.9} />
                      </linearGradient>
                      <linearGradient id="colorRankingLow" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fb923c" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#fb923c" stopOpacity={0.9} />
                      </linearGradient>
                      <linearGradient id="colorRankingCritical" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.9} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} unit="%" domain={[0, 100]} />
                    <YAxis
                      dataKey={occupancyView === 'trayecto' ? "trayecto" : "name"}
                      type="category"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--text-primary)', fontSize: 10, fontWeight: 700 }}
                      width={150}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      contentStyle={{
                        background: isDarkMode ? '#0f172a' : '#fff',
                        borderRadius: '12px',
                        border: '1px solid var(--border-color)',
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.15)',
                        fontSize: '0.85rem',
                        color: 'var(--text-primary)'
                      }}
                      labelStyle={{ fontWeight: 'bold' }}
                      itemStyle={{ color: 'var(--text-primary)' }}
                    />
                    <Bar dataKey="ocupacion_promedio" radius={[0, 6, 6, 0]} barSize={16}>
                      {(occupancyView === 'trayecto' ? filteredRouteAnalytics : filteredRoutePerformance).map((entry, index) => {
                        const val = entry.ocupacion_promedio;
                        const fillUrl = val >= 100 ? "url(#colorDeepOptimo)" : val >= 80 ? "url(#colorRankingOptimo)" : val >= 60 ? "url(#colorRankingMedium)" : val >= 40 ? "url(#colorRankingLow)" : "url(#colorRankingCritical)";
                        const strokeColor = val >= 100 ? '#065f46' : val >= 80 ? '#10b981' : val >= 60 ? '#facc15' : val >= 40 ? '#fb923c' : '#f43f5e';
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={fillUrl}
                            stroke={strokeColor}
                            strokeWidth={1}
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* MATRIZ DE AUDITORIA */}
        <div className="premium-card p-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
            <h3 className="text-[var(--text-primary)] text-xl font-bold">Matriz de Auditoría de Ocupación</h3>
            <div className="flex gap-4 items-center">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-wider">ÓPTIMO</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-wider">REGULAR</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                <span className="text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-wider">CRÍTICO</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[var(--bg-secondary)] border-b border-[var(--border-color)]">
                  <th className="px-5 py-3.5 font-bold text-[var(--text-secondary)]">Fecha/Hora</th>
                  <th className="px-5 py-3.5 font-bold text-[var(--text-secondary)]">Ruta</th>
                  <th className="px-5 py-3.5 font-bold text-[var(--text-secondary)] text-center">Bus</th>
                  <th className="px-5 py-3.5 font-bold text-[var(--text-secondary)] text-center">Pasajes</th>
                  <th className="px-5 py-3.5 font-bold text-[var(--text-secondary)] text-center">Ocupación</th>
                  <th className="px-5 py-3.5 font-bold text-[var(--text-secondary)] text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {viajes.slice((tablePage - 1) * itemsPerPage, tablePage * itemsPerPage).map((v, idx) => {
                  const occVal = parseOccupancyValue(v.ocupacion);
                  const hasOccupancy = occVal !== null;
                  const statusColor = !hasOccupancy ? '#64748b' : occVal > 80 ? '#10b981' : occVal > 50 ? '#f59e0b' : '#f43f5e';
                  const occupancyWidth = hasOccupancy ? Math.max(0, Math.min(100, occVal)) : 0;
                  return (
                    <tr key={idx} className="hover-row transition-colors">
                      <td className="px-5 py-3.5 font-bold text-[var(--text-primary)]">
                        {v.fecha_salida} <span className="text-[var(--text-secondary)] text-xs font-medium ml-1">({v.hora_salida})</span>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-[var(--text-primary)]">{v.trayecto}</td>
                      <td className="px-5 py-3.5 text-center font-semibold text-[var(--text-secondary)]">{v.n_bus}</td>
                      <td className="px-5 py-3.5 text-center font-extrabold text-blue-500">{getPassengerCount(v)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-12 h-1.5 bg-gray-500/10 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${occupancyWidth}%`, backgroundColor: statusColor }} />
                          </div>
                          <span className="text-xs font-extrabold" style={{ color: statusColor }}>{v.ocupacion}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span
                          className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase"
                          style={{ backgroundColor: `${statusColor}15`, color: statusColor }}
                        >
                          {occVal > 80 ? 'Óptimo' : occVal > 50 ? 'Regular' : 'Crítico'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-4">
            <span className="text-xs text-[var(--text-secondary)] font-semibold">
              Mostrando página {tablePage} de {Math.max(1, Math.ceil(viajes.length / itemsPerPage))} ({viajes.length} viajes)
            </span>

            <div className="flex gap-2">
              <button
                disabled={tablePage === 1}
                onClick={() => setTablePage(prev => prev - 1)}
                className="px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--card-bg)] border border-[var(--border-color)] rounded-lg cursor-pointer hover:bg-[var(--bg-secondary)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                Anterior
              </button>
              <button
                disabled={tablePage >= Math.ceil(viajes.length / itemsPerPage)}
                onClick={() => setTablePage(prev => prev + 1)}
                className="px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--card-bg)] border border-[var(--border-color)] rounded-lg cursor-pointer hover:bg-[var(--bg-secondary)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                Siguiente
              </button>
            </div>
          </div>
        </div>
      </motion.div>
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-8 right-8 bg-red-950 border border-red-500/30 rounded-2xl p-5 text-red-300 z-[200] backdrop-blur-md shadow-xl font-semibold text-sm"
          >
            ⚠️ {error}
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: ${isDarkMode ? 'invert(1)' : 'none'};
          cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default ViajesAnalisisOcupacion;
