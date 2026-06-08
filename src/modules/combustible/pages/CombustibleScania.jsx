import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTheme } from '../../../context/ThemeContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area, Legend, Cell, Brush, ComposedChart
} from 'recharts';
import {
  Search, Download, Filter, Star, Eye, MessageSquare, Smartphone, Globe, Plus, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, User, Calendar, MapPin, Bus, Fuel, Activity, TrendingUp, Info, Loader2, X, Shield, AlertTriangle, Zap, Gauge, Map
} from 'lucide-react';
import { motion } from 'framer-motion';
import { getScaniaReport } from '../services/combustibleService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';
import './Combustible.css';

const ScaniaKPI = ({ title, value, unit, icon: Icon, color, loading, subtitle, isDarkMode }) => (
  <motion.div
    whileHover={{ y: -5 }}
    className="premium-card relative overflow-hidden h-full flex flex-col justify-between p-6"
    style={{
      borderTop: `6px solid ${color}`,
      background: isDarkMode ? `linear-gradient(to bottom, var(--card-bg), ${color}05)` : `linear-gradient(to bottom, var(--card-bg), ${color}03)`
    }}
  >
    {/* Subtle icon bg */}
    <div className="absolute -right-4 -bottom-4 opacity-[0.03] text-[var(--text-primary)] rotate-12">
      <Icon size={120} />
    </div>

    <div className="flex justify-between items-start">
      <div>
        <p className="text-[10px] font-black text-[var(--text-secondary)] uppercase tracking-widest mb-1">{title}</p>
        {loading ? (
          <div className="h-8 w-24 bg-[var(--bg-secondary)] animate-pulse rounded" />
        ) : (
          <div className="flex items-baseline gap-1">
            <h3 className="text-2xl font-black text-[var(--text-primary)]">{value}</h3>
            <span className="text-[10px] font-bold text-[var(--text-secondary)]">{unit}</span>
          </div>
        )}
      </div>
      <div className="p-2.5 rounded-xl" style={{ backgroundColor: `${color}10`, color: color }}>
        <Icon size={18} />
      </div>
    </div>
    {subtitle && (
      <p className="mt-4 text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-tight">{subtitle}</p>
    )}
  </motion.div>
);

