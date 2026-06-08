import React, { useState, useEffect, useMemo } from 'react';
import {
  Inbox, Send, CheckCircle2, TrendingUp, RefreshCw, AlertCircle, Search, Package, MapPin, Clock
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { useTheme } from '../../../context/ThemeContext';
import { getEncomiendas, getEncomiendasByDate } from '../services/custodiaService';
import PageTitle from '../../../components/ui/PageTitle';

const MODERN_CARD = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'var(--card-bg)',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid var(--border-color)',
  borderRadius: '1.25rem',
  padding: '1.5rem',
  boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0, 0, 0, 0.3)' : '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
  display: 'flex',
  flexDirection: 'column',
});

const badgeColors = {
  green: { bg: 'rgba(16, 185, 129, 0.14)', color: '#34d399', border: 'rgba(16, 185, 129, 0.28)' },
  amber: { bg: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.32)' },
  red: { bg: 'rgba(239, 68, 68, 0.16)', color: '#f87171', border: 'rgba(239, 68, 68, 0.32)' },
  blue: { bg: 'rgba(59, 130, 246, 0.16)', color: '#60a5fa', border: 'rgba(59, 130, 246, 0.32)' },
  gray: { bg: 'rgba(148, 163, 184, 0.14)', color: '#cbd5e1', border: 'rgba(148, 163, 184, 0.28)' },
};

const StatCard = ({ title, value, icon: Icon, color, isDarkMode, prefix = '', subText }) => (
  <div style={MODERN_CARD(isDarkMode)}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 900, margin: '0.4rem 0 0', color: 'var(--text-primary)' }}>{prefix}{value}</h2>
        {subText && <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0.35rem 0 0', fontWeight: 650 }}>{subText}</p>}
      </div>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={24} style={{ color }} />
      </div>
    </div>
  </div>
);

const firstValue = (row, keys, fallback = '-') => {
  for (const key of keys) {
    const value = row?.[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return fallback;
};

const normalizeText = (value) => String(value || '').toLowerCase();
const getAmount = (row) => Number(firstValue(row, ['total', 'valor', 'monto', 'precio', 'importe'], 0)) || 0;
const getQuantity = (row) => {
  const value = firstValue(row, ['cantidad'], 1);
  const quantity = Number(value);
  return Number.isFinite(quantity) ? quantity : 1;
};
const getDateValue = (row) => firstValue(row, ['fecha', 'fecha_envio', 'fecha_ingreso', 'fecha_recepcion', 'fecha_entrega', 'fecha_registro', 'fecha_creacion', 'created_at', 'cargado_en'], null);
const formatMoney = (value) => new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(Number(value || 0));

const formatInputDate = (date) => date.toISOString().split('T')[0];

const getDefaultDateRange = () => {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() - 2);

  const start = new Date(end);
  start.setDate(start.getDate() - 6);

  return {
    inicio: formatInputDate(start),
    fin: formatInputDate(end),
  };
};


const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('es-CL');
};

