import React, { useState, useMemo, useEffect, memo } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area, ReferenceLine
} from 'recharts';
import {
  MapPin, Users, Ticket, DollarSign, Search, Loader2, Download, Table, BarChart3, PieChart as PieChartIcon, Filter, TrendingDown, Activity, TrendingUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useViajes } from '../hooks/useViajes';
import { getPasajesContactos, getViajesStatsSummary, getViajesDailyPerformance } from '../services/viajesService';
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

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#ec4899'];

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

/* ─── Sub-components ────────────────────────────────────────────────────── */

const Skeleton = ({ h = 28, w = '100%', mt = 4 }) => (
  <div style={{
    height: h, width: w, borderRadius: 8, marginTop: mt,
    background: 'rgba(255,255,255,0.08)',
    animation: 'pulse 1.5s ease-in-out infinite',
  }} />
);

const StatCard = ({ icon: Icon, label, value, unit, color, loading, isDarkMode }) => (
  <div style={{ ...CARD(isDarkMode), display: 'flex', alignItems: 'center', gap: '1.25rem', padding: '1.25rem 1.5rem' }}>
    <div style={{
      width: 48, height: 48, borderRadius: '1rem', flexShrink: 0,
      background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      border: `1px solid ${color}33`
    }}>
      <Icon size={24} style={{ color }} />
    </div>
    <div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
        {label}
      </p>
      {loading
        ? <Skeleton h={26} w={100} />
        : <p style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 800, margin: '0.1rem 0 0', lineHeight: 1.2 }}>
          {value} <span style={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 600 }}>{unit}</span>
        </p>
      }
    </div>
  </div>
);

// Memoized Chart Components
const MemoizedPieChart = memo(({ data, isDarkMode, COLORS, stats, filters, classificationAnalytics }) => (
  <ResponsiveContainer width="100%" height="100%">
    <PieChart>
      <Pie
        data={classificationAnalytics.length > 1 && filters.trayecto.length === 0 ? classificationAnalytics.map(c => ({
          name: c.clasificacion,
          value: c.venta_boleteria + (c.venta_ruta || 0)
        })) : [
          { name: 'Oficina', value: stats?.total_venta_boleteria || 0 },
          { name: 'Ruta', value: stats?.total_venta_ruta || 0 }
        ]}
        dataKey="value"
        nameKey="name"
        cx="50%" cy="50%"
        innerRadius={60}
        outerRadius={100}
        paddingAngle={5}
        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        labelLine={{ stroke: 'var(--text-secondary)' }}
      >
        {classificationAnalytics.length > 1 && filters.trayecto.length === 0
          ? classificationAnalytics.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))
          : [
            <Cell key="cell-ofi" fill="#3b82f6" />,
            <Cell key="cell-ruta" fill="#10b981" />
          ]
        }
      </Pie>
      <Tooltip
        contentStyle={{
          background: isDarkMode ? '#0f172a' : '#fff',
          border: '1px solid var(--border-color)',
          borderRadius: 12,
          color: 'var(--text-primary)'
        }}
        itemStyle={{ color: 'var(--text-primary)' }}
        formatter={(val) => val.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' })}
      />
      <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)', paddingTop: '10px' }} />
    </PieChart>
  </ResponsiveContainer>
));

const MemoizedBarChartCanales = memo(({ data, isDarkMode }) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data} layout="vertical">
      <defs>
        <linearGradient id="colorCanalBoleteria" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.9} />
        </linearGradient>
        <linearGradient id="colorCanalRuta" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
          <stop offset="100%" stopColor="#10b981" stopOpacity={0.9} />
        </linearGradient>
      </defs>
      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'} />
      <XAxis type="number" hide />
      <YAxis dataKey="clasificacion" type="category" axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{ fill: isDarkMode ? '#e2e8f0' : '#475569', fontSize: 11, fontWeight: 600 }} width={100} />
      <Tooltip
        contentStyle={{ 
          background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)', 
          borderRadius: 12,
          boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
          fontSize: '0.85rem',
          color: isDarkMode ? '#f8fafc' : '#0f172a'
        }}
        labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#94a3b8' : '#475569' }}
        itemStyle={{ color: isDarkMode ? '#f8fafc' : '#0f172a' }}
        formatter={(v) => v.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' })}
      />
      <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
      <Bar dataKey="venta_boleteria" name="Oficina" fill="url(#colorCanalBoleteria)" stroke="#3b82f6" strokeWidth={1} radius={[0, 6, 6, 0]} barSize={20} />
      <Bar dataKey="venta_ruta" name="Ruta" fill="url(#colorCanalRuta)" stroke="#10b981" strokeWidth={1} radius={[0, 6, 6, 0]} barSize={20} />
    </BarChart>
  </ResponsiveContainer>
));


/* ─── Main Component ────────────────────────────────────────────────────── */