const CombustibleScania = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const { start, end } = getLastWeekDateRange();
  const [startDate, setStartDate] = useState(start);
  const [endDate, setEndDate] = useState(end);
  const [activeMetrics, setActiveMetrics] = useState(['ralenti_pct']);
  const [ralentiThreshold, setRalentiThreshold] = useState(20);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [selectedBus, setSelectedBus] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [chartView, setChartView] = useState('general'); // 'general' o 'detallado'

  const metricsConfig = [
    { key: 'distancia_km', name: 'Distancia (Km)', color: '#3b82f6', type: 'bar', axis: 'left' },
    { key: 'consumo_diesel_total_litros', name: 'Consumo (L)', color: '#10b981', type: 'bar', axis: 'left' },
    { key: 'consumo_diesel_ralenti_litros', name: 'Ralentí (L)', color: '#f59e0b', type: 'bar', axis: 'left' },
    { key: 'consumo_medio_km_l', name: 'Km/L', color: '#d21312', type: 'line', axis: 'right' },
    { key: 'driver_support_pct', name: 'Score Support %', color: '#059669', type: 'line', axis: 'right' },
    { key: 'ralenti_pct', name: 'Ralentí %', color: '#ea580c', type: 'line', axis: 'right', dash: '5 5' },
    { key: 'exceso_velocidad_pct', name: 'Exceso Vel %', color: '#dc2626', type: 'line', axis: 'right' },
    { key: 'inercia_pct', name: 'Inercia %', color: '#2563eb', type: 'line', axis: 'right' }
  ];

  const toggleMetric = (key) => {
    setActiveMetrics(prev =>
      prev.includes(key) ? prev.filter(m => m !== key) : [...prev, key]
    );
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await getScaniaReport(null, startDate, endDate);
      // La API devuelve { data: [...], total: ... }
      const scaniaData = response?.data || [];
      setData(scaniaData);
    } catch (error) {
      console.error("Error fetching scania data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (startDate && endDate) {
      try {
        localStorage.setItem('global_fecha_inicio', startDate);
        localStorage.setItem('global_fecha_fin', endDate);
      } catch (e) {
        console.error('Error saving dates to localStorage', e);
      }
    }
  }, [startDate, endDate]);

  useEffect(() => {
    if (selectedBus || selectedDate) {
      const tableElement = document.getElementById('reporte-detallado');
      if (tableElement) {
        tableElement.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [selectedBus, selectedDate]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData();
  };

  // 1. Datos base filtrados solo por reglas de exclusión (PARA EL GRÁFICO)
  const chartBaseData = useMemo(() => {
    return data
      .filter(item =>
        item.vehiculo?.toLowerCase() !== 'todos' &&
        item.vehiculo?.toLowerCase() !== 'total' &&
        item.vehiculo?.toLowerCase() !== 'promedio'
      )
      .map(item => ({
        ...item,
        chartId: `${item.vehiculo} (${item.fecha_reporte})`
      }));
  }, [data]);

  // 2. Datos filtrados por la selección del gráfico o búsqueda (PARA LA TABLA)
  const tableFilteredData = useMemo(() => {
    return chartBaseData.filter(item => {
      // Si hay un bus seleccionado por el gráfico, ignoramos el término de búsqueda y el umbral de ralentí para ese bus específico
      if (selectedBus) {
        const matchBus = item.vehiculo === selectedBus;
        const matchDate = selectedDate ? item.fecha_reporte === selectedDate : true;
        return matchBus && matchDate;
      }

      // Si NO hay selección, aplicamos filtros normales
      const matchSearch = item.vehiculo?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchThreshold = parseFloat(item.ralenti_pct) >= ralentiThreshold;
      return matchSearch && matchThreshold;
    });
  }, [chartBaseData, selectedBus, selectedDate, searchTerm, ralentiThreshold]);

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = useMemo(() => {
    let sortableItems = [...tableFilteredData];
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        const aValue = parseFloat(a[sortConfig.key]) || a[sortConfig.key] || 0;
        const bValue = parseFloat(b[sortConfig.key]) || b[sortConfig.key] || 0;

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [tableFilteredData, sortConfig]);

  const summarizedData = useMemo(() => {
    const grouped = chartBaseData.reduce((acc, curr) => {
      const v = curr.vehiculo;
      if (!acc[v]) {
        acc[v] = {
          ...curr,
          distancia_km: 0,
          consumo_diesel_total_litros: 0,
          consumo_diesel_ralenti_litros: 0,
          ralenti_pct_sum: 0,
          driver_support_pct_sum: 0,
          consumo_medio_km_l_sum: 0,
          exceso_velocidad_pct_sum: 0,
          inercia_pct_sum: 0,
          distancia_crucero_km_sum: 0,
          count: 0
        };
      }
      const item = acc[v];
      item.distancia_km += parseFloat(curr.distancia_km) || 0;
      item.consumo_diesel_total_litros += parseFloat(curr.consumo_diesel_total_litros) || 0;
      item.consumo_diesel_ralenti_litros += parseFloat(curr.consumo_diesel_ralenti_litros) || 0;
      item.ralenti_pct_sum += parseFloat(curr.ralenti_pct) || 0;
      item.driver_support_pct_sum += parseFloat(curr.driver_support_pct) || 0;
      item.consumo_medio_km_l_sum += parseFloat(curr.consumo_medio_km_l) || 0;
      item.exceso_velocidad_pct_sum += parseFloat(curr.exceso_velocidad_pct) || 0;
      item.inercia_pct_sum += parseFloat(curr.inercia_pct) || 0;
      item.distancia_crucero_km_sum += parseFloat(curr.distancia_crucero_km) || 0;
      item.count += 1;
      return acc;
    }, {});

    let result = Object.values(grouped).map(item => {
      const count = item.count || 1;
      return {
        ...item,
        ralenti_pct: (item.ralenti_pct_sum || 0) / count,
        driver_support_pct: (item.driver_support_pct_sum || 0) / count,
        consumo_medio_km_l: (item.consumo_medio_km_l_sum || 0) / count,
        exceso_velocidad_pct: (item.exceso_velocidad_pct_sum || 0) / count,
        inercia_pct: (item.inercia_pct_sum || 0) / count,
        distancia_crucero_km: item.distancia_crucero_km_sum || 0, // totals keep as sum
        isSummary: true
      };
    });

    if (sortConfig.key !== null) {
      result.sort((a, b) => {
        const aValue = parseFloat(a[sortConfig.key]) || a[sortConfig.key] || 0;
        const bValue = parseFloat(b[sortConfig.key]) || b[sortConfig.key] || 0;
        return sortConfig.direction === 'asc' ? (aValue < bValue ? -1 : 1) : (aValue > bValue ? -1 : 1);
      });
    }

    return result;
  }, [chartBaseData, sortConfig]);

  const handleChartClick = (state) => {
    if (!state) return;

    // Priorizamos el payload del punto exacto si existe
    const payload = state.activePayload && state.activePayload[0]?.payload;

    if (chartView === 'general') {
      const bus = payload?.vehiculo || state.activeLabel;
      if (bus) {
        setSelectedBus(bus);
        setSelectedDate(null);
      }
    } else {
      if (payload) {
        setSelectedBus(payload.vehiculo);
        setSelectedDate(payload.fecha_reporte);
      } else if (state.activeLabel) {
        // Fallback para etiquetas del eje X en vista detallada
        const parts = state.activeLabel.split(' ');
        setSelectedBus(parts[0]);
        // Si la etiqueta tiene fecha, intentamos extraerla
        const datePart = state.activeLabel.match(/\((.*?)\)/);
        if (datePart && datePart[1]) {
          // Nota: esto depende del formato de la etiqueta, pero el payload es mejor
        }
      }
    }
  };

  const SortIcon = ({ columnKey }) => {
    if (sortConfig.key !== columnKey) return <TrendingUp size={10} className="opacity-20 ml-1 inline-block" />;
    return sortConfig.direction === 'asc'
      ? <TrendingUp size={10} className="ml-1 inline-block text-blue-500" />
      : <TrendingUp size={10} className="ml-1 inline-block text-blue-500 rotate-180" />;
  };

  const chartValueFormatter = (value, key) => {
    if (typeof value !== 'number') return value;
    if (key === 'distancia_km') return Math.round(value).toLocaleString();
    if (key?.includes('pct') || key?.includes('rendimiento') || key?.includes('litros') || key?.includes('km_l')) {
      return value.toFixed(1);
    }
    return value.toFixed(1);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[var(--card-bg)] p-4 rounded-2xl border border-[var(--border-color)] shadow-2xl backdrop-blur-xl">
          <p className="text-xs font-black mb-3 border-b border-[var(--border-color)] pb-2 uppercase tracking-widest text-[var(--text-primary)]">
            Unidad {label}
          </p>
          <div className="space-y-2">
            {payload.map((entry, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-tight">{entry.name}</span>
                </div>
                <span className="text-[11px] font-black text-[var(--text-primary)]">
                  {chartValueFormatter(entry.value, entry.dataKey)}
                  <span className="text-[9px] ml-1 opacity-50 font-bold">
                    {entry.dataKey === 'distancia_km' ? 'Km' :
                      entry.dataKey.includes('litros') ? 'L' :
                        entry.dataKey.includes('pct') ? '%' : ''}
                  </span>
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-2 border-t border-[var(--border-color)] text-[9px] font-black text-blue-500 uppercase tracking-widest">
            {payload[0]?.payload?.isSummary ? 'Resumen del Periodo' : `Fecha: ${payload[0]?.payload?.fecha_reporte}`}
          </div>
        </div>
      );
    }
    return null;
  };

  // Totales y promedios corregidos con los nombres reales de la API
  const totalKm = data.reduce((acc, curr) => acc + (parseFloat(curr.distancia_km) || 0), 0);
  const avgRendimiento = data.length > 0
    ? (data.reduce((acc, curr) => acc + (parseFloat(curr.consumo_medio_km_l) || 0), 0) / data.length).toFixed(2)
    : '0.00';
  const totalCombustible = data.reduce((acc, curr) => acc + (parseFloat(curr.consumo_diesel_total_litros) || 0), 0);
  const avgIdling = data.length > 0
    ? (data.reduce((acc, curr) => acc + (parseFloat(curr.ralenti_pct) || 0), 0) / data.length).toFixed(1)
    : '0.0';

  return (
    <div className="combustible-container">
      <div className="flex justify-between items-center mb-8">
        <PageTitle icon={Gauge} title="Telemetría Scania" subtitle="Monitoreo de alto rendimiento · Fleet Management" color="#D21312" />

        <form onSubmit={handleSearch} className="flex gap-3 items-center bg-[var(--card-bg)] p-1.5 rounded-2xl border border-[var(--border-color)] shadow-sm">
          <div className="flex items-center gap-1 bg-[var(--bg-secondary)] p-1 rounded-xl border border-transparent transition-all">
            <div 
              className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) { try { input.showPicker(); } catch (err) {} }
              }}
            >
              <Calendar size={14} className="text-[var(--text-secondary)]" style={{ pointerEvents: 'none' }} />
              <input
                type="date"
                className="bg-transparent text-[11px] font-bold border-none focus:ring-0 p-0 text-[var(--text-primary)] cursor-pointer"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
              />
            </div>
            <span className="text-[var(--border-color)] font-bold">/</span>
            <div 
              className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) { try { input.showPicker(); } catch (err) {} }
              }}
            >
              <Calendar size={14} className="text-[var(--text-secondary)]" style={{ pointerEvents: 'none' }} />
              <input
                type="date"
                className="bg-transparent text-[11px] font-bold border-none focus:ring-0 p-0 text-[var(--text-primary)] cursor-pointer"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="p-2.5 bg-[#D21312] text-white rounded-xl hover:opacity-90 transition shadow-lg shadow-red-500/20">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </form>

        <div className="flex items-center gap-3 bg-[var(--card-bg)] p-1.5 rounded-2xl border border-[var(--border-color)] shadow-sm">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 rounded-xl border border-amber-500/20">
            <Activity size={14} className="text-amber-600" />
            <span className="text-[10px] font-black text-amber-600 uppercase">Umbral Ralentí</span>
            <input
              type="number"
              min="0"
              max="100"
              value={ralentiThreshold}
              onChange={(e) => {
                const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                setRalentiThreshold(val);
              }}
              className="w-12 bg-transparent border-none p-0 text-[11px] font-black text-amber-700 focus:ring-0 text-center"
            />
            <span className="text-[10px] font-black text-amber-600">%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
        <ScaniaKPI
          title="Distancia Total" value={totalKm.toLocaleString()} unit="Km"
          icon={Map} color="#3b82f6" loading={loading} subtitle="RECORRIDO EN PERIODO"
          isDarkMode={isDarkMode}
        />
        <ScaniaKPI
          title="Consumo Total" value={totalCombustible.toFixed(1)} unit="L"
          icon={Fuel} color="#D21312" loading={loading} subtitle="COMBUSTIBLE CONSUMIDO"
          isDarkMode={isDarkMode}
        />
        <ScaniaKPI
          title="Rendimiento Promedio" value={avgRendimiento} unit="Km/L"
          icon={TrendingUp} color="#10b981" loading={loading} subtitle="PROMEDIO DE FLOTA"
          isDarkMode={isDarkMode}
        />
        <ScaniaKPI
          title="Ralentí Promedio" value={avgIdling} unit="%"
          icon={Activity} color="#f59e0b" loading={loading} subtitle="TIEMPO MOTOR INACTIVO"
          isDarkMode={isDarkMode}
        />
      </div>
      <div className="grid grid-cols-1 gap-8 mb-10">
        <div className="premium-card p-6 md:p-8">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Análisis Operativo de Flota Scania</h3>
              <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest mt-1">Selecciona las métricas que deseas visualizar en la comparativa de buses</p>
            </div>
            <div className="flex bg-[var(--bg-secondary)] p-1 rounded-xl border border-[var(--border-color)]">
              <button
                onClick={() => setChartView('general')}
                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${chartView === 'general' ? 'bg-[#D21312] text-white shadow-lg shadow-red-500/20' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                General
              </button>
              <button
                onClick={() => setChartView('detallado')}
                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${chartView === 'detallado' ? 'bg-[#D21312] text-white shadow-lg shadow-red-500/20' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
              >
                Por Fecha
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-10 bg-[var(--bg-secondary)] p-4 rounded-2xl border border-[var(--border-color)]">
            {metricsConfig.map(m => (
              <button
                key={m.key}
                onClick={() => toggleMetric(m.key)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-sm border ${activeMetrics.includes(m.key)
                  ? 'bg-[var(--card-bg)] border-blue-500 text-blue-500 ring-2 ring-blue-500/10'
                  : 'bg-transparent border-[var(--border-color)] text-[var(--text-secondary)] opacity-60 hover:opacity-100 hover:bg-[var(--card-bg)]'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                  {m.name}
                </div>
              </button>
            ))}
          </div>

          <div style={{ height: '550px', cursor: 'pointer' }}>
            {loading ? (
              <div className="w-full h-full flex items-center justify-center bg-[var(--bg-secondary)] rounded-2xl">
                <Loader2 size={32} className="animate-spin text-red-500" />
              </div>
            ) : (chartView === 'general' ? summarizedData.length > 0 : sortedData.length > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartView === 'general' ? summarizedData : chartBaseData}
                  margin={{ top: 20, right: 30, left: 10, bottom: 80 }}
                  onClick={handleChartClick}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.3} />
                  <XAxis
                    dataKey={chartView === 'general' ? "vehiculo" : "chartId"}
                    axisLine={false}
                    tickLine={false}
                    tick={(props) => {
                      const { x, y, payload } = props;
                      if (x === undefined || y === undefined || isNaN(x) || isNaN(y)) return null;
                      const dataList = chartView === 'general' ? summarizedData : chartBaseData;
                      const item = dataList[payload.index];
                      return (
                        <g
                          transform={`translate(${x},${y})`}
                          className="cursor-pointer"
                          style={{ cursor: 'pointer' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item && item.vehiculo) {
                              setSelectedBus(item.vehiculo);
                            }
                          }}
                        >
                          <text
                            x={0} y={0} dy={16}
                            textAnchor="end"
                            fill="var(--text-secondary)"
                            fontSize={10}
                            fontWeight={800}
                            transform="rotate(-90)"
                            className="hover:fill-[var(--text-primary)] transition-colors"
                          >
                            {chartView === 'general' ? payload.value : `${item?.vehiculo} (${item?.fecha_reporte?.split('-').slice(1).join('/')})`}
                          </text>
                        </g>
                      );
                    }}
                    interval={0}
                    height={100}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }}
                    label={{ value: 'Volumen', angle: -90, position: 'insideLeft', style: { fontSize: '10px', fontWeight: 800, fill: 'var(--text-secondary)' } }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#d21312', fontSize: 10, fontWeight: 700 }}
                    label={{ value: 'Desempeño % / Efic', angle: 90, position: 'insideRight', style: { fontSize: '10px', fontWeight: 800, fill: '#d21312' } }}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--bg-secondary)', opacity: 0.4 }} />
                  <Legend verticalAlign="top" align="center" iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', paddingBottom: '20px' }} />

                  {metricsConfig.filter(m => activeMetrics.includes(m.key)).map(m => (
                    m.type === 'bar' ? (
                      <Bar
                        key={m.key}
                        yAxisId={m.axis}
                        dataKey={m.key}
                        name={m.name}
                        fill={m.color}
                        barSize={m.key === 'distancia_km' ? 25 : 15}
                        radius={[4, 4, 0, 0]}
                        cursor="pointer"
                        onClick={(data) => {
                          if (data) {
                            setSelectedBus(data.vehiculo);
                            if (chartView === 'detallado') setSelectedDate(data.fecha_reporte);
                          }
                        }}
                        label={{
                          position: 'top',
                          fontSize: 8,
                          fontWeight: 800,
                          fill: m.color,
                          formatter: (val) => chartValueFormatter(val, m.key)
                        }}
                      />
                    ) : (
                      <Line
                        key={m.key}
                        yAxisId={m.axis}
                        type="monotone"
                        dataKey={m.key}
                        name={m.name}
                        stroke={m.color}
                        strokeWidth={4}
                        strokeDasharray={m.dash}
                        dot={{ r: 5, fill: m.color, strokeWidth: 2, stroke: '#fff', cursor: 'pointer' }}
                        activeDot={{ r: 8, cursor: 'pointer' }}
                        cursor="pointer"
                        onClick={(data) => {
                          if (data && data.payload) {
                            setSelectedBus(data.payload.vehiculo);
                            if (chartView === 'detallado') setSelectedDate(data.payload.fecha_reporte);
                          }
                        }}
                        label={{
                          position: 'top',
                          fontSize: 9,
                          fontWeight: 900,
                          fill: m.color,
                          formatter: (val) => chartValueFormatter(val, m.key)
                        }}
                      />
                    )
                  ))}
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-4 bg-gray-50/50 rounded-2xl">
                <Info size={40} />
                <p className="font-bold text-sm uppercase tracking-widest">No hay datos para graficar en este rango</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div id="reporte-detallado" className="premium-card overflow-hidden">
        <div className="p-6 md:p-8 border-b border-[var(--border-color)] flex justify-between items-center bg-[var(--card-bg)] sticky left-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: '#D21312' }}></div>
            <h3 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-[0.2em]">Reporte Detallado de Telemetría</h3>
            {selectedBus && (
              <div className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-lg animate-pulse">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">
                  Filtrando: Unidad {selectedBus} {selectedDate ? `(${selectedDate})` : '(Periodo Completo)'}
                </span>
                <button
                  onClick={() => {
                    setSelectedBus(null);
                    setSelectedDate(null);
                  }}
                  className="ml-2 p-0.5 hover:bg-blue-500 hover:text-white rounded-md transition-colors"
                >
                  <X size={10} />
                </button>
              </div>
            )}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar por vehículo..."
              className="pl-10 pr-4 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-xs w-64 focus:border-red-500 outline-none transition-all text-[var(--text-primary)]"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto overflow-y-hidden custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[1400px]">
            <thead>
              <tr className="bg-[var(--bg-secondary)]/50 backdrop-blur-md">
                <th
                  onClick={() => requestSort('vehiculo')}
                  className="pl-10 pr-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest sticky left-0 bg-[var(--bg-secondary)] z-20 shadow-[2px_0_5px_rgba(0,0,0,0.02)] cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  <div className="flex items-center gap-1">
                    Vehículo <SortIcon columnKey="vehiculo" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('distancia_km')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  <div className="flex items-center gap-1">
                    Distancia (Km) <SortIcon columnKey="distancia_km" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('consumo_diesel_total_litros')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  <div className="flex items-center gap-1">
                    Consumo Total (L) <SortIcon columnKey="consumo_diesel_total_litros" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('consumo_medio_km_l')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-[#10b981] cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="flex items-center gap-1">
                    Rendimiento (Km/L) <SortIcon columnKey="consumo_medio_km_l" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('ralenti_pct')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-amber-600 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="flex items-center gap-1">
                    Ralentí (%) <SortIcon columnKey="ralenti_pct" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('consumo_diesel_ralenti_litros')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-[var(--text-secondary)] cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  <div className="flex items-center gap-1">
                    Consumo Ralentí (L) <SortIcon columnKey="consumo_diesel_ralenti_litros" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('exceso_velocidad_pct')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-red-600 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="flex items-center gap-1">
                    Exceso Vel (%) <SortIcon columnKey="exceso_velocidad_pct" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('inercia_pct')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-blue-600 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="flex items-center gap-1">
                    Inercia (%) <SortIcon columnKey="inercia_pct" />
                  </div>
                </th>
                <th
                  onClick={() => requestSort('distancia_crucero_km')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-[var(--text-primary)] cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <div className="flex items-center gap-1">
                    Crucero (Km) <SortIcon columnKey="distancia_crucero_km" />
                  </div>
                </th>
                <th className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest">Eventos Bruscos</th>
                <th
                  onClick={() => requestSort('driver_support_pct')}
                  className="px-6 py-5 text-[10px] font-black uppercase text-[var(--text-secondary)] tracking-widest text-center cursor-pointer hover:text-[var(--text-primary)] transition-colors"
                >
                  <div className="flex items-center justify-center gap-1">
                    Score <SortIcon columnKey="driver_support_pct" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]/10">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan="11" className="px-6 py-6"><div className="h-4 bg-gray-100 animate-pulse rounded w-full" /></td></tr>
                ))
              ) : sortedData.length > 0 ? (
                sortedData.map((item, i) => (
                  <tr key={i} className="hover-row transition-all duration-300 group border-b border-[var(--border-color)]/5 last:border-none">
                    <td className="pl-10 pr-6 py-5 sticky left-0 bg-[var(--card-bg)] group-hover:bg-[var(--bg-secondary)] transition-colors z-10 shadow-[8px_0_20px_-10px_rgba(0,0,0,0.2)]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform" style={{ color: '#D21312' }}>
                          <Bus size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-black text-[var(--text-primary)]">Unidad {item.vehiculo}</p>
                          <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-tighter">{item.fecha_reporte || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-bold text-sm text-[var(--text-secondary)]">
                      <span className="text-[var(--text-primary)]">{(parseFloat(item.distancia_km) || 0).toLocaleString()}</span>
                      <span className="text-[9px] ml-1 text-[var(--text-secondary)]/40 font-black">KM</span>
                    </td>
                    <td className="px-6 py-5 font-bold text-sm text-[var(--text-secondary)]">
                      <span className="text-[var(--text-primary)]">{(parseFloat(item.consumo_diesel_total_litros) || 0).toFixed(1)}</span>
                      <span className="text-[9px] ml-1 text-[var(--text-secondary)]/40 font-black">L</span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 font-black text-xs">
                        {parseFloat(item.consumo_medio_km_l || 0).toFixed(2)} Km/L
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-black ${item.ralenti_pct > ralentiThreshold ? 'text-red-500' : 'text-emerald-500'}`}>{item.ralenti_pct?.toFixed(1) || 0}%</span>
                        <div className="w-12 h-1.5 bg-[var(--bg-secondary)] rounded-full overflow-hidden">
                          <div className={`h-full transition-all ${item.ralenti_pct > ralentiThreshold ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(item.ralenti_pct || 0, 100)}%` }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-bold text-xs text-[var(--text-secondary)]/60">
                      {(parseFloat(item.consumo_diesel_ralenti_litros) || 0).toFixed(1)} <span className="text-[9px] opacity-40">L</span>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`text-xs font-black ${item.exceso_velocidad_pct > 5 ? 'text-red-500' : 'text-[var(--text-secondary)]'}`}>{item.exceso_velocidad_pct?.toFixed(1) || 0}%</span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-xs font-bold text-blue-500 bg-blue-500/10 px-2 py-1 rounded-lg">{item.inercia_pct?.toFixed(1) || 0}%</span>
                    </td>
                    <td className="px-6 py-5 font-bold text-xs text-[var(--text-secondary)]/70">{(parseFloat(item.distancia_crucero_km) || 0).toFixed(1)} <span className="text-[9px]">Km</span></td>
                    <td className="px-6 py-5">
                      <div className="flex gap-2">
                        <span title="Aceleraciones Fuertes" className={`p-1.5 rounded-lg text-[10px] font-black ${item.acel_fuerte_100 > 0 ? 'bg-orange-500/10 text-orange-500' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]/30'}`}>A: {item.acel_fuerte_100 || 0}</span>
                        <span title="Frenados Fuertes" className={`p-1.5 rounded-lg text-[10px] font-black ${item.aplic_fuertes_freno_100 > 0 ? 'bg-red-500/10 text-red-500' : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]/30'}`}>F: {item.aplic_fuertes_freno_100 || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex justify-center">
                        <div className={`w-10 h-10 rounded-full border-4 flex items-center justify-center font-black text-[10px] ${(item.driver_support_pct || 0) > 80 ? 'border-emerald-500 text-emerald-500' :
                          (item.driver_support_pct || 0) > 60 ? 'border-amber-500 text-amber-500' :
                            'border-red-500 text-red-500'
                          }`}>
                          {item.driver_support_pct || 0}%
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="11" className="px-6 py-20 text-center text-gray-400 font-bold uppercase tracking-widest">No se encontraron datos de Scania</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default CombustibleScania;