const EncargosDashboard = () => {
  const { isDarkMode } = useTheme();
  const defaultRange = useMemo(() => getDefaultDateRange(), []);
  const [backendStatus, setBackendStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [encargos, setEncargos] = useState([]);
  const [search, setSearch] = useState('');
  const [fechaInicio, setFechaInicio] = useState(defaultRange.inicio);
  const [fechaFin, setFechaFin] = useState(defaultRange.fin);
  const [activeFilter, setActiveFilter] = useState(null);

  const loadEncargos = async (query = search, startDate = fechaInicio, endDate = fechaFin) => {
    setLoading(true);
    try {
      const hasDateFilter = Boolean(startDate || endDate);
      const data = hasDateFilter
        ? await getEncomiendasByDate(startDate || endDate, endDate || startDate)
        : await getEncomiendas(0, 500);

      const rows = Array.isArray(data) ? data : data?.items || [];
      const normalizedSearch = normalizeText(query).trim();
      const visibleRows = normalizedSearch
        ? rows.filter((row) => [
            'id_custodia_cab',
            'agencia',
            'tipo_productor',
            'forma_pago',
            'usuario_nombre',
            'nro_encomienda',
            'numero_encomienda',
            'codigo',
            'folio',
            'tracking',
            'origen',
            'destino',
            'remitente',
            'destinatario',
            'estado',
            'tipo'
          ].some((key) => normalizeText(row?.[key]).includes(normalizedSearch)))
        : rows;
      setEncargos(visibleRows);
      setActiveFilter(null);
      const rangeText = hasDateFilter ? ` en rango ${startDate || endDate} a ${endDate || startDate}` : '';
      const totalCantidad = visibleRows.reduce((sum, row) => sum + getQuantity(row), 0);
      setBackendStatus({ success: true, message: `${totalCantidad} encomiendas cargadas${rangeText}`, timestamp: new Date().toLocaleTimeString() });
    } catch (err) {
      console.error(err);
      setEncargos([]);
      setBackendStatus({ success: false, message: 'No se pudo cargar la API de encargos' });
    } finally {
      setLoading(false);
    }
  };

  const clearDateFilters = () => {
    setFechaInicio('');
    setFechaFin('');
    loadEncargos(search, '', '');
  };

  useEffect(() => { loadEncargos('', defaultRange.inicio, defaultRange.fin); }, []);

  const filteredEncargos = useMemo(() => {
    if (!activeFilter) return encargos;

    return encargos.filter((row) => {
      if (activeFilter.type === 'estado') {
        return firstValue(row, ['estado', 'estado_encomienda', 'tipo', 'tipo_encomienda'], 'Sin estado') === activeFilter.value;
      }
      if (activeFilter.type === 'destino') {
        return firstValue(row, ['destino', 'agencia_destino', 'ciudad_destino', 'agencia'], 'Sin destino') === activeFilter.value;
      }
      if (activeFilter.type === 'fecha') {
        const rawDate = getDateValue(row);
        const date = rawDate ? String(rawDate).split('T')[0].split(' ')[0] : 'Sin fecha';
        return date === activeFilter.value;
      }
      return true;
    });
  }, [encargos, activeFilter]);

  const stats = useMemo(() => {
    const delivered = filteredEncargos.filter((row) => normalizeText(firstValue(row, ['estado', 'estado_encomienda'], '')).includes('entreg')).length;
    const transit = filteredEncargos.filter((row) => {
      const status = normalizeText(firstValue(row, ['estado', 'estado_encomienda'], ''));
      return status.includes('trans') || status.includes('proceso') || status.includes('pendiente');
    }).length;
    const received = filteredEncargos.reduce((sum, row) => sum + getQuantity(row), 0);
    const total = filteredEncargos.reduce((sum, row) => sum + getAmount(row), 0);
    const destinations = new Set(filteredEncargos.map((row) => firstValue(row, ['destino', 'agencia_destino', 'ciudad_destino', 'agencia'], '')).filter(Boolean));
    return { received, transit, delivered, total, destinations: destinations.size };
  }, [filteredEncargos]);

  const statusData = useMemo(() => {
    const map = new Map();
    encargos.forEach((row) => {
      const label = firstValue(row, ['estado', 'estado_encomienda', 'tipo', 'tipo_encomienda'], 'Sin estado');
      map.set(label, (map.get(label) || 0) + getQuantity(row));
    });
    const colors = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#fb7185', '#94a3b8'];
    return Array.from(map.entries()).map(([name, value], index) => ({ name, value, color: colors[index % colors.length] }));
  }, [encargos]);

  const dailyData = useMemo(() => {
    const map = new Map();
    encargos.forEach((row) => {
      const rawDate = getDateValue(row);
      const date = rawDate ? String(rawDate).split('T')[0].split(' ')[0] : 'Sin fecha';
      const current = map.get(date) || { date, cantidad: 0, monto: 0 };
      current.cantidad += getQuantity(row);
      current.monto += getAmount(row);
      map.set(date, current);
    });
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
  }, [encargos]);

  const destinationData = useMemo(() => {
    const map = new Map();
    encargos.forEach((row) => {
      const destino = firstValue(row, ['destino', 'agencia_destino', 'ciudad_destino', 'agencia'], 'Sin destino');
      map.set(destino, (map.get(destino) || 0) + getQuantity(row));
    });
    return Array.from(map.entries()).map(([destino, cantidad]) => ({ destino, cantidad })).sort((a, b) => b.cantidad - a.cantidad).slice(0, 6);
  }, [encargos]);

  return (
    <div style={{ background: isDarkMode ? 'radial-gradient(circle at top left, #0f172a, #020617)' : 'var(--bg-secondary)', minHeight: '100vh', padding: '2rem', fontFamily: "'Inter', sans-serif", color: 'var(--text-primary)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '2.5rem', flexWrap: 'wrap' }}>
        <PageTitle icon={Package} title="Gestión de Encargos" subtitle="Control y administración del envío de encargos, encomiendas y correspondencia" color="#3b82f6" />
        <button onClick={() => loadEncargos(search, fechaInicio, fechaFin)} disabled={loading} style={{ border: '1px solid rgba(99, 102, 241, 0.35)', background: 'rgba(99, 102, 241, 0.12)', color: '#818cf8', borderRadius: '0.75rem', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, cursor: loading ? 'not-allowed' : 'pointer' }}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refrescar
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

        <div style={{
          background: isDarkMode ? 'rgba(30, 41, 59, 0.82)' : 'var(--card-bg)',
          border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid var(--border-color)',
          borderRadius: '1rem',
          padding: '0.9rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          boxShadow: isDarkMode ? '0 8px 24px rgba(0, 0, 0, 0.22)' : '0 8px 20px rgba(15, 23, 42, 0.05)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 850, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Desde</span>
              <input
                type="date"
                value={fechaInicio}
                onChange={(event) => setFechaInicio(event.target.value)}
                style={{ background: isDarkMode ? 'rgba(15, 23, 42, 0.78)' : '#fff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'var(--border-color)'}`, borderRadius: '0.7rem', padding: '0.55rem 0.75rem', color: 'var(--text-primary)', colorScheme: isDarkMode ? 'dark' : 'light', fontWeight: 750, height: 40 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 850, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Hasta</span>
              <input
                type="date"
                value={fechaFin}
                onChange={(event) => setFechaFin(event.target.value)}
                style={{ background: isDarkMode ? 'rgba(15, 23, 42, 0.78)' : '#fff', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'var(--border-color)'}`, borderRadius: '0.7rem', padding: '0.55rem 0.75rem', color: 'var(--text-primary)', colorScheme: isDarkMode ? 'dark' : 'light', fontWeight: 750, height: 40 }}
              />
            </div>
            <button
              type="button"
              onClick={() => loadEncargos(search, fechaInicio, fechaFin)}
              disabled={loading || (!fechaInicio && !fechaFin)}
              style={{ border: 'none', borderRadius: '0.7rem', padding: '0 1rem', height: 40, background: (!fechaInicio && !fechaFin) ? 'rgba(148,163,184,0.35)' : '#0891b2', color: 'white', fontWeight: 850, cursor: (!fechaInicio && !fechaFin) ? 'not-allowed' : 'pointer' }}
            >
              Filtrar
            </button>
            <button
              type="button"
              onClick={clearDateFilters}
              disabled={loading || (!fechaInicio && !fechaFin)}
              style={{ border: '1px solid rgba(148, 163, 184, 0.35)', borderRadius: '0.7rem', padding: '0 0.95rem', height: 40, background: 'transparent', color: 'var(--text-primary)', fontWeight: 850, cursor: (!fechaInicio && !fechaFin) ? 'not-allowed' : 'pointer', opacity: (!fechaInicio && !fechaFin) ? 0.55 : 1 }}
            >
              Limpiar
            </button>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 0.75rem', borderRadius: '999px', background: isDarkMode ? 'rgba(15, 23, 42, 0.55)' : '#f8fafc', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : 'var(--border-color)'}`, color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 750 }}>
            <Clock size={14} color="#06b6d4" />
            {fechaInicio || fechaFin ? `${fechaInicio || fechaFin} a ${fechaFin || fechaInicio}` : 'Sin filtro de fecha'}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
          <StatCard title="Encargos Recibidos" value={stats.received} icon={Inbox} color="#6366f1" isDarkMode={isDarkMode} subText="Registros cargados" />
          <StatCard title="En Tr?nsito" value={stats.transit} icon={Send} color="#3b82f6" isDarkMode={isDarkMode} subText="Pendientes o en proceso" />
          <StatCard title="Entregados" value={stats.delivered} icon={CheckCircle2} color="#10b981" isDarkMode={isDarkMode} subText="Cerrados correctamente" />
          <StatCard title="Recaudaci?n Estimada" value={formatMoney(stats.total)} icon={TrendingUp} color="#f59e0b" prefix="$" isDarkMode={isDarkMode} subText={`${stats.destinations} destinos activos`} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(300px, 0.8fr)', gap: '1.5rem' }}>
          <div style={MODERN_CARD(isDarkMode)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}><Clock size={20} color="#60a5fa" /><div><h2 style={{ fontSize: '1rem', margin: 0, fontWeight: 850 }}>Movimiento por d?a</h2><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.78rem' }}>Cantidad y recaudaci?n de encomiendas</p></div></div>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData} onClick={(event) => { const date = event?.activePayload?.[0]?.payload?.date; if (date) setActiveFilter({ type: 'fecha', label: 'Fecha', value: date }); }}>
                  <defs><linearGradient id="encargosMonto" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.28}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value, name) => name === 'monto' ? `$${formatMoney(value)}` : value} contentStyle={{ background: isDarkMode ? '#0f172a' : '#fff', border: '1px solid var(--border-color)', borderRadius: 12 }} />
                  <Area type="monotone" dataKey="monto" name="monto" stroke="#6366f1" strokeWidth={2} fill="url(#encargosMonto)" />
                  <Area type="monotone" dataKey="cantidad" name="cantidad" stroke="#10b981" strokeWidth={2} fill="transparent" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={MODERN_CARD(isDarkMode)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}><Package size={20} color="#f59e0b" /><div><h2 style={{ fontSize: '1rem', margin: 0, fontWeight: 850 }}>Estados</h2><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.78rem' }}>Distribuci?n operacional</p></div></div>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" cx="50%" cy="50%" innerRadius={62} outerRadius={96} paddingAngle={4} onClick={(entry) => { const value = entry?.name || entry?.payload?.name; if (value) setActiveFilter({ type: 'estado', label: 'Estado', value }); }}>{statusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={{ background: isDarkMode ? '#0f172a' : '#fff', border: '1px solid var(--border-color)', borderRadius: 12 }} /></PieChart></ResponsiveContainer>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 0.55fr) minmax(0, 1.45fr)', gap: '1.5rem' }}>
          <div style={MODERN_CARD(isDarkMode)}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}><MapPin size={20} color="#22c55e" /><div><h2 style={{ fontSize: '1rem', margin: 0, fontWeight: 850 }}>Top destinos</h2><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.78rem' }}>Mayor volumen</p></div></div>
            <div style={{ height: 300 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={destinationData} layout="vertical" margin={{ left: 12, right: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} /><XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="destino" width={92} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: isDarkMode ? '#0f172a' : '#fff', border: '1px solid var(--border-color)', borderRadius: 12 }} /><Bar dataKey="cantidad" fill="#22c55e" radius={[0, 8, 8, 0]} cursor="pointer" onClick={(entry) => { const value = entry?.payload?.destino || entry?.destino; if (value) setActiveFilter({ type: 'destino', label: 'Destino', value }); }} /></BarChart></ResponsiveContainer></div>
          </div>

          <div style={MODERN_CARD(isDarkMode)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
              <div><h2 style={{ fontSize: '1.15rem', margin: 0, fontWeight: 850 }}>Encomiendas</h2><p style={{ margin: '0.35rem 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{activeFilter ? `${filteredEncargos.length} resultados filtrados` : (backendStatus?.success ? backendStatus.message : 'Listado conectado a la tabla encomiendas')}</p></div>
              <form onSubmit={(event) => { event.preventDefault(); loadEncargos(search, fechaInicio, fechaFin); }} style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: isDarkMode ? 'rgba(15, 23, 42, 0.7)' : '#f8fafc', border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'}`, borderRadius: '0.75rem', padding: '0.65rem 0.85rem' }}><Search size={16} color="var(--text-secondary)" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar encomienda" style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', minWidth: '220px' }} /></div>
                <button type="submit" style={{ border: 'none', borderRadius: '0.75rem', padding: '0.75rem 1rem', background: '#2563eb', color: 'white', fontWeight: 800, cursor: 'pointer' }}>Buscar</button>
              </form>
            </div>

            {activeFilter && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.75rem 1rem', marginBottom: '1rem', borderRadius: '0.85rem', background: 'rgba(6, 182, 212, 0.12)', border: '1px solid rgba(6, 182, 212, 0.28)' }}>
                <span style={{ color: '#67e8f9', fontSize: '0.85rem', fontWeight: 800 }}>
                  Filtro activo: {activeFilter.label} = {activeFilter.value}
                </span>
                <button type="button" onClick={() => setActiveFilter(null)} style={{ border: 'none', background: 'transparent', color: '#67e8f9', fontWeight: 850, cursor: 'pointer' }}>
                  Limpiar
                </button>
              </div>
            )}

            {backendStatus && !backendStatus.success && <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f87171', marginBottom: '1rem' }}><AlertCircle size={16} /> {backendStatus.message}</div>}
            {loading ? <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Cargando encomiendas...</div> : filteredEncargos.length === 0 ? <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}><Package size={36} style={{ color: '#6366f1', marginBottom: '1rem' }} /><div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>No hay encomiendas para mostrar</div></div> : (
              <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 860 }}><thead><tr style={{ color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'left' }}><th style={{ padding: '0.85rem' }}>Distintivo</th><th style={{ padding: '0.85rem' }}>C?digo</th><th style={{ padding: '0.85rem' }}>Origen</th><th style={{ padding: '0.85rem' }}>Destino</th><th style={{ padding: '0.85rem' }}>Remitente</th><th style={{ padding: '0.85rem' }}>Destinatario</th><th style={{ padding: '0.85rem' }}>Fecha</th><th style={{ padding: '0.85rem', textAlign: 'right' }}>Monto</th></tr></thead><tbody>{filteredEncargos.map((row, index) => { const badge = row.distintivo || { texto: `${getQuantity(row)} paquete${getQuantity(row) === 1 ? '' : 's'}`, color: 'gray' }; const color = badgeColors[badge.color] || badgeColors.gray; return <tr key={firstValue(row, ['id_custodia_cab', 'id_encomienda', 'id', 'folio', 'codigo'], index)} style={{ borderTop: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.07)' : 'var(--border-color)'}` }}><td style={{ padding: '0.85rem' }}><span style={{ display: 'inline-flex', border: `1px solid ${color.border}`, background: color.bg, color: color.color, borderRadius: '999px', padding: '0.35rem 0.65rem', fontSize: '0.75rem', fontWeight: 850 }}>{badge.texto}</span></td><td style={{ padding: '0.85rem', fontWeight: 800 }}>{firstValue(row, ['nro_encomienda', 'numero_encomienda', 'codigo', 'folio', 'tracking', 'id_custodia_cab', 'id_encomienda', 'id'])}</td><td style={{ padding: '0.85rem' }}>{firstValue(row, ['origen', 'agencia_origen', 'ciudad_origen', 'agencia'])}</td><td style={{ padding: '0.85rem' }}>{firstValue(row, ['destino', 'agencia_destino', 'ciudad_destino', 'agencia'])}</td><td style={{ padding: '0.85rem' }}>{firstValue(row, ['remitente', 'nombre_remitente', 'cliente_origen', 'usuario_nombre'])}</td><td style={{ padding: '0.85rem' }}>{firstValue(row, ['destinatario', 'nombre_destinatario', 'cliente_destino', 'tipo_productor', 'forma_pago'])}</td><td style={{ padding: '0.85rem' }}>{formatDate(getDateValue(row))}</td><td style={{ padding: '0.85rem', textAlign: 'right', fontWeight: 800 }}>${formatMoney(getAmount(row))}</td></tr>;})}</tbody></table></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EncargosDashboard;