const ViajesDashboard = () => {
  const { isDarkMode } = useTheme();
  const TEXT_PRIMARY = 'var(--text-primary)';
  const TEXT_SECONDARY = 'var(--text-secondary)';
  const INPUT = INPUT_STYLE(isDarkMode);

  const {
    loading,
    loadingStats,
    loadingCharts,
    loadingTable,
    error,
    viajes,
    stats,
    routeAnalytics,
    classificationAnalytics,
    salesDistribution,
    lowOccupancy,
    dailyPerformance,
    catalogs,
    filters,
    updateFilters,
    updateMultiFilter,
    refreshData
  } = useViajes();

  const [isConductorOpen, setIsConductorOpen] = useState(false);
  const [isTrayectoOpen, setIsTrayectoOpen] = useState(false);
  const [isRutaOpen, setIsRutaOpen] = useState(false);
  const [isBusOpen, setIsBusOpen] = useState(false);
  const [isHoraOpen, setIsHoraOpen] = useState(false);
  const [chartViewMode, setChartViewMode] = useState('total'); // 'total' or 'trip'
  const [ticketMetric, setTicketMetric] = useState('boletos_totales'); // 'boletos_totales', 'boletos_oficina', 'boletos_ruta'
  const [activeTab, setActiveTab] = useState('rutas');
  const [conductorMetric, setConductorMetric] = useState('total');
  const [selectedConductor, setSelectedConductor] = useState('');
  const [tablePage, setTablePage] = useState(1);
  const [exportingContactos, setExportingContactos] = useState(false);
  const itemsPerPage = 10;

  // --- Estados y efectos de comparación mensual ---
  const [compareMonth1, setCompareMonth1] = useState('');
  const [compareMonth2, setCompareMonth2] = useState('');
  const [compareStats1, setCompareStats1] = useState(null);
  const [compareStats2, setCompareStats2] = useState(null);
  const [compareDaily1, setCompareDaily1] = useState([]);
  const [compareDaily2, setCompareDaily2] = useState([]);
  const [compareDailyMetric, setCompareDailyMetric] = useState('ventas');
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [compareError, setCompareError] = useState(null);

  // Generación de la lista de los últimos 24 meses
  const availableMonths = useMemo(() => {
    const months = [];
    const currentDate = new Date();
    const startYear = 2024;
    const endYear = currentDate.getFullYear();
    const endMonth = currentDate.getMonth();

    const monthNames = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];

    for (let year = endYear; year >= startYear; year--) {
      const startM = year === endYear ? endMonth : 11;
      for (let m = startM; m >= 0; m--) {
        months.push({
          value: `${year}-${String(m + 1).padStart(2, '0')}`,
          label: `${monthNames[m]} ${year}`
        });
      }
    }
    return months;
  }, []);

  // Inicializar selección por defecto (Mes 1: anterior, Mes 2: actual)
  useEffect(() => {
    if (availableMonths.length >= 2 && !compareMonth1 && !compareMonth2) {
      setCompareMonth1(availableMonths[1].value);
      setCompareMonth2(availableMonths[0].value);
    }
  }, [availableMonths, compareMonth1, compareMonth2]);

  // Petición de datos de comparación al cambiar meses o filtros
  useEffect(() => {
    const fetchComparison = async () => {
      if (!compareMonth1 || !compareMonth2) return;
      setLoadingCompare(true);
      setCompareError(null);

      try {
        const getMonthRange = (ym) => {
          const [year, month] = ym.split('-').map(Number);
          const start = `${year}-${String(month).padStart(2, '0')}-01`;
          const lastDay = new Date(year, month, 0).getDate();
          const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
          return { start, end };
        };

        const range1 = getMonthRange(compareMonth1);
        const range2 = getMonthRange(compareMonth2);

        const commonParams = {};
        const filterKeys = ['dia_semana', 'clasificacion', 'trayecto', 'n_bus', 'conductor', 'hora_salida', 'ruta'];
        filterKeys.forEach(key => {
          const val = filters[key];
          if (val !== '' && val !== null && (!Array.isArray(val) || val.length > 0)) {
            commonParams[key] = val;
          }
        });

        const params1 = { ...commonParams, fecha_inicio: range1.start, fecha_fin: range1.end };
        const params2 = { ...commonParams, fecha_inicio: range2.start, fecha_fin: range2.end };

        const [stats1, stats2, daily1, daily2] = await Promise.all([
          getViajesStatsSummary(params1),
          getViajesStatsSummary(params2),
          getViajesDailyPerformance(params1),
          getViajesDailyPerformance(params2)
        ]);

        setCompareStats1(stats1);
        setCompareStats2(stats2);
        setCompareDaily1(daily1 || []);
        setCompareDaily2(daily2 || []);
      } catch (err) {
        console.error('Error fetching comparison stats:', err);
        setCompareError('Error al cargar datos de comparación');
      } finally {
        setLoadingCompare(false);
      }
    };

    fetchComparison();
  }, [
    compareMonth1,
    compareMonth2,
    filters.dia_semana,
    filters.clasificacion,
    filters.trayecto,
    filters.n_bus,
    filters.conductor,
    filters.hora_salida,
    filters.ruta
  ]);

  // Comparativa acumulada de días de la semana
  const dailyComparisonData = useMemo(() => {
    if (!compareDaily1?.length || !compareDaily2?.length) return [];

    const getLabelForValue = (val) => {
      const found = availableMonths.find(m => m.value === val);
      return found ? found.label : val;
    };

    const daysOrder = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const map1 = new Map(compareDaily1.map(d => [d.dia_semana, d]));
    const map2 = new Map(compareDaily2.map(d => [d.dia_semana, d]));

    const month1Label = getLabelForValue(compareMonth1) || 'Mes A';
    const month2Label = getLabelForValue(compareMonth2) || 'Mes B';

    return daysOrder.map(day => {
      const d1 = map1.get(day) || { venta_boleteria_avg: 0, venta_ruta_avg: 0, ocupacion_avg: 0, cantidad_viajes: 0 };
      const d2 = map2.get(day) || { venta_boleteria_avg: 0, venta_ruta_avg: 0, ocupacion_avg: 0, cantidad_viajes: 0 };

      const totalVenta1 = (d1.venta_boleteria_avg || 0) + (d1.venta_ruta_avg || 0);
      const totalVenta2 = (d2.venta_boleteria_avg || 0) + (d2.venta_ruta_avg || 0);

      return {
        day,
        [month1Label]: totalVenta1,
        [month2Label]: totalVenta2,
        [`${month1Label}_ocupacion`]: d1.ocupacion_avg || 0,
        [`${month2Label}_ocupacion`]: d2.ocupacion_avg || 0,
      };
    });
  }, [compareDaily1, compareDaily2, compareMonth1, compareMonth2, availableMonths]);

  // Local state for manual filters
  const [manualFilters, setManualFilters] = useState({
    trayecto: [],
    ruta: [],
    conductor: [],
    n_bus: [],
    hora_salida: []
  });

  // Keep local state in sync when external filters change (initial load or catalog refresh)
  useEffect(() => {
    setManualFilters({
      trayecto: filters.trayecto,
      ruta: filters.ruta,
      conductor: filters.conductor,
      n_bus: filters.n_bus,
      hora_salida: filters.hora_salida
    });
  }, [filters.trayecto, filters.ruta, filters.conductor, filters.n_bus, filters.hora_salida]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    // We no longer reset all selectable filters when a dynamic parameter changes
    // to allow refined analysis across date ranges or classifications.
    updateFilters({
      [name]: value,
      page: 1
    });
  };

  const toggleManualFilter = (field, value) => {
    setManualFilters(prev => {
      const current = prev[field] || [];
      const updated = current.includes(value)
        ? current.filter(item => item !== value)
        : [...current, value];

      // If we change Trayecto, we reset the other local filters
      if (field === 'trayecto') {
        const reset = {
          ruta: [],
          conductor: [],
          n_bus: [],
          hora_salida: []
        };
        updateFilters({ ...reset, [field]: updated, page: 1 });
        return { ...prev, ...reset, [field]: updated };
      }

      updateFilters({ [field]: updated, page: 1 });
      return { ...prev, [field]: updated };
    });
  };

  const handleSelectAllManual = (field, all = true) => {
    const catalogMap = {
      trayecto: catalogs.trayectos,
      ruta: catalogs.rutas,
      conductor: catalogs.conductores,
      n_bus: catalogs.buses,
      hora_salida: catalogs.horas_salida
    };
    const updated = all ? [...(catalogMap[field] || [])] : [];

    setManualFilters(prev => {
      const newState = { ...prev, [field]: updated };

      // If clearing or selecting all Trayectos, reset others
      if (field === 'trayecto') {
        newState.ruta = [];
        newState.conductor = [];
        newState.n_bus = [];
        newState.hora_salida = [];
      }

      updateFilters({
        trayecto: newState.trayecto,
        ruta: newState.ruta,
        conductor: newState.conductor,
        n_bus: newState.n_bus,
        hora_salida: newState.hora_salida,
        page: 1
      });
      return newState;
    });
  };

  const handleSearch = () => {
    updateFilters(manualFilters);
  };

  const exportParams = useMemo(() => Object.fromEntries(
    Object.entries({
      fecha_inicio: filters.fecha_inicio,
      fecha_fin: filters.fecha_fin,
      dia_semana: filters.dia_semana,
      clasificacion: filters.clasificacion,
      trayecto: filters.trayecto,
      ruta: filters.ruta,
      conductor: filters.conductor,
      n_bus: filters.n_bus,
      hora_salida: filters.hora_salida,
      fechas: filters.fechas
    }).filter(([_, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== '' && value !== null && value !== undefined;
    })
  ), [
    filters.fecha_inicio,
    filters.fecha_fin,
    filters.dia_semana,
    filters.clasificacion,
    filters.trayecto,
    filters.ruta,
    filters.conductor,
    filters.n_bus,
    filters.hora_salida,
    filters.fechas
  ]);

  const conductorData = useMemo(() => {
    const map = {};
    viajes.forEach(v => {
      const firstName = v.nombre_conductor || '';
      const lastName = v.apellido_conductor && v.apellido_conductor !== 'null' ? v.apellido_conductor : '';
      const name = `${firstName} ${lastName}`.trim();

      if (!map[name]) map[name] = { name, office: 0, route: 0, total: 0 };

      const b_ofi = parseInt(String(v.boletos || '0').replace(/[^0-9]/g, '')) || 0;
      const b_ruta = parseInt(String(v.bol_ruta || '0').replace(/[^0-9]/g, '')) || 0;

      map[name].office += b_ofi;
      map[name].route += b_ruta;
      map[name].total += (b_ofi + b_ruta);
    });
    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 15);
  }, [viajes]);

  const tripData = useMemo(() => {
    const uniqueMap = new Map();

    viajes.forEach(v => {
      const key = `${v.fecha_salida}-${v.hora_salida}-${v.nombre_conductor}-${v.n_bus}`;
      const officeVal = parseInt(String(v.boletos || '0').replace(/[^0-9]/g, '')) || 0;
      const routeVal = parseInt(String(v.bol_ruta || '0').replace(/[^0-9]/g, '')) || 0;

      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, { ...v, _office: officeVal, _route: routeVal });
      } else {
        const existing = uniqueMap.get(key);
        existing._office += officeVal;
        existing._route += routeVal;
      }
    });

    return Array.from(uniqueMap.values()).map(v => {
      const firstName = v.nombre_conductor || '';
      const lastName = v.apellido_conductor && v.apellido_conductor !== 'null' ? v.apellido_conductor : '';
      return {
        name: `${v.fecha_salida.split('-').slice(1).reverse().join('/')} ${v.hora_salida} (B${v.n_bus})`,
        office: v._office,
        route: v._route,
        trayecto: v.trayecto,
        conductor: `${firstName} ${lastName}`.trim(),
        fullDate: v.fecha_salida,
        fecha_salida: v.fecha_salida,
        hora_salida: v.hora_salida
      };
    }).reverse();
  }, [viajes]);

  const handleExportContactos = async () => {
    setExportingContactos(true);
    try {
      const response = await getPasajesContactos(exportParams);
      const boletos = response?.boletos || [];

      if (!boletos.length) {
        window.alert('No se encontraron boletos para los filtros seleccionados.');
        return;
      }

      const columns = [
        ['numero_boleto', 'Boleto'],
        ['nombre_pasajero', 'Pasajero'],
        ['email', 'Email'],
        ['telefono', 'Telefono'],
        ['asiento', 'Asiento'],
        ['id_servicio', 'Servicio'],
        ['ruta', 'Ruta'],
        ['origen', 'Origen'],
        ['destino', 'Destino'],
        ['fecha_salida', 'Fecha salida'],
        ['hora_salida', 'Hora salida']
      ];

      const tableRows = boletos.map(boleto => (
        `<tr>${columns.map(([key]) => `<td>${escapeHtml(boleto[key])}</td>`).join('')}</tr>`
      )).join('');

      const html = `
        <html>
          <head>
            <meta charset="UTF-8" />
            <style>
              table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 12px; }
              th { background: #1e293b; color: #ffffff; font-weight: 700; }
              th, td { border: 1px solid #cbd5e1; padding: 6px 8px; mso-number-format:"\\@"; }
            </style>
          </head>
          <body>
            <table>
              <thead>
                <tr>${columns.map(([, label]) => `<th>${escapeHtml(label)}</th>`).join('')}</tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </body>
        </html>
      `;

      const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'boletos_filtrados_todos_los_datos.xls';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('Error exportando boletos:', err);
      window.alert('No se pudo generar el Excel de boletos.');
    } finally {
      setExportingContactos(false);
    }
  };

  return (
    <div style={{
      background: isDarkMode
        ? 'radial-gradient(circle at top left, #0f172a, #020617)'
        : 'var(--bg-secondary)',
      minHeight: '100vh',
      padding: '2rem',
      fontFamily: "'Inter', sans-serif",
      color: 'var(--text-primary)',
      transition: 'background 0.3s ease, color 0.3s ease'
    }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <PageTitle icon={Ticket} title="Dashboard de Viajes" subtitle="Visualización avanzada de rendimiento y analítica operativa" color="#3b82f6" />
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
            <button
              onClick={handleExportContactos}
              disabled={exportingContactos}
              style={{
                background: isDarkMode ? 'rgba(16,185,129,0.12)' : 'rgba(16,185,129,0.08)',
                border: isDarkMode ? '1px solid rgba(16,185,129,0.35)' : '1px solid rgba(16,185,129,0.25)',
                color: '#10b981', padding: '0.75rem 1.25rem', borderRadius: '0.875rem',
                cursor: exportingContactos ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: '0.6rem',
                fontSize: '0.9rem', fontWeight: 700, opacity: exportingContactos ? 0.5 : 1,
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
              }}
            >
              {exportingContactos ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Download size={18} />}
              Exportar Pasajes
            </button>
          </div>

        </div>
      </div>

      {/* TABS NAVIGATION */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        flexWrap: 'wrap',
        marginBottom: '2rem',
        background: isDarkMode ? 'rgba(30, 41, 59, 0.8)' : 'rgba(255, 255, 255, 0.8)',
        padding: '0.4rem',
        borderRadius: '1rem',
        width: 'fit-content',
        border: '1px solid rgba(255,255,255,0.05)'
      }}>
        <button
          onClick={() => setActiveTab('rutas')}
          style={{
            padding: '0.75rem 2rem',
            borderRadius: '0.75rem',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            background: activeTab === 'rutas' ? '#3b82f6' : 'transparent',
            color: activeTab === 'rutas' ? '#fff' : 'var(--text-secondary)',
            boxShadow: activeTab === 'rutas' ? '0 10px 20px rgba(59,130,246,0.3)' : 'none',
          }}
        >
          <Activity size={18} /> Operaciones y Rutas
        </button>
        <button
          onClick={() => setActiveTab('conductores')}
          style={{
            padding: '0.75rem 2rem',
            borderRadius: '0.75rem',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            background: activeTab === 'conductores' ? '#3b82f6' : 'transparent',
            color: activeTab === 'conductores' ? '#fff' : 'var(--text-secondary)',
            boxShadow: activeTab === 'conductores' ? '0 10px 20px rgba(59,130,246,0.3)' : 'none',
          }}
        >
          <Users size={18} /> Rendimiento Conductores
        </button>
      </div>

      {/* FILTERS PANEL */}
      <div style={{ ...CARD(isDarkMode), padding: '1rem 1.5rem', marginBottom: '1.5rem', border: isDarkMode ? '1px solid rgba(59,130,246,0.2)' : '1px solid rgba(59,130,246,0.1)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2rem' }}>
          
          {/* COLUMN 1: DYNAMIC PARAMETERS */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <Activity size={16} style={{ color: '#3b82f6' }} />
              <h2 style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 800, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Parámetros</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.75rem' }}>
              <div 
                style={{ display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input[type="date"]');
                  if (input) {
                    try { input.showPicker(); } catch (err) {}
                  }
                }}
              >
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block', cursor: 'pointer' }}>Inicio</label>
                <input type="date" name="fecha_inicio" value={filters.fecha_inicio} onChange={handleFilterChange} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }} />
              </div>
              <div 
                style={{ display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input[type="date"]');
                  if (input) {
                    try { input.showPicker(); } catch (err) {}
                  }
                }}
              >
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block', cursor: 'pointer' }}>Fin</label>
                <input type="date" name="fecha_fin" value={filters.fecha_fin} onChange={handleFilterChange} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem', cursor: 'pointer' }} />
              </div>
              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Día</label>
                <select name="dia_semana" value={filters.dia_semana} onChange={handleFilterChange} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                  <option value="">Todos</option>
                  {(catalogs.dias_semana || []).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Clasif.</label>
                <select name="clasificacion" value={filters.clasificacion} onChange={handleFilterChange} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                  <option value="">Todas</option>
                  {(catalogs.clasificaciones || []).map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Umbral (%)</label>
                <input type="number" name="threshold" value={filters.threshold} onChange={handleFilterChange} min="1" max="100" style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem' }} />
              </div>
            </div>
          </div>

          {/* COLUMN 2: SELECTABLE FILTERS */}
          <div style={{ borderLeft: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.05)', paddingLeft: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <Filter size={16} style={{ color: '#10b981' }} />
              <h2 style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 800, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Refinamiento</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem' }}>
              {/* TRAYECTO */}
              <div style={{ position: 'relative' }}>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Trayecto</label>
                <button onClick={() => setIsTrayectoOpen(!isTrayectoOpen)} onBlur={() => setTimeout(() => setIsTrayectoOpen(false), 200)} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="truncate">{manualFilters.trayecto.length === 0 ? 'Todos' : `${manualFilters.trayecto.length} sel.`}</span>
                  <Filter size={12} />
                </button>
                <AnimatePresence>{isTrayectoOpen && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000, background: isDarkMode ? '#1e293b' : '#ffffff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '0.75rem', marginTop: '0.4rem', padding: '0.6rem', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                      <button onClick={() => handleSelectAllManual('trayecto', true)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Todos</button>
                      <button onClick={() => handleSelectAllManual('trayecto', false)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Limpiar</button>
                    </div>
                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {(catalogs.trayectos || []).map(t => (
                        <label key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0', cursor: 'pointer', fontSize: '0.75rem' }}><input type="checkbox" checked={manualFilters.trayecto.includes(t)} onChange={() => toggleManualFilter('trayecto', t)} /> {t}</label>
                      ))}
                    </div>
                  </motion.div>
                )}</AnimatePresence>
              </div>

              {/* RUTA */}
              <div style={{ position: 'relative' }}>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Ruta</label>
                <button onClick={() => setIsRutaOpen(!isRutaOpen)} onBlur={() => setTimeout(() => setIsRutaOpen(false), 200)} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="truncate">{manualFilters.ruta.length === 0 ? 'Todas' : `${manualFilters.ruta.length} sel.`}</span>
                  <Filter size={12} />
                </button>
                <AnimatePresence>{isRutaOpen && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000, background: isDarkMode ? '#1e293b' : '#ffffff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '0.75rem', marginTop: '0.4rem', padding: '0.6rem', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                      <button onClick={() => handleSelectAllManual('ruta', true)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Todos</button>
                      <button onClick={() => handleSelectAllManual('ruta', false)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Limpiar</button>
                    </div>
                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {(catalogs.rutas || []).map(r => (
                        <label key={r} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0', cursor: 'pointer', fontSize: '0.75rem' }}><input type="checkbox" checked={manualFilters.ruta.includes(r)} onChange={() => toggleManualFilter('ruta', r)} /> {r}</label>
                      ))}
                    </div>
                  </motion.div>
                )}</AnimatePresence>
              </div>

              {/* CONDUCTORES */}
              <div style={{ position: 'relative' }}>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Conductor</label>
                <button onClick={() => setIsConductorOpen(!isConductorOpen)} onBlur={() => setTimeout(() => setIsConductorOpen(false), 200)} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="truncate">{manualFilters.conductor.length === 0 ? 'Todos' : `${manualFilters.conductor.length} sel.`}</span>
                  <Filter size={12} />
                </button>
                <AnimatePresence>{isConductorOpen && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000, background: isDarkMode ? '#1e293b' : '#ffffff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '0.75rem', marginTop: '0.4rem', padding: '0.6rem', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                      <button onClick={() => handleSelectAllManual('conductor', true)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Todos</button>
                      <button onClick={() => handleSelectAllManual('conductor', false)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Limpiar</button>
                    </div>
                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {(catalogs.conductores || []).map(c => (
                        <label key={c} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0', cursor: 'pointer', fontSize: '0.75rem' }}><input type="checkbox" checked={manualFilters.conductor.includes(c)} onChange={() => toggleManualFilter('conductor', c)} /> {c}</label>
                      ))}
                    </div>
                  </motion.div>
                )}</AnimatePresence>
              </div>

              {/* BUSES */}
              <div style={{ position: 'relative' }}>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Buses</label>
                <button onClick={() => setIsBusOpen(!isBusOpen)} onBlur={() => setTimeout(() => setIsBusOpen(false), 200)} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="truncate">{manualFilters.n_bus.length === 0 ? 'Todos' : `${manualFilters.n_bus.length} sel.`}</span>
                  <Filter size={12} />
                </button>
                <AnimatePresence>{isBusOpen && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000, background: isDarkMode ? '#1e293b' : '#ffffff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '0.75rem', marginTop: '0.4rem', padding: '0.6rem', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                      <button onClick={() => handleSelectAllManual('n_bus', true)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Todos</button>
                      <button onClick={() => handleSelectAllManual('n_bus', false)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Limpiar</button>
                    </div>
                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {(catalogs.buses || []).map(b => (
                        <label key={b} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0', cursor: 'pointer', fontSize: '0.75rem' }}><input type="checkbox" checked={manualFilters.n_bus.includes(b)} onChange={() => toggleManualFilter('n_bus', b)} /> Bus {b}</label>
                      ))}
                    </div>
                  </motion.div>
                )}</AnimatePresence>
              </div>

              {/* HORAS */}
              <div style={{ position: 'relative' }}>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.3rem', display: 'block' }}>Horas</label>
                <button onClick={() => setIsHoraOpen(!isHoraOpen)} onBlur={() => setTimeout(() => setIsHoraOpen(false), 200)} style={{ ...INPUT_STYLE(isDarkMode), padding: '0.4rem 0.75rem', fontSize: '0.8rem', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="truncate">{manualFilters.hora_salida.length === 0 ? 'Todas' : `${manualFilters.hora_salida.length} sel.`}</span>
                  <Filter size={12} />
                </button>
                <AnimatePresence>{isHoraOpen && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000, background: isDarkMode ? '#1e293b' : '#ffffff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}`, borderRadius: '0.75rem', marginTop: '0.4rem', padding: '0.6rem', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                      <button onClick={() => handleSelectAllManual('hora_salida', true)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Todos</button>
                      <button onClick={() => handleSelectAllManual('hora_salida', false)} style={{ flex: 1, padding: '0.25rem', fontSize: '0.65rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-secondary)', border: 'none', borderRadius: '0.3rem', cursor: 'pointer' }}>Limpiar</button>
                    </div>
                    <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                      {(catalogs.horas_salida || []).map(h => (
                        <label key={h} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.3rem 0', cursor: 'pointer', fontSize: '0.75rem' }}><input type="checkbox" checked={manualFilters.hora_salida.includes(h)} onChange={() => toggleManualFilter('hora_salida', h)} /> {h} hrs</label>
                      ))}
                    </div>
                  </motion.div>
                )}</AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI STATS */}
      {/* KPIS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem', marginTop: '1rem' }}>
        <StatCard icon={Ticket} label="Boletos Totales" value={stats?.total_boletos?.toLocaleString() || '0'} unit="Bol" color="#3b82f6" loading={loadingStats} isDarkMode={isDarkMode} />
        <StatCard icon={DollarSign} label="Venta Boletería" value={stats?.total_venta_boleteria?.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' }) || '$0'} unit="" color="#3b82f6" loading={loadingStats} isDarkMode={isDarkMode} />
        <StatCard icon={Users} label="Venta Ruta" value={stats?.total_venta_ruta?.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' }) || '$0'} unit="" color="#10b981" loading={loadingStats} isDarkMode={isDarkMode} />
        <StatCard icon={Activity} label="Ocupación Prom." value={stats?.ocupacion_promedio_dia || '0'} unit="%" color="#f59e0b" loading={loadingStats} isDarkMode={isDarkMode} />
        <StatCard icon={MapPin} label="Total Viajes" value={stats?.cantidad_viajes || '0'} unit="Vjs" color="#8b5cf6" loading={loadingStats} isDarkMode={isDarkMode} />
      </div>

      {/* TAB CONTENT: RUTAS */}
      {activeTab === 'rutas' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
            {/* PIE CHART: DISTRIBUCIÓN DINÁMICA */}
            <div style={CARD(isDarkMode)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <PieChartIcon size={18} style={{ color: '#3b82f6' }} />
                </div>
                <div>
                  <h3 style={{ color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 700, margin: 0 }}>
                    {classificationAnalytics.length === 1
                      ? `Canales: ${classificationAnalytics[0].clasificacion}`
                      : (filters.trayecto.length > 0 ? `Canales: ${filters.trayecto.length === 1 ? filters.trayecto[0] : 'Selección Múltiple'}` : 'Distribución por Clasificación')}
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: 0 }}>
                    {classificationAnalytics.length === 1 || filters.trayecto.length > 0
                      ? 'Proporción de ventas Oficina vs Ruta'
                      : 'Participación de ventas totales por tipo de servicio'}
                  </p>
                </div>
              </div>
              <div style={{ height: 300, position: 'relative', minWidth: 0 }}>
                {loadingCharts ? <Skeleton h="100%" /> : (
                  <MemoizedPieChart
                    data={classificationAnalytics}
                    isDarkMode={isDarkMode}
                    COLORS={COLORS}
                    stats={stats}
                    filters={filters}
                    classificationAnalytics={classificationAnalytics}
                  />
                )}
              </div>
            </div>

            {/* COMPARATIVA VENTAS CANALES (Solo si no hay clasificación seleccionada) */}
            {!filters.clasificacion && (
              <div style={CARD(isDarkMode)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DollarSign size={18} style={{ color: '#10b981' }} />
                  </div>
                  <div>
                    <h3 style={{ color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 700, margin: 0 }}>Ventas por Canal</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: 0 }}>Oficina vs Ruta por Clasificación</p>
                  </div>
                </div>
                <div style={{ height: 300, position: 'relative', minWidth: 0 }}>
                  {loadingCharts ? <Skeleton h="100%" /> : (
                    <MemoizedBarChartCanales data={classificationAnalytics} isDarkMode={isDarkMode} />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* PERFORMANCE BY TRAYECTO (Full Width) */}
          {routeAnalytics.length > 1 && (
            <div style={{ ...CARD(isDarkMode), marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Activity size={18} style={{ color: '#8b5cf6' }} />
                </div>
                <div>
                  <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                    Boletos Vendidos por Ruta
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>
                    Desglose de boletos según canal de venta
                  </p>
                </div>
              </div>

              {/* METRIC SELECTOR */}
              <div style={{ display: 'flex', background: 'rgba(30, 41, 59, 0.5)', padding: '0.25rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '1.5rem', alignSelf: 'flex-start' }}>
                <button
                  onClick={() => setTicketMetric('boletos_totales')}
                  style={{
                    padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                    background: ticketMetric === 'boletos_totales' ? '#3b82f6' : 'transparent',
                    color: ticketMetric === 'boletos_totales' ? '#fff' : 'var(--text-secondary)'
                  }}
                >
                  Total
                </button>
                <button
                  onClick={() => setTicketMetric('boletos_oficina')}
                  style={{
                    padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                    background: ticketMetric === 'boletos_oficina' ? '#3b82f6' : 'transparent',
                    color: ticketMetric === 'boletos_oficina' ? '#fff' : 'var(--text-secondary)'
                  }}
                >
                  Oficina
                </button>
                <button
                  onClick={() => setTicketMetric('boletos_ruta')}
                  style={{
                    padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                    background: ticketMetric === 'boletos_ruta' ? '#3b82f6' : 'transparent',
                    color: ticketMetric === 'boletos_ruta' ? '#fff' : 'var(--text-secondary)'
                  }}
                >
                  Ruta
                </button>
              </div>
              <div 
                className="scroll-container"
                style={{
                  maxHeight: '400px',
                  overflowY: 'auto',
                  minWidth: 0,
                  position: 'relative',
                  paddingRight: '0.5rem',
                  scrollbarWidth: 'thin',
                  scrollbarColor: isDarkMode ? 'rgba(255, 255, 255, 0.2) rgba(0, 0, 0, 0.1)' : 'rgba(0, 0, 0, 0.15) rgba(0, 0, 0, 0.05)'
                }}
              >
                <div style={{
                  height: Math.max(320, routeAnalytics.length * 35),
                  minWidth: 0
                }}>
                  {loadingCharts ? <Skeleton h="100%" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[...routeAnalytics].sort((a, b) => b[ticketMetric] - a[ticketMetric])}
                        layout="vertical"
                        margin={{ left: 20, right: 40 }}
                      >
                        <defs>
                          <linearGradient id="colorBoletoTotales" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.25} />
                            <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.9} />
                          </linearGradient>
                          <linearGradient id="colorBoletoOficina" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.9} />
                          </linearGradient>
                          <linearGradient id="colorBoletoRuta" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0.9} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke={isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'} />
                        <XAxis type="number" axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{ fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 10 }} />
                        <YAxis
                          dataKey="trayecto"
                          type="category"
                          axisLine={{ stroke: '#475569', strokeWidth: 1 }}
                          tickLine={false}
                          tick={{ fill: isDarkMode ? '#e2e8f0' : '#475569', fontSize: 10, fontWeight: 600 }}
                          width={180}
                        />
                        <Tooltip
                          contentStyle={{ 
                            background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
                            backdropFilter: 'blur(12px)',
                            WebkitBackdropFilter: 'blur(12px)',
                            border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)', 
                            borderRadius: 12, 
                            boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                            fontSize: '0.85rem',
                            color: isDarkMode ? '#f8fafc' : '#0f172a'
                          }}
                          labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#94a3b8' : '#475569' }}
                          itemStyle={{ color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                          formatter={(value) => [`${value.toLocaleString()} boletos`, ticketMetric === 'boletos_totales' ? 'Total' : (ticketMetric === 'boletos_oficina' ? 'Oficina' : 'Ruta')]}
                        />
                        <Bar name="Boletos" dataKey={ticketMetric} radius={[0, 6, 6, 0]}>
                          {routeAnalytics.map((entry, index) => {
                            const fillUrl = ticketMetric === 'boletos_totales' ? 'url(#colorBoletoTotales)' : (ticketMetric === 'boletos_oficina' ? 'url(#colorBoletoOficina)' : 'url(#colorBoletoRuta)');
                            const strokeColor = ticketMetric === 'boletos_totales' ? '#8b5cf6' : (ticketMetric === 'boletos_oficina' ? '#3b82f6' : '#10b981');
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
                  )}
                </div>
              </div>
            </div>
          )}

          {/* DAILY AVERAGE PERFORMANCE CHART */}
          <div style={{ ...CARD(isDarkMode), marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BarChart3 size={18} style={{ color: '#10b981' }} />
              </div>
              <div>
                <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Rendimiento Promedio por Día de Semana</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>Comparativa de ventas promedio por salida (Oficina vs Ruta)</p>
              </div>
            </div>
            <div style={{ height: 300, minWidth: 0, position: 'relative' }}>
              {loadingCharts ? <Skeleton h="100%" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyPerformance} margin={{ bottom: 20 }}>
                    <defs>
                      <linearGradient id="colorAvgBoleteria" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.25} />
                      </linearGradient>
                      <linearGradient id="colorAvgRuta" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.25} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'} />
                    <XAxis dataKey="dia_semana" axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{ fill: isDarkMode ? '#e2e8f0' : '#475569', fontSize: 12, fontWeight: 700 }} />
                    <YAxis axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{ fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{ 
                        background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                        border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)', 
                        borderRadius: 12,
                        boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                        fontSize: '0.85rem',
                        color: isDarkMode ? '#f8fafc' : '#0f172a'
                      }}
                      labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#94a3b8' : '#475569' }}
                      itemStyle={{ color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                      formatter={(value) => value.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' })}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)', paddingTop: 10 }} />
                    <Bar name="Venta Oficina (Avg)" dataKey="venta_boleteria_avg" fill="url(#colorAvgBoleteria)" stroke="#3b82f6" strokeWidth={1} radius={[8, 8, 0, 0]} barSize={24} />
                    <Bar name="Venta Ruta (Avg)" dataKey="venta_ruta_avg" fill="url(#colorAvgRuta)" stroke="#10b981" strokeWidth={1} radius={[8, 8, 0, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* COMPARATIVA MENSUAL */}
          <div style={{ ...CARD(isDarkMode), marginBottom: '1.5rem', border: isDarkMode ? '1px solid rgba(59,130,246,0.15)' : '1px solid rgba(59,130,246,0.08)' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Activity size={18} style={{ color: '#3b82f6' }} />
                </div>
                <div>
                  <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Comparativa Mensual de Rendimiento</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>Compara estadísticas operativas detalladas entre dos meses seleccionados</p>
                </div>
              </div>

              {/* Selectores */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', minWidth: '150px' }}>
                  <select
                    value={compareMonth1}
                    onChange={(e) => setCompareMonth1(e.target.value)}
                    style={INPUT}
                  >
                    {availableMonths.map(m => (
                      <option key={`m1-${m.value}`} value={m.value} disabled={m.value === compareMonth2}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <span style={{ fontWeight: 800, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>vs</span>
                <div style={{ position: 'relative', minWidth: '150px' }}>
                  <select
                    value={compareMonth2}
                    onChange={(e) => setCompareMonth2(e.target.value)}
                    style={INPUT}
                  >
                    {availableMonths.map(m => (
                      <option key={`m2-${m.value}`} value={m.value} disabled={m.value === compareMonth1}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Aviso de Filtros Activos */}
            {Object.keys(filters).some(key => {
              const val = filters[key];
              const isFiltered = val !== '' && val !== null && (!Array.isArray(val) || val.length > 0);
              return isFiltered && ['dia_semana', 'clasificacion', 'trayecto', 'n_bus', 'conductor', 'hora_salida', 'ruta'].includes(key);
            }) && (
              <div style={{
                background: isDarkMode ? 'rgba(59, 130, 246, 0.08)' : 'rgba(59, 130, 246, 0.05)',
                border: '1px dashed rgba(59, 130, 246, 0.3)',
                borderRadius: '0.75rem',
                padding: '0.6rem 1rem',
                marginBottom: '1.25rem',
                fontSize: '0.8rem',
                color: '#3b82f6',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Filter size={14} />
                <span>La comparativa está aplicando los filtros de refinamiento seleccionados en el panel superior.</span>
              </div>
            )}

            {/* Resultados de Comparación */}
            {loadingCompare ? (
              <div style={{ height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Consultando datos comparativos...</span>
              </div>
            ) : compareError ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#f43f5e', fontWeight: 600 }}>
                ⚠️ {compareError}
              </div>
            ) : compareStats1 && compareStats2 ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                  {(() => {
                    const getLabelForValue = (val) => {
                      const found = availableMonths.find(m => m.value === val);
                      return found ? found.label : val;
                    };

                    const renderMetricCompare = (title, IconComponent, val1, val2, type = 'number') => {
                      const delta = val2 - val1;
                      const percent = val1 > 0 ? (delta / val1) * 100 : (delta > 0 ? 100 : 0);

                      const formatVal = (v) => {
                        if (type === 'currency') {
                          return v.toLocaleString('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
                        }
                        if (type === 'percent') {
                          return `${v.toFixed(1)}%`;
                        }
                        return v.toLocaleString();
                      };

                      const isPositive = delta > 0;
                      const isNegative = delta < 0;

                      // Cálculo de proporciones para la barra visual
                      const totalVal = Math.abs(val1) + Math.abs(val2);
                      const pct1 = totalVal > 0 ? (Math.abs(val1) / totalVal) * 100 : 50;
                      const pct2 = totalVal > 0 ? (Math.abs(val2) / totalVal) * 100 : 50;

                      return (
                        <div style={{
                          background: isDarkMode ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
                          border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.04)' : '#e2e8f0'}`,
                          borderRadius: '1rem',
                          padding: '1.25rem',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          transition: 'all 0.2s ease',
                        }}>
                          <div>
                            {/* Cabecera Métrica */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                              <IconComponent size={16} style={{ color: '#3b82f6', opacity: 0.8 }} />
                              <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>{title}</span>
                            </div>

                            {/* Valores en paralelo */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                              <div>
                                <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{getLabelForValue(compareMonth1)}</span>
                                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>{formatVal(val1)}</span>
                              </div>
                              <div style={{ borderLeft: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : '#cbd5e1'}`, paddingLeft: '0.75rem' }}>
                                <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{getLabelForValue(compareMonth2)}</span>
                                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>{formatVal(val2)}</span>
                              </div>
                            </div>
                          </div>

                          <div>
                            {/* Barra de proporción */}
                            <div style={{ height: 6, width: '100%', borderRadius: 3, background: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0', display: 'flex', overflow: 'hidden', marginBottom: '0.75rem' }}>
                              <div style={{ width: `${pct1}%`, background: '#3b82f6', transition: 'width 0.3s ease' }} title={`${getLabelForValue(compareMonth1)}: ${pct1.toFixed(0)}%`} />
                              <div style={{ width: `${pct2}%`, background: '#10b981', transition: 'width 0.3s ease' }} title={`${getLabelForValue(compareMonth2)}: ${pct2.toFixed(0)}%`} />
                            </div>

                            {/* Delta Badge */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Variación</span>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.2rem',
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                color: isPositive ? '#10b981' : isNegative ? '#f43f5e' : 'var(--text-secondary)',
                                background: isPositive ? 'rgba(16,185,129,0.1)' : isNegative ? 'rgba(244,63,94,0.1)' : 'rgba(100,116,139,0.1)',
                                padding: '0.25rem 0.5rem',
                                borderRadius: '0.5rem'
                              }}>
                                {isPositive ? <TrendingUp size={12} /> : isNegative ? <TrendingDown size={12} /> : null}
                                {isPositive ? '+' : ''}{formatVal(delta)} ({isPositive ? '+' : ''}{percent.toFixed(1)}%)
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    };

                    return (
                      <>
                        {renderMetricCompare('Boletos Totales', Ticket, compareStats1.total_boletos || 0, compareStats2.total_boletos || 0, 'number')}
                        {renderMetricCompare('Ventas Oficina', DollarSign, compareStats1.total_venta_boleteria || 0, compareStats2.total_venta_boleteria || 0, 'currency')}
                        {renderMetricCompare('Ventas Ruta', Users, compareStats1.total_venta_ruta || 0, compareStats2.total_venta_ruta || 0, 'currency')}
                        {renderMetricCompare('Ventas Totales', DollarSign, compareStats1.total_venta_general || 0, compareStats2.total_venta_general || 0, 'currency')}
                        {renderMetricCompare('Ocupación Promedio', Activity, compareStats1.ocupacion_promedio_dia || 0, compareStats2.ocupacion_promedio_dia || 0, 'percent')}
                        {renderMetricCompare('Cantidad de Viajes', MapPin, compareStats1.cantidad_viajes || 0, compareStats2.cantidad_viajes || 0, 'number')}
                      </>
                    );
                  })()}
                </div>

                {/* Comparativa por Día de la Semana */}
                {dailyComparisonData.length > 0 && (
                  <div style={{ marginTop: '2.5rem', borderTop: isDarkMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0', paddingTop: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                      <div>
                        <h4 style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>Rendimiento Promedio por Día de la Semana</h4>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: 0 }}>Comparación de rendimiento diario promedio (Ventas u Ocupación) entre ambos meses</p>
                      </div>

                      {/* Selector de Métrica */}
                      <div style={{ display: 'flex', background: 'rgba(30, 41, 59, 0.5)', padding: '0.25rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <button
                          onClick={() => setCompareDailyMetric('ventas')}
                          style={{
                            padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                            fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                            background: compareDailyMetric === 'ventas' ? '#3b82f6' : 'transparent',
                            color: compareDailyMetric === 'ventas' ? '#fff' : 'var(--text-secondary)'
                          }}
                        >
                          Ventas
                        </button>
                        <button
                          onClick={() => setCompareDailyMetric('ocupacion')}
                          style={{
                            padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                            fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                            background: compareDailyMetric === 'ocupacion' ? '#3b82f6' : 'transparent',
                            color: compareDailyMetric === 'ocupacion' ? '#fff' : 'var(--text-secondary)'
                          }}
                        >
                          Ocupación
                        </button>
                      </div>
                    </div>

                    <div style={{ height: 260, minWidth: 0, position: 'relative' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailyComparisonData} margin={{ bottom: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'} />
                          <XAxis dataKey="day" axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{ fill: isDarkMode ? '#e2e8f0' : '#475569', fontSize: 11, fontWeight: 700 }} />
                          <YAxis
                            axisLine={{ stroke: '#475569', strokeWidth: 1 }}
                            tickLine={false}
                            tick={{ fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 10 }}
                            tickFormatter={(v) => compareDailyMetric === 'ventas' ? v.toLocaleString('es-CL', { notation: 'compact', compactDisplay: 'short' }) : `${v}%`}
                          />
                          <Tooltip
                            contentStyle={{ 
                              background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
                              backdropFilter: 'blur(12px)',
                              border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)', 
                              borderRadius: 12,
                              boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                              fontSize: '0.85rem',
                              color: isDarkMode ? '#f8fafc' : '#0f172a'
                            }}
                            labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#94a3b8' : '#475569' }}
                            itemStyle={{ color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                            formatter={(value) => compareDailyMetric === 'ventas' ? value.toLocaleString('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }) : `${value.toFixed(1)}%`}
                          />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)', paddingTop: 10 }} />
                          <Bar
                            name={(() => {
                              const found = availableMonths.find(m => m.value === compareMonth1);
                              return found ? found.label : compareMonth1;
                            })()}
                            dataKey={compareDailyMetric === 'ventas' ? (() => {
                              const found = availableMonths.find(m => m.value === compareMonth1);
                              return found ? found.label : compareMonth1;
                            })() : `${(() => {
                              const found = availableMonths.find(m => m.value === compareMonth1);
                              return found ? found.label : compareMonth1;
                            })()}_ocupacion`}
                            fill="#3b82f6"
                            radius={[6, 6, 0, 0]}
                            barSize={18}
                          />
                          <Bar
                            name={(() => {
                              const found = availableMonths.find(m => m.value === compareMonth2);
                              return found ? found.label : compareMonth2;
                            })()}
                            dataKey={compareDailyMetric === 'ventas' ? (() => {
                              const found = availableMonths.find(m => m.value === compareMonth2);
                              return found ? found.label : compareMonth2;
                            })() : `${(() => {
                              const found = availableMonths.find(m => m.value === compareMonth2);
                              return found ? found.label : compareMonth2;
                            })()}_ocupacion`}
                            fill="#10b981"
                            radius={[6, 6, 0, 0]}
                            barSize={18}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                No hay datos comparativos disponibles
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* TAB CONTENT: CONDUCTORES */}
      {activeTab === 'conductores' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* CONDUCTOR PERFORMANCE CHART (REPLACED TABLE) */}
          <div style={{ ...CARD(isDarkMode), minHeight: 450, position: 'relative', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(59,130,246,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={18} style={{ color: '#3b82f6' }} />
                </div>
                <div>
                  <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                    Desempeño de Boletos por Conductor
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>
                    Sumatoria para {filters.clasificacion || 'Todas las Clasificaciones'}
                  </p>
                </div>
              </div>

              {/* SELECTOR DE MÉTRICA CONDUCTORES */}
              <div style={{ display: 'flex', background: 'rgba(30, 41, 59, 0.5)', padding: '0.25rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                <button
                  onClick={() => setConductorMetric('total')}
                  style={{
                    padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                    background: conductorMetric === 'total' ? '#3b82f6' : 'transparent',
                    color: conductorMetric === 'total' ? '#fff' : 'var(--text-secondary)'
                  }}
                >
                  Total
                </button>
                <button
                  onClick={() => setConductorMetric('office')}
                  style={{
                    padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                    background: conductorMetric === 'office' ? '#3b82f6' : 'transparent',
                    color: conductorMetric === 'office' ? '#fff' : 'var(--text-secondary)'
                  }}
                >
                  Oficina
                </button>
                <button
                  onClick={() => setConductorMetric('route')}
                  style={{
                    padding: '0.4rem 1rem', borderRadius: '0.6rem', border: 'none', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700, transition: 'all 0.2s',
                    background: conductorMetric === 'route' ? '#3b82f6' : 'transparent',
                    color: conductorMetric === 'route' ? '#fff' : 'var(--text-secondary)'
                  }}
                >
                  Ruta
                </button>
              </div>
            </div>

            <div style={{
              height: Math.max(450, conductorData.length * 40),
              minWidth: 0,
              position: 'relative'
            }}>
              {loadingCharts ? <Skeleton h="100%" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[...conductorData].sort((a, b) => {
                      if (conductorMetric === 'total') return (b.office + b.route) - (a.office + a.route);
                      return b[conductorMetric] - a[conductorMetric];
                    })}
                    layout="vertical"
                    margin={{ top: 20, right: 40, left: 20, bottom: 20 }}
                  >
                    <defs>
                      <linearGradient id="colorConductorBoleteria" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.9} />
                      </linearGradient>
                      <linearGradient id="colorConductorRuta" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.9} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke={isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"} />
                    <XAxis type="number" axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{ fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 10 }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      axisLine={{ stroke: '#475569', strokeWidth: 1 }}
                      tickLine={false}
                      tick={{ fill: isDarkMode ? '#e2e8f0' : '#475569', fontSize: 10, fontWeight: 700 }}
                      width={180}
                      tickFormatter={(name) => name ? name.replace(' null', '') : ''}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          const cleanLabel = label ? label.replace(' null', '') : '';
                          return (
                            <div style={{ 
                              background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
                              backdropFilter: 'blur(12px)',
                              WebkitBackdropFilter: 'blur(12px)',
                              border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)',
                              borderRadius: 12, 
                              padding: '0.75rem',
                              boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                              fontSize: '0.85rem'
                            }}>
                              <p style={{ color: isDarkMode ? '#f8fafc' : '#0f172a', fontWeight: 800, margin: '0 0 0.5rem', borderBottom: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)', paddingBottom: '0.25rem' }}>{cleanLabel}</p>
                              <div style={{ display: 'flex', gap: '1rem' }}>
                                <div>
                                  <span style={{ display: 'inline-block', width: 8, height: 8, background: '#3b82f6', borderRadius: '50%', marginRight: 4 }} />
                                  <span style={{ color: isDarkMode ? '#cbd5e1' : '#1e293b', fontSize: '0.75rem' }}>Oficina: </span>
                                  <span style={{ color: isDarkMode ? '#f8fafc' : '#0f172a', fontWeight: 700 }}>{data.office}</span>
                                </div>
                                <div>
                                  <span style={{ display: 'inline-block', width: 8, height: 8, background: '#10b981', borderRadius: '50%', marginRight: 4 }} />
                                  <span style={{ color: isDarkMode ? '#cbd5e1' : '#1e293b', fontSize: '0.75rem' }}>Ruta: </span>
                                  <span style={{ color: isDarkMode ? '#f8fafc' : '#0f172a', fontWeight: 700 }}>{data.route}</span>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: 20 }} />
                    {(conductorMetric === 'total' || conductorMetric === 'office') && (
                      <Bar name="Boletos Oficina" dataKey="office" fill="url(#colorConductorBoleteria)" stroke="#3b82f6" strokeWidth={1} radius={conductorMetric === 'total' ? [0, 0, 0, 0] : [0, 6, 6, 0]} barSize={20} stackId="a" />
                    )}
                    {(conductorMetric === 'total' || conductorMetric === 'route') && (
                      <Bar name="Boletos Ruta" dataKey="route" fill="url(#colorConductorRuta)" stroke="#10b981" strokeWidth={1} radius={[0, 6, 6, 0]} barSize={20} stackId="a" />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* DETALLE CRONOLÓGICO POR VIAJE */}
          <div style={{ ...CARD(isDarkMode), minHeight: 450, position: 'relative', border: '1px solid rgba(255,255,255,0.1)', marginTop: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: 34, height: 34, borderRadius: '0.6rem', background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Activity size={18} style={{ color: '#10b981' }} />
                </div>
                <div>
                  <h3 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Análisis de Viajes Individuales</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>Evolución cronológica del desempeño</p>
                </div>
              </div>

              <div style={{ position: 'relative' }}>
                <select
                  value={selectedConductor}
                  onChange={(e) => setSelectedConductor(e.target.value)}
                  style={{
                    ...INPUT_STYLE(isDarkMode),
                    minWidth: '220px',
                    cursor: 'pointer',
                    appearance: 'none',
                    paddingRight: '2.5rem'
                  }}
                >
                  <option value="">Seleccionar Conductor...</option>
                  {[...conductorData].sort((a, b) => a.name.localeCompare(b.name)).map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
                <div style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: isDarkMode ? 'rgba(255,255,255,0.5)' : '#64748b' }}>
                  <Users size={14} />
                </div>
              </div>
            </div>

            {selectedConductor && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                {(() => {
                  const selectedTrips = tripData.filter(t => t.conductor === selectedConductor);
                  const totalOfi = selectedTrips.reduce((acc, t) => acc + t.office, 0);
                  const totalRuta = selectedTrips.reduce((acc, t) => acc + t.route, 0);
                  const avg = selectedTrips.length ? ((totalOfi + totalRuta) / selectedTrips.length).toFixed(1) : 0;

                  const stats = [
                    { label: 'Boletos Oficina', val: totalOfi, col: '#3b82f6', icon: Ticket },
                    { label: 'Boletos Ruta', val: totalRuta, col: '#10b981', icon: MapPin },
                    { label: 'Total Viajes', val: selectedTrips.length, col: '#8b5cf6', icon: Activity },
                    { label: 'Promedio/Viaje', val: avg, col: '#f59e0b', icon: TrendingUp },
                  ];

                  return stats.map(s => (
                    <div key={s.label} style={{
                      background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                      padding: '1rem',
                      borderRadius: '1rem',
                      border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center'
                    }}>
                      <s.icon size={16} style={{ color: s.col, marginBottom: '0.5rem', opacity: 0.8 }} />
                      <p style={{ margin: 0, fontSize: '0.6rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</p>
                      <p style={{ margin: '0.2rem 0 0', fontSize: '1.25rem', fontWeight: 800, color: s.col }}>{s.val}</p>
                    </div>
                  ));
                })()}
              </div>
            )}

            {!selectedConductor ? (
              <div style={{ height: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', background: isDarkMode ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderRadius: '1rem', border: `1px dashed ${isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'}` }}>
                <Users size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
                <p style={{ margin: 0, fontWeight: 600 }}>Selecciona un conductor para ver el detalle</p>
              </div>
            ) : (
              <div style={{ height: 380, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={tripData
                      .filter(t => t.conductor === selectedConductor && t.fecha_salida)
                      .map(t => ({
                        ...t,
                        shortLabel: `${t.fecha_salida.split('-').slice(2)[0]}/${t.fecha_salida.split('-').slice(1, 2)[0]} ${t.hora_salida.slice(0, 5)}`
                      }))
                    }
                    margin={{ top: 10, right: 10, left: -20, bottom: 60 }}
                  >
                    <defs>
                      <linearGradient id="colorTripBoleteria" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.25} />
                      </linearGradient>
                      <linearGradient id="colorTripRuta" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.25} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"} />
                    <XAxis
                      dataKey="shortLabel"
                      axisLine={{ stroke: '#475569', strokeWidth: 1 }}
                      tickLine={false}
                      tick={({ x, y, payload }) => {
                        const parts = payload.value.split(' ');
                        return (
                          <g transform={`translate(${x},${y})`}>
                            <text x={0} y={12} dy={0} textAnchor="middle" fill={isDarkMode ? '#cbd5e1' : '#475569'} fontSize={9} fontWeight={800}>
                              {parts[0]}
                            </text>
                            <text x={0} y={12} dy={12} textAnchor="middle" fill={isDarkMode ? '#94a3b8' : '#64748b'} fontSize={8} fontWeight={500} opacity={0.8}>
                              {parts[1]}
                            </text>
                          </g>
                        );
                      }}
                      interval={0}
                    />
                    <YAxis axisLine={{ stroke: '#475569', strokeWidth: 1 }} tickLine={false} tick={{ fill: isDarkMode ? '#94a3b8' : '#475569', fontSize: 10 }} />
                    <Tooltip
                      cursor={{ fill: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}
                      contentStyle={{
                        background: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                        border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)',
                        borderRadius: 12,
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.15)',
                        fontSize: '0.85rem',
                        color: isDarkMode ? '#f8fafc' : '#0f172a'
                      }}
                      labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#94a3b8' : '#475569' }}
                      itemStyle={{ color: isDarkMode ? '#cbd5e1' : '#1e293b' }}
                    />
                    <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: 25, fontSize: '0.75rem', fontWeight: 700 }} />
                    <Bar name="Oficina" dataKey="office" fill="url(#colorTripBoleteria)" stroke="#3b82f6" strokeWidth={1} radius={[0, 0, 0, 0]} barSize={20} stackId="a" />
                    <Bar name="Ruta" dataKey="route" fill="url(#colorTripRuta)" stroke="#10b981" strokeWidth={1} radius={[8, 8, 0, 0]} barSize={20} stackId="a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* ERROR TOAST */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            style={{ position: 'fixed', bottom: '2rem', right: '2rem', background: '#1e0a0a', border: '1px solid #7f1d1d', borderRadius: '1.25rem', padding: '1.25rem 2rem', color: '#fca5a5', zIndex: 100, backdropFilter: 'blur(20px)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', fontWeight: 600 }}
          >
            ⚠️ {error}
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: ${isDarkMode ? 'invert(1)' : 'none'};
          cursor: pointer;
        }
        .scroll-container::-webkit-scrollbar {
          width: 8px;
        }
        .scroll-container::-webkit-scrollbar-track {
          background: ${isDarkMode ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.05)'};
          border-radius: 4px;
        }
        .scroll-container::-webkit-scrollbar-thumb {
          background: ${isDarkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'};
          border-radius: 4px;
          border: 1px solid transparent;
        }
        .scroll-container::-webkit-scrollbar-thumb:hover {
          background: ${isDarkMode ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.35)'};
        }
      `}</style>
    </div>
  );
};

export default ViajesDashboard;
