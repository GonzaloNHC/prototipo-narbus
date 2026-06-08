import React, { useState, useMemo, useEffect } from 'react';
import {
  Package, Search, Download, Calendar, MapPin, User, DollarSign, Filter, Loader2, ClipboardList, TrendingUp, TrendingDown, Clock, BarChart3, PieChart as PieChartIcon, X, ChevronLeft, ChevronRight, AreaChart as AreaChartIcon, Droplets
} from 'lucide-react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { useBanos } from '../hooks/useBanos';
import { useTheme } from '../../../context/ThemeContext';
import { formatDateInput, getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';

/* ─── Style tokens ─────────────────────────────────────────────────────── */
const CARD = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(30, 41, 59, 0.8)' : 'var(--card-bg)',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid var(--border-color)',
  borderRadius: '1.25rem',
  padding: '1.5rem',
  boxShadow: isDarkMode ? '0 4px 20px 0 rgba(0, 0, 0, 0.2)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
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
});

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#f43f5e', '#8b5cf6', '#ec4899', '#06b6d4', '#14b8a6', '#fda4af', '#6366f1'];
const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/* ─── Sub-components ────────────────────────────────────────────────────── */

const StatCard = ({ icon: Icon, label, value, unit, color, loading, isDarkMode }) => (
  <div style={{ ...CARD(isDarkMode), display: 'flex', alignItems: 'center', gap: '1.25rem', padding: '1.25rem 1.5rem' }}>
    <div style={{
      width: 48, height: 48, borderRadius: '1rem', flexShrink: 0,
      background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      border: `1px solid ${color}25`
    }}>
      <Icon size={24} style={{ color }} />
    </div>
    <div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
        {label}
      </p>
      {loading
        ? <div style={{ height: 26, width: 80, background: 'rgba(255,255,255,0.1)', borderRadius: 4, marginTop: 4, animation: 'pulse 1.5s infinite' }} />
        : <p style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 800, margin: '0.1rem 0 0', lineHeight: 1.2 }}>
          {value} <span style={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 600 }}>{unit}</span>
        </p>
      }
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label, isDarkMode }) => {
  if (active && payload && payload.length) {
    const filteredPayload = payload.filter(item => item.value > 0);
    if (filteredPayload.length === 0) return null;

    return (
      <div style={{
        background: isDarkMode ? '#1e293b' : '#fff',
        padding: '12px',
        border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0',
        borderRadius: '12px',
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
        fontSize: '0.85rem'
      }}>
        <p style={{ margin: '0 0 8px 0', fontWeight: 800, color: isDarkMode ? '#f8fafc' : '#1e293b' }}>
          Fecha: {label}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {filteredPayload.map((entry, index) => (
            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: entry.color }} />
              <span style={{ color: isDarkMode ? '#94a3b8' : '#64748b' }}>{entry.name}:</span>
              <span style={{ fontWeight: 700, color: isDarkMode ? '#f8fafc' : '#1e293b' }}>{entry.value}</span>
            </div>
          ))}
          <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.1)', fontWeight: 800, color: isDarkMode ? '#3b82f6' : '#2563eb' }}>
            Total: {filteredPayload.reduce((acc, curr) => acc + curr.value, 0)}
          </div>
        </div>
      </div>
    );
  }
  return null;
};

const BanosDashboard = () => {
  const { isDarkMode } = useTheme();
  const { loading, error, banos, filters, updateFilters } = useBanos();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedDays, setSelectedDays] = useState([]);
  const [hourRange, setHourRange] = useState({ min: 0, max: 23 });
  const [quickMonth, setQuickMonth] = useState("");
  const [quickYear, setQuickYear] = useState(new Date().getFullYear());
  
  const [sortConfigBehavior, setSortConfigBehavior] = useState({ key: 'actual', direction: 'desc' });
  const [sortConfigDetalle, setSortConfigDetalle] = useState({ key: 'fecha', direction: 'desc' });
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleResetFilters = () => {
    const { inicio, fin } = getLastWeekDateRange();
    updateFilters({
      fecha_inicio: inicio,
      fecha_fin: fin
    });

    setSelectedUser(null);
    setSelectedDays([]);
    setHourRange({ min: 0, max: 23 });
    setQuickMonth("");
    setSearchTerm('');
    setCurrentPage(1);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 300);
  }, [searchTerm]);

  const getUsuarioNombre = (e) => e.usuario_nombre || 'Desconocido';

  const [debouncedHourRange, setDebouncedHourRange] = useState(hourRange);
  const [debouncedDays, setDebouncedDays] = useState(selectedDays);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedHourRange(hourRange);
      setDebouncedDays(selectedDays);
    }, 200);
    return () => clearTimeout(timer);
  }, [hourRange, selectedDays]);

  const filteredData = useMemo(() => {
    let data = banos || [];
    
    if (selectedUser) data = data.filter(e => e.usuario_nombre === selectedUser);
    
    if (debouncedDays.length > 0) {
      data = data.filter(e => e._dayOfWeek !== null && debouncedDays.includes(e._dayOfWeek));
    }

    data = data.filter(e => {
      if (e._hourInt === null) return true;
      return e._hourInt >= debouncedHourRange.min && e._hourInt <= debouncedHourRange.max;
    });

    if (debouncedSearch) {
      const term = debouncedSearch.toLowerCase();
      data = data.filter(e => 
        (e.usuario_nombre && e.usuario_nombre.toLowerCase().includes(term)) ||
        (e.agencia && e.agencia.toLowerCase().includes(term)) ||
        (e.forma_pago && e.forma_pago.toLowerCase().includes(term))
      );
    }
    return data;
  }, [banos, debouncedSearch, selectedUser, debouncedDays, debouncedHourRange]);

  const handleMonthYearFilter = (m, y) => {
    if (m === "") return;
    const firstDay = new Date(y, parseInt(m), 1);
    const lastDay = new Date(y, parseInt(m) + 1, 0);
    updateFilters({ fecha_inicio: formatDateInput(firstDay), fecha_fin: formatDateInput(lastDay) });
  };

  const actualPeriodData = useMemo(() => {
    return filteredData.filter(e => e.fecha >= filters.fecha_inicio);
  }, [filteredData, filters.fecha_inicio]);

  const sortedDetalle = useMemo(() => {
    let items = [...actualPeriodData];
    items.sort((a, b) => {
      let aVal = a[sortConfigDetalle.key];
      let bVal = b[sortConfigDetalle.key];

      if (['total', 'id_baño'].includes(sortConfigDetalle.key)) {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      } else if (sortConfigDetalle.key === 'fecha') {
        aVal = new Date(aVal).getTime() || 0;
        bVal = new Date(bVal).getTime() || 0;
      } else if (typeof aVal === 'string') {
        aVal = (aVal || '').toLowerCase();
        bVal = (bVal || '').toLowerCase();
      }

      if (aVal < bVal) return sortConfigDetalle.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfigDetalle.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return items;
  }, [actualPeriodData, sortConfigDetalle]);

  const totalPages = Math.ceil(sortedDetalle.length / itemsPerPage);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedDetalle.slice(start, start + itemsPerPage);
  }, [sortedDetalle, currentPage]);

  const userList = useMemo(() => Array.from(new Set((banos || []).map(b => getUsuarioNombre(b)))).sort(), [banos]);

  const analytics = useMemo(() => {
    const dailyMap = {};
    const userMap = {};
    let totalCount = 0;
    let totalRevenue = 0;
    const boundaryDate = filters.fecha_inicio;

    filteredData.forEach(e => {
      const user = getUsuarioNombre(e);
      const isActual = e.fecha >= boundaryDate;

      if (isActual) {
        totalCount++;
        totalRevenue += (Number(e.total) || 0);
        
        const date = e.fecha;
        if (date) {
          if (!dailyMap[date]) {
            const [y, m, d] = date.split('-');
            dailyMap[date] = { date, shortDate: `${d}/${m}`, rawDate: new Date(date), totalBoletos: 0 };
            userList.forEach(u => dailyMap[date][u] = 0);
          }
          dailyMap[date][user]++;
          dailyMap[date].totalBoletos++;
        }

        if (!userMap[user]) userMap[user] = { nombre: user, actual: 0, anterior: 0 };
        userMap[user].actual++;
      } else {
        if (!userMap[user]) userMap[user] = { nombre: user, actual: 0, anterior: 0 };
        userMap[user].anterior++;
      }
    });

    const stackedDailyData = Object.values(dailyMap).sort((a, b) => a.rawDate - b.rawDate);
    const activeUsersCount = Object.values(userMap).filter(u => u.actual > 0).length;
    
    const sortedUserBehavior = Object.values(userMap).map(u => {
      const globalAvg = activeUsersCount > 0 ? totalCount / activeUsersCount : 0;
      const respectoPromedio = u.actual >= globalAvg ? 'Alta' : 'Baja';
      const variacion = u.anterior > 0 ? ((u.actual - u.anterior) / u.anterior) * 100 : (u.actual > 0 ? 100 : 0);
      return { ...u, variacion, respectoPromedio, globalAvg };
    }).sort((a, b) => {
      let aVal = a[sortConfigBehavior.key];
      let bVal = b[sortConfigBehavior.key];
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (aVal < bVal) return sortConfigBehavior.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfigBehavior.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return {
      stackedDailyData,
      userBehaviorData: sortedUserBehavior,
      stats: { totalCount, totalRevenue, uniqueUsers: activeUsersCount, avgPerUser: activeUsersCount > 0 ? totalCount / activeUsersCount : 0 }
    };
  }, [filteredData, userList, filters.fecha_inicio, sortConfigBehavior]);



  const requestSortBehavior = (key) => {
    setSortConfigBehavior(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const requestSortDetalle = (key) => {
    setSortConfigDetalle(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const SortIconBehavior = ({ columnKey }) => {
    if (sortConfigBehavior.key !== columnKey) return <TrendingUp size={10} style={{ opacity: 0.2, marginLeft: '0.4rem' }} />;
    return sortConfigBehavior.direction === 'asc' 
      ? <TrendingUp size={10} style={{ marginLeft: '0.4rem', color: '#3b82f6' }} /> 
      : <TrendingDown size={10} style={{ marginLeft: '0.4rem', color: '#3b82f6' }} />;
  };

  const SortIconDetalle = ({ columnKey }) => {
    if (sortConfigDetalle.key !== columnKey) return <TrendingUp size={10} style={{ opacity: 0.2, marginLeft: '0.4rem' }} />;
    return sortConfigDetalle.direction === 'asc' 
      ? <TrendingUp size={10} style={{ marginLeft: '0.4rem', color: '#3b82f6' }} /> 
      : <TrendingDown size={10} style={{ marginLeft: '0.4rem', color: '#3b82f6' }} />;
  };

  const handleExport = () => {
    if (!filteredData.length) return;
    const headers = ['ID', 'Fecha', 'Hora', 'Usuario', 'Agencia', 'Forma Pago', 'Total'];
    const rows = filteredData.map(e => [e.id_baño, e.fecha, e.hora, e.usuario_nombre, e.agencia, e.forma_pago, e.total]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].map(e => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `banos_report.csv`);
    link.click();
  };

  return (
    <div style={{
      background: isDarkMode ? 'radial-gradient(circle at top left, #0f172a, #020617)' : 'var(--bg-secondary)',
      minHeight: '100vh', padding: '2rem', fontFamily: "'Inter', sans-serif", color: 'var(--text-primary)', transition: 'background 0.3s ease'
    }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <PageTitle icon={Droplets} title="Módulo de Baños" subtitle="Control de ingresos y servicio de baños" color="#3b82f6" />
        <button onClick={handleExport} disabled={loading || !banos.length} style={{
          background: '#3b82f6', color: '#fff', padding: '0.75rem 1.5rem', borderRadius: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.9rem', fontWeight: 700, border: 'none', opacity: (loading || !banos.length) ? 0.5 : 1
        }}>
          <Download size={18} /> Exportar Reporte
        </button>
      </div>

      {/* KPI STATS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <StatCard icon={ClipboardList} label="Total Boletos" value={analytics.stats.totalCount} unit="und" color="#3b82f6" loading={loading} isDarkMode={isDarkMode} />
        <StatCard icon={DollarSign} label="Recaudación" value={analytics.stats.totalRevenue.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' })} unit="" color="#10b981" loading={loading} isDarkMode={isDarkMode} />
        <StatCard icon={User} label="Promedio por Usuario" value={analytics.stats.avgPerUser.toFixed(2)} unit="bol/usu" color="#f59e0b" loading={loading} isDarkMode={isDarkMode} />
        <StatCard icon={Clock} label="Usuarios Activos" value={analytics.stats.uniqueUsers} unit="cajeros" color="#8b5cf6" loading={loading} isDarkMode={isDarkMode} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1.5rem', marginBottom: '2.5rem' }}>
        
        {/* LEFT COLUMN: CHARTS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: 0 }}>
          
          {/* STACKED BAR CHART BY USER (Like PowerBI) */}
          <div style={CARD(isDarkMode)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <BarChart3 size={18} style={{ color: '#8b5cf6' }} />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Baños boletos por usuario</h3>
            </div>
            <div style={{ height: 400 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.stackedDailyData} margin={{ top: 20, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} />
                  <XAxis dataKey="shortDate" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                  <Tooltip content={<CustomTooltip isDarkMode={isDarkMode} />} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '10px' }} iconType="circle" />
                  {userList.map((user, index) => (
                    <Bar key={user} dataKey={user} stackId="a" fill={COLORS[index % COLORS.length]} isAnimationActive={analytics.stackedDailyData.length < 40} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* COMPORTAMIENTO POR USUARIO TABLE (Like PowerBI) */}
          <div style={{ ...CARD(isDarkMode), padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '1.2rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Comportamiento por usuario</h3>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(59, 130, 246, 0.1)', textAlign: 'left' }}>
                    <th onClick={() => requestSortBehavior('nombre')} style={{...TH_STYLE, color: '#3b82f6', cursor: 'pointer'}}>
                      <div style={{display: 'flex', alignItems: 'center'}}>NOMBRE <SortIconBehavior columnKey="nombre" /></div>
                    </th>
                    <th onClick={() => requestSortBehavior('actual')} style={{...TH_STYLE, color: '#3b82f6', cursor: 'pointer'}}>
                      <div style={{display: 'flex', alignItems: 'center'}}>MES ACTUAL <SortIconBehavior columnKey="actual" /></div>
                    </th>
                    <th onClick={() => requestSortBehavior('anterior')} style={{...TH_STYLE, color: '#3b82f6', cursor: 'pointer'}}>
                      <div style={{display: 'flex', alignItems: 'center'}}>MES ANTERIOR <SortIconBehavior columnKey="anterior" /></div>
                    </th>
                    <th onClick={() => requestSortBehavior('variacion')} style={{...TH_STYLE, color: '#3b82f6', cursor: 'pointer'}}>
                      <div style={{display: 'flex', alignItems: 'center'}}>% VARIACIÓN <SortIconBehavior columnKey="variacion" /></div>
                    </th>
                    <th onClick={() => requestSortBehavior('respectoPromedio')} style={{...TH_STYLE, color: '#3b82f6', cursor: 'pointer'}}>
                      <div style={{display: 'flex', alignItems: 'center'}}>VENTAS RESPECTO AL PROMEDIO <SortIconBehavior columnKey="respectoPromedio" /></div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center' }}>Cargando...</td></tr> : analytics.userBehaviorData.map((u, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{...TD_STYLE, fontWeight: 700}}>{u.nombre}</td>
                      <td style={TD_STYLE}>{u.actual}</td>
                      <td style={TD_STYLE}>{u.anterior}</td>
                      <td style={{...TD_STYLE, fontWeight: 800, color: u.variacion >= 0 ? '#10b981' : '#f43f5e'}}>
                        {u.variacion > 0 ? '+' : ''}{u.variacion.toFixed(0)}%
                      </td>
                      <td style={TD_STYLE}>
                        <div style={{ 
                          display: 'inline-block', 
                          background: u.respectoPromedio === 'Alta' ? '#10b981' : '#f43f5e', 
                          color: '#fff', 
                          padding: '0.2rem 0.6rem', 
                          borderRadius: '4px', 
                          fontSize: '0.75rem', 
                          fontWeight: 700 
                        }}>
                          {u.respectoPromedio}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {/* Totals Row */}
                  {!loading && analytics.userBehaviorData.length > 0 && (
                    <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                      <td style={{...TD_STYLE, fontWeight: 900}}>Total</td>
                      <td style={{...TD_STYLE, fontWeight: 900}}>{analytics.userBehaviorData.reduce((acc, u) => acc + u.actual, 0)}</td>
                      <td style={{...TD_STYLE, fontWeight: 900}}>{analytics.userBehaviorData.reduce((acc, u) => acc + u.anterior, 0)}</td>
                      <td colSpan="2"></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: FILTERS (Like PowerBI Sidebar) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={CARD(isDarkMode)}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Filter size={18} style={{ color: '#3b82f6' }} />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Filtros</h3>
              </div>
              <button 
                onClick={handleResetFilters}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#f43f5e',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => e.target.style.background = 'rgba(244, 63, 94, 0.1)'}
                onMouseLeave={(e) => e.target.style.background = 'none'}
              >
                Borrar Filtros
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Filtro Rápido por Mes */}
              <div style={{ 
                padding: '1rem', 
                background: isDarkMode ? 'rgba(59, 130, 246, 0.05)' : '#f8fafc', 
                borderRadius: '0.875rem', 
                border: isDarkMode ? '1px solid rgba(59, 130, 246, 0.15)' : '1px solid #e2e8f0'
              }}>
                <label style={{ color: '#3b82f6', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase', marginBottom: '0.75rem', display: 'block', letterSpacing: '0.05em' }}>Filtro Rápido (Mes/Año)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '0.5rem' }}>
                  <select 
                    value={quickMonth} 
                    onChange={(e) => {
                      setQuickMonth(e.target.value);
                      handleMonthYearFilter(e.target.value, quickYear);
                    }} 
                    style={INPUT_STYLE(isDarkMode)}
                  >
                    <option value="" disabled>Seleccionar Mes</option>
                    {['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'].map((m, i) => (
                      <option key={i} value={i}>{m}</option>
                    ))}
                  </select>
                  <select 
                    value={quickYear} 
                    onChange={(e) => {
                      const yr = parseInt(e.target.value);
                      setQuickYear(yr);
                      if (quickMonth !== "") handleMonthYearFilter(quickMonth, yr);
                    }} 
                    style={INPUT_STYLE(isDarkMode)}
                  >
                    {[2024, 2025, 2026].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.5rem', display: 'block' }}>Fecha Inicio</label>
                <input type="date" value={filters.fecha_inicio} onChange={(e) => updateFilters({ fecha_inicio: e.target.value })} style={INPUT_STYLE(isDarkMode)} />
              </div>
              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.5rem', display: 'block' }}>Fecha Fin</label>
                <input type="date" value={filters.fecha_fin} onChange={(e) => updateFilters({ fecha_fin: e.target.value })} style={INPUT_STYLE(isDarkMode)} />
              </div>
              
              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.5rem', display: 'block' }}>Cajero</label>
                <select value={selectedUser || ''} onChange={(e) => {setSelectedUser(e.target.value || null); setCurrentPage(1);}} style={INPUT_STYLE(isDarkMode)}>
                  <option value="">Todas</option>
                  {userList.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.75rem', display: 'block' }}>Días de la semana</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem' }}>
                  {DAYS.map((d, i) => {
                    const isSelected = selectedDays.includes(i);
                    return (
                      <button
                        key={i}
                        onClick={() => {
                          const newDays = isSelected 
                            ? selectedDays.filter(day => day !== i)
                            : [...selectedDays, i];
                          setSelectedDays(newDays);
                          setCurrentPage(1);
                        }}
                        style={{
                          padding: '0.4rem 0.2rem',
                          borderRadius: '0.5rem',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          border: '1px solid',
                          background: isSelected 
                            ? (isDarkMode ? '#3b82f6' : '#2563eb') 
                            : (isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc'),
                          borderColor: isSelected 
                            ? (isDarkMode ? '#3b82f6' : '#2563eb') 
                            : (isDarkMode ? 'rgba(255,255,255,0.1)' : '#cbd5e1'),
                          color: isSelected 
                            ? '#ffffff' 
                            : (isDarkMode ? '#94a3b8' : '#64748b'),
                        }}
                      >
                        {d.substring(0, 3)}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => {
                      const newDays = selectedDays.length === DAYS.length ? [] : [0, 1, 2, 3, 4, 5, 6];
                      setSelectedDays(newDays);
                      setCurrentPage(1);
                    }}
                    style={{
                      gridColumn: 'span 4',
                      marginTop: '0.2rem',
                      padding: '0.3rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.6rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      border: 'none',
                      background: isDarkMode ? 'rgba(59, 130, 246, 0.1)' : '#eff6ff',
                      color: '#3b82f6',
                    }}
                  >
                    {selectedDays.length === DAYS.length ? 'Deseleccionar Todos' : 'Seleccionar Todos'}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: '0.5rem', display: 'block' }}>Rango horas baño</label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input type="number" min="0" max="23" value={hourRange.min} onChange={(e) => setHourRange(p => ({...p, min: parseInt(e.target.value)||0}))} style={{...INPUT_STYLE(isDarkMode), textAlign: 'center'}} />
                  <span>-</span>
                  <input type="number" min="0" max="23" value={hourRange.max} onChange={(e) => setHourRange(p => ({...p, max: parseInt(e.target.value)||23}))} style={{...INPUT_STYLE(isDarkMode), textAlign: 'center'}} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DETALLE DE TRANSACCIONES (Added to match Custodia) */}
      <div style={CARD(isDarkMode)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Package size={20} style={{ color: '#06b6d4' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Detalle de Transacciones</h3>
          </div>
          {sortedDetalle.length > 0 && (
            <span style={{ fontSize: '0.8rem', fontWeight: 700, background: 'rgba(59,130,246,0.1)', color: '#3b82f6', padding: '0.4rem 1rem', borderRadius: '2rem' }}>
              {sortedDetalle.length} registros encontrados
            </span>
          )}
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: '#94a3b8', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', borderBottom: '1px solid rgba(148, 163, 184, 0.1)' }}>
                <th onClick={() => requestSortDetalle('fecha')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>Fecha <SortIconDetalle columnKey="fecha" /></div>
                </th>
                <th onClick={() => requestSortDetalle('hora')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>Hora <SortIconDetalle columnKey="hora" /></div>
                </th>
                <th onClick={() => requestSortDetalle('usuario_nombre')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>Cajero <SortIconDetalle columnKey="usuario_nombre" /></div>
                </th>
                <th onClick={() => requestSortDetalle('agencia')} style={{ padding: '1rem', textAlign: 'left', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>Ubicación <SortIconDetalle columnKey="agencia" /></div>
                </th>
                <th onClick={() => requestSortDetalle('total')} style={{ padding: '1rem', textAlign: 'right', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>Total <SortIconDetalle columnKey="total" /></div>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Cargando datos...</td></tr>
              ) : paginatedData.length === 0 ? (
                <tr><td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>No hay registros</td></tr>
              ) : paginatedData.map((e, i) => (
                <tr key={i} style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.05)', transition: 'background 0.2s' }} onMouseEnter={(el) => el.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseLeave={(el) => el.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '1rem', fontSize: '0.85rem', fontWeight: 600 }}>{e.fecha}</td>
                  <td style={{ padding: '1rem', fontSize: '0.85rem' }}>{e.hora}</td>
                  <td style={{ padding: '1rem', fontSize: '0.85rem' }}>{getUsuarioNombre(e)}</td>
                  <td style={{ padding: '1rem', fontSize: '0.85rem', color: '#64748b' }}>{e.agencia}</td>
                  <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 800, color: '#10b981' }}>${Number(e.total).toLocaleString('es-CL')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1.5rem', marginTop: '2rem' }}>
          <button 
            disabled={currentPage === 1} 
            onClick={() => setCurrentPage(prev => prev - 1)}
            style={{ 
              background: 'none', border: '1px solid var(--border-color)', color: 'var(--text-primary)', 
              padding: '0.5rem 1.25rem', borderRadius: '0.6rem', cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              opacity: currentPage === 1 ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600
            }}
          >
            <ChevronLeft size={16} /> Anterior
          </button>
          <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>Página {currentPage} de {totalPages || 1}</span>
          <button 
            disabled={currentPage >= totalPages} 
            onClick={() => setCurrentPage(prev => prev + 1)}
            style={{ 
              background: 'none', border: '1px solid var(--border-color)', color: 'var(--text-primary)', 
              padding: '0.5rem 1.25rem', borderRadius: '0.6rem', cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
              opacity: currentPage >= totalPages ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600
            }}
          >
            Siguiente <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

const TH_STYLE = { padding: '1rem 1.5rem', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' };
const TD_STYLE = { padding: '1rem 1.5rem', fontSize: '0.85rem' };

export default BanosDashboard;
