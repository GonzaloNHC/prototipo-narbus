import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Legend
} from 'recharts';
import { 
  Bus, MapPin, User, Fuel, AlertCircle, ChevronLeft, Calendar, Search, Loader2, Info, Route, 
  Activity, Target, TrendingUp, Clock, Shield, Award 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBusReport, getScaniaReport } from '../services/combustibleService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';
import './Combustible.css';

const StatCardDetail = ({ title, value, unit, subtitle, icon: Icon, color, loading }) => (
  <motion.div 
    whileHover={{ scale: 1.02 }} 
    className={`chart-card bg-[var(--card-bg)] border-l-4`}
    style={{ borderLeftColor: color }}
  >
    <div className="flex justify-between items-start mb-4">
      <div className="flex-1">
        <p className="text-sm font-bold text-gray-400 uppercase tracking-tighter">{title}</p>
        {loading ? (
          <div className="h-9 w-24 bg-gray-100 animate-pulse rounded mt-1" />
        ) : (
          <h3 className="text-3xl font-extrabold mt-1" style={{ color: color }}>
            {value} <span className="text-sm font-normal text-gray-400">{unit}</span>
          </h3>
        )}
      </div>
      <div className="p-2 rounded-lg" style={{ backgroundColor: `${color}15`, color: color }}>
        <Icon size={20} />
      </div>
    </div>
    <p className="text-xs font-semibold text-gray-400 uppercase">{subtitle}</p>
  </motion.div>
);

const MAX_VALID_RENDIMIENTO = 8;
const MIN_VALID_RENDIMIENTO = 0.3;

const getRendimiento = (km, litros) => {
  const kmValue = Number(km) || 0;
  const litrosValue = Number(litros) || 0;
  return litrosValue > 0 ? kmValue / litrosValue : 0;
};

const isValidRendimiento = (rendimiento) => (
  rendimiento >= MIN_VALID_RENDIMIENTO && rendimiento <= MAX_VALID_RENDIMIENTO
);

const formatRendimiento = (rendimiento) => {
  const value = Number(rendimiento) || 0;
  return isValidRendimiento(value) ? value.toFixed(2) : 'Revisar';
};

const toDateOnly = (value) => String(value || '').split('T')[0];

const formatScaniaRendimiento = (rendimiento) => {
  const value = Number(rendimiento);
  return Number.isFinite(value) && value > 0 ? value.toFixed(2) : '-';
};

const buildScaniaRendimientoByDate = (rows = []) => {
  const buckets = {};

  rows.forEach((row) => {
    const date = toDateOnly(row.fecha_reporte || row.fecha || row.fecha_hora_reporte);
    if (!date) return;

    if (!buckets[date]) {
      buckets[date] = { km: 0, litros: 0, sumRendimiento: 0, countRendimiento: 0 };
    }

    const km = Number(row.distancia_km) || 0;
    const litros = Number(row.consumo_diesel_total_litros) || 0;
    const rendimiento = Number(row.consumo_medio_km_l) || 0;

    buckets[date].km += km;
    buckets[date].litros += litros;
    if (rendimiento > 0) {
      buckets[date].sumRendimiento += rendimiento;
      buckets[date].countRendimiento += 1;
    }
  });

  return Object.fromEntries(
    Object.entries(buckets).map(([date, bucket]) => {
      const rendimiento = bucket.litros > 0
        ? bucket.km / bucket.litros
        : bucket.sumRendimiento / (bucket.countRendimiento || 1);
      return [date, rendimiento];
    })
  );
};

const CombustibleBusDetalle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const startParam = queryParams.get('start');
  const endParam = queryParams.get('end');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const { start, end } = getLastWeekDateRange();
  const [startDate, setStartDate] = useState(startParam || start);
  const [endDate, setEndDate] = useState(endParam || end);
  const [sortConfig, setSortConfig] = useState({ key: 'fecha_hora_carga', direction: 'desc' });

  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [response, scaniaResponse] = await Promise.all([
        getBusReport(id, startDate, endDate),
        getScaniaReport(id, startDate, endDate)
      ]);
      const scaniaByDate = buildScaniaRendimientoByDate(scaniaResponse?.data || []);
      
      // SanitizaciÃ³n y Mapeo: Adaptamos la API a los nombres que usa tu Front
      if (response) {
        const cleanResponse = {
          ...response,
          total_litros: parseFloat(response.total_litros) || 0,
          total_km: parseFloat(response.total_km) || 0,
          rendimiento_promedio: 0
        };
        cleanResponse.rendimiento_promedio = getRendimiento(cleanResponse.total_km, cleanResponse.total_litros);

        if (cleanResponse.detalles) {
          cleanResponse.detalles = cleanResponse.detalles.map(d => {
            const firstTrip = d.viajes && d.viajes.length > 0 ? d.viajes[0] : null;
            
            const litrosVal = parseFloat(d.litros_cargados) || 0;
            const kmVal = parseFloat(d.km_recorridos) || 0;
            
            // CÃLCULO REAL
            const realCalc = getRendimiento(kmVal, litrosVal);
            
            return {
              ...d,
              id_carga: d.id_carga,
              fecha: d.fecha_hora_carga ? new Date(d.fecha_hora_carga).toLocaleDateString('es-CL') : 'S/F',
              litros_dia: litrosVal,
              km_dia: kmVal,
              rendimiento_dia: realCalc,
              rendimiento_scania: scaniaByDate[toDateOnly(d.fecha_hora_carga)] || null,
              rutas_dia: d.rutas_realizadas?.trim() || 'Sin ruta registrada',
              conductor1_nombre: firstTrip?.conductor1?.trim() || 'No asignado',
              conductor2_nombre: firstTrip?.conductor2?.trim() || '',
              auxiliar_nombre: firstTrip?.auxiliar1?.trim() || '',
              // Campos para grÃ¡fico y tabla (Solo Real)
              real: Number(realCalc.toFixed(2)),
              rendimiento_valido: isValidRendimiento(realCalc),
              litros: litrosVal,
              km: kmVal,
              odometro: parseFloat(d.odometro) || 0,
            };
          });

          cleanResponse.avgReal = cleanResponse.rendimiento_promedio;
        }
        setData(cleanResponse);
      }
    } catch (err) {
      setError(`Error al cargar reporte del bus ${id}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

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

  const handleSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const sortedDetalles = React.useMemo(() => {
    if (!data?.detalles) return [];
    const sorted = [...data.detalles];
    sorted.sort((a, b) => {
      let valA = a[sortConfig.key];
      let valB = b[sortConfig.key];
      
      if (sortConfig.key === 'fecha_hora_carga') {
        valA = new Date(valA).getTime();
        valB = new Date(valB).getTime();
      } else if (sortConfig.key === 'rendimiento_scania') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
      }

      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [data, sortConfig]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData();
  };

  const chartData = data?.detalles?.filter(d => d.rendimiento_valido).map(d => ({
    ...d,
    name: d.fecha?.split('-').reverse().slice(0, 2).join('/') || '',
    // Capping values for better chart scaling
    real_chart: d.real > 12 ? 12 : d.real,
    // Original values for Tooltip
    rendimiento: d.real,
    litros: d.litros
  })).reverse() || [];

  const handleChartClick = (state) => {
    if (state && state.activePayload && state.activePayload.length > 0) {
      setSelectedEvent(state.activePayload[0].payload);
    }
  };

  return (
    <div className="combustible-container">
      <div className="flex justify-between items-center mb-6">
        <button 
          onClick={() => {
            const from = location.state?.from || '/operaciones/flota';
            navigate(`${from}?start=${startDate}&end=${endDate}`);
          }}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition font-medium"
        >
          <ChevronLeft size={20} />
          Volver a la flota
        </button>
        
        <form onSubmit={handleSearch} className="flex gap-1 items-center bg-[var(--card-bg)] p-1.5 rounded-xl border border-[var(--border-color)] shadow-sm">
          <div 
            className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              if (input) { try { input.showPicker(); } catch (err) {} }
            }}
          >
            <Calendar size={16} className="text-[var(--text-secondary)]" style={{ pointerEvents: 'none' }} />
            <input 
              type="date" 
              className="text-sm border-none focus:ring-0 p-1 bg-transparent text-[var(--text-primary)] cursor-pointer" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <span className="text-[var(--text-secondary)] opacity-30">-</span>
          <div 
            className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              if (input) { try { input.showPicker(); } catch (err) {} }
            }}
          >
            <Calendar size={16} className="text-[var(--text-secondary)]" style={{ pointerEvents: 'none' }} />
            <input 
              type="date" 
              className="text-sm border-none focus:ring-0 p-1 bg-transparent text-[var(--text-primary)] cursor-pointer" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <button type="submit" className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </form>
      </div>

      <div className="dashboard-header mb-8">
        <PageTitle icon={Bus} title={`Desglose Operativo - Bus ${id}`} subtitle="Análisis detallado de eficiencia por unidad" color="#3b82f6" />
        <div className="flex items-center gap-2 text-[var(--text-secondary)] mt-2 ml-[5rem]">
          {data?.patente && (
            <>
              <span className="w-1 h-1 bg-[var(--border-color)] rounded-full"></span>
              <span className="font-bold text-[var(--text-primary)] uppercase">{data.patente}</span>
            </>
          )}
        </div>
      </div>


      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCardDetail 
          title="Rendimiento Real Promedio" 
          value={formatRendimiento(data?.rendimiento_promedio)} 
          unit={isValidRendimiento(data?.rendimiento_promedio || 0) ? 'Km/L' : ''}
          subtitle="RENDIMIENTO EN PERIODO"
          icon={Bus} 
          color="#005ea4"
          loading={loading}
        />
        <StatCardDetail 
          title="Total Litros" 
          value={data?.total_litros?.toLocaleString() || '0'} 
          unit="Lts"
          subtitle="CONSUMO ACUMULADO"
          icon={Fuel} 
          color="#00a45e"
          loading={loading}
        />
        <StatCardDetail 
          title="Kilometros Totales" 
          value={data?.total_km?.toLocaleString() || '0'} 
          unit="Km"
          subtitle="RECORRIDO TOTAL"
          icon={MapPin} 
          color="#8b5cf6"
          loading={loading}
        />
      </div>

      {/* GrÃ¡fico de EvoluciÃ³n Temporal */}
      <div className="grid grid-cols-1 gap-8 mb-10">
        <div className="chart-card p-8">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Evolución de Rendimiento Real</h3>
              <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest mt-1">Haga clic en un punto o en la tabla para ver el desglose detallado</p>
            </div>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-600" />
                <span className="text-[10px] font-black text-gray-500 uppercase">Rendimiento Real (Km/L)</span>
              </div>
            </div>
          </div>
          
          <div style={{ height: '400px' }}>
            {loading ? (
              <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-2xl">
                <Loader2 size={32} className="animate-spin text-blue-500" />
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} onClick={handleChartClick} style={{ cursor: 'pointer' }}>
                  <defs>
                    <linearGradient id="colorReal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="fecha" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                    labelStyle={{ fontWeight: 800, color: '#1e293b', marginBottom: '4px', fontSize: '12px' }}
                  />
                  <Area 
                    name="Real (Km/L)" 
                    type="monotone" 
                    dataKey="real_chart" 
                    stroke="#3b82f6" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorReal)"
                    connectNulls={true}
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                    activeDot={{ r: 6, strokeWidth: 0, onClick: (e, payload) => setSelectedEvent(payload.payload) }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                <p className="font-bold text-sm">Sin datos suficientes para este perÃ­odo</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="chart-card">
        <h3 className="text-lg font-bold mb-6">Detalle Diario Completo</h3>
        <p className="text-xs text-gray-400 mb-4 uppercase font-bold tracking-widest">Haga clic en una fila para ver el desglose operativo</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100">
                <th 
                  onClick={() => handleSort('fecha_hora_carga')}
                  className="pb-4 font-bold text-xs uppercase text-gray-400 cursor-pointer hover:text-blue-600 transition"
                >
                  Fecha {sortConfig.key === 'fecha_hora_carga' && (sortConfig.direction === 'asc' ? 'â†‘' : 'â†“')}
                </th>
                <th className="pb-4 font-bold text-xs uppercase text-gray-400">Ruta</th>
                <th className="pb-4 font-bold text-xs uppercase text-gray-400">Personal</th>
                <th 
                  onClick={() => handleSort('litros_dia')}
                  className="pb-4 font-bold text-xs uppercase text-gray-400 text-right cursor-pointer hover:text-blue-600 transition"
                >
                  Lts {sortConfig.key === 'litros_dia' && (sortConfig.direction === 'asc' ? 'â†‘' : 'â†“')}
                </th>
                <th 
                  onClick={() => handleSort('km_dia')}
                  className="pb-4 font-bold text-xs uppercase text-gray-400 text-right cursor-pointer hover:text-blue-600 transition"
                >
                  Km {sortConfig.key === 'km_dia' && (sortConfig.direction === 'asc' ? 'â†‘' : 'â†“')}
                </th>
                <th 
                  onClick={() => handleSort('odometro')}
                  className="pb-4 font-bold text-xs uppercase text-gray-400 text-right cursor-pointer hover:text-blue-600 transition"
                >
                  Odómetro {sortConfig.key === 'odometro' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th 
                  onClick={() => handleSort('rendimiento_dia')}
                  className="pb-4 font-bold text-xs uppercase text-gray-400 text-right cursor-pointer hover:text-blue-600 transition"
                >
                  Km/L {sortConfig.key === 'rendimiento_dia' && (sortConfig.direction === 'asc' ? 'â†‘' : 'â†“')}
                </th>
                <th 
                  onClick={() => handleSort('rendimiento_scania')}
                  className="pb-4 font-bold text-xs uppercase text-gray-400 text-right cursor-pointer hover:text-blue-600 transition"
                >
                  Scania Km/L {sortConfig.key === 'rendimiento_scania' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {!loading && sortedDetalles.map((detail, i) => (
                <tr 
                  key={detail.id_carga || i} 
                  className="hover-row transition cursor-pointer group"
                  onClick={() => setSelectedEvent(detail)}
                >
                  <td className="py-4 text-sm font-medium text-gray-600">{detail.fecha}</td>
                  <td className="py-4 text-sm text-gray-500 max-w-[200px] truncate" title={detail.rutas_dia}>{detail.rutas_dia || '-'}</td>
                  <td className="py-4">
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-gray-700 truncate max-w-[150px]">{detail.conductor1_nombre}</span>
                      <span className="text-[10px] text-gray-400 truncate max-w-[150px]">{detail.conductor2_nombre}</span>
                    </div>
                  </td>
                  <td className="py-4 text-sm text-right text-gray-600">{detail.litros_dia}</td>
                  <td className="py-4 text-sm text-right text-gray-600">{detail.km_dia || '-'}</td>
                  <td className="py-4 text-sm text-right text-gray-500">{detail.odometro ? detail.odometro.toLocaleString('es-CL') : '—'} Km</td>
                  <td className={`py-4 text-sm text-right font-bold ${detail.rendimiento_valido ? 'text-blue-600 group-hover:text-blue-700' : 'text-red-500'}`}>
                    {detail.rendimiento_valido ? detail.rendimiento_dia?.toFixed(2) : 'Revisar'}
                  </td>
                  <td className="py-4 text-sm text-right font-bold text-emerald-700">
                    {formatScaniaRendimiento(detail.rendimiento_scania)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && (!data?.detalles || data.detalles.length === 0) && (
            <div className="py-12 text-center text-gray-400">No hay detalles disponibles para este bus en el rango de fechas.</div>
          )}
        </div>
      </div>

      {/* Dynamic Breakdown Section (Desglose de OperaciÃ³n) */}
      <AnimatePresence mode="wait">
        {selectedEvent ? (
          <motion.div 
            key={selectedEvent.id_carga}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            className="chart-card overflow-hidden border border-[var(--border-color)] shadow-xl bg-[var(--card-bg)] mt-8"
          >
            {/* Detail Header */}
            <div className="p-8 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Desglose de Operación del Registro</h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Carga realizada el {selectedEvent.fecha}</p>
              </div>
              <button 
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:bg-black/5 text-[var(--text-secondary)] transition-all text-[10px] font-black uppercase tracking-widest"
              >
                Cerrar Detalle
              </button>
            </div>

            <div className="p-8">
              {/* Statistics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                <div className="p-5 rounded-2xl bg-blue-50 border border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/30 text-blue-900 dark:text-blue-200">
                  <p className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1 text-center">Rendimiento Real</p>
                  <p className="text-2xl font-black text-blue-900 dark:text-blue-100 text-center">
                    {selectedEvent.rendimiento_valido ? selectedEvent.real.toFixed(2) : 'Revisar'}
                    {selectedEvent.rendimiento_valido && <span className="text-xs font-bold opacity-50"> Km/L</span>}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-orange-50 border border-orange-100 dark:bg-orange-950/20 dark:border-orange-900/30 text-orange-900 dark:text-orange-200">
                  <p className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-1 text-center">Litros Consumidos</p>
                  <p className="text-2xl font-black text-orange-900 dark:text-orange-100 text-center">{selectedEvent.litros.toFixed(1)} <span className="text-xs font-bold opacity-50">L</span></p>
                </div>
                <div className="p-5 rounded-2xl bg-purple-50 border border-purple-100 dark:bg-purple-950/20 dark:border-purple-900/30 text-purple-900 dark:text-purple-200">
                  <p className="text-[10px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest mb-1 text-center">Odómetro de Carga</p>
                  <p className="text-2xl font-black text-purple-900 dark:text-purple-100 text-center">
                    {selectedEvent.odometro ? selectedEvent.odometro.toLocaleString('es-CL') : '—'}
                    {selectedEvent.odometro && <span className="text-xs font-bold opacity-50"> Km</span>}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-emerald-600/10 border border-emerald-500/20 flex flex-col items-center justify-center">
                  <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Estado</p>
                  {(() => {
                    const isInvalid = !selectedEvent.rendimiento_valido;
                    const isOptimal = selectedEvent.real > 3;
                    return (
                      <span className={`px-4 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest ${
                        isInvalid ? 'bg-red-500 text-white' : (isOptimal ? 'bg-green-500 text-white' : 'bg-orange-500 text-white')
                      }`}>
                        {isInvalid ? 'Revisar dato' : (isOptimal ? 'Eficiente' : 'Alerta')}
                      </span>
                    );
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Routes Section */}
                <div>
                  <div className="flex items-center gap-2 mb-6 border-l-4 border-blue-600 pl-4">
                    <MapPin size={18} className="text-blue-500" />
                    <h4 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-widest">Rutas Realizadas</h4>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {selectedEvent.rutas_dia?.split(/[,;]+/).map((ruta, idx) => (
                      <div key={idx} className="px-5 py-3 rounded-2xl bg-gray-50 border border-gray-100 dark:bg-slate-900/50 dark:border-slate-800 text-[12px] font-bold text-gray-700 dark:text-slate-300 flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.2)]" />
                        {ruta.trim()}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Trips List */}
                <div>
                  <div className="flex items-center gap-2 mb-6 border-l-4 border-purple-600 pl-4">
                    <Activity size={18} className="text-purple-500" />
                    <h4 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-widest">Historial de Viajes</h4>
                  </div>
                  <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {selectedEvent.viajes && selectedEvent.viajes.length > 0 ? (
                      selectedEvent.viajes.map((viaje, idx) => (
                        <div key={idx} className="p-5 rounded-2xl bg-gray-50 border border-gray-100 dark:bg-slate-900/50 dark:border-slate-800 hover:border-blue-500/40 transition-all group relative overflow-hidden">
                          <div className="flex justify-between items-start mb-5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600">
                                <Clock size={16} />
                              </div>
                              <div>
                                 <span className="text-lg font-black text-[var(--text-primary)]">{viaje.distancia_ruta || 0} <span className="text-xs font-bold opacity-40">Km</span></span>
                                 <p className="text-[10px] font-medium text-gray-500 uppercase tracking-tighter">
                                   {viaje.ruta || 'Ruta no especificada'} 
                                   {viaje.fecha_hora_salida && ` • ${new Date(viaje.fecha_hora_salida).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} hrs`}
                                 </p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-secondary)]">
                                <User size={14} />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[10px] text-blue-600 font-black uppercase tracking-tighter">Conductor</span>
                                <span className="text-[12px] text-gray-800 font-bold">{viaje.conductor1 || 'No asignado'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-12 text-center bg-gray-50 rounded-3xl border-2 border-dashed border-gray-100">
                        <p className="text-sm font-bold text-gray-500">No hay registros de viajes detallados.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="placeholder"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="chart-card p-16 flex flex-col items-center justify-center text-gray-500 bg-gray-50 border-2 border-dashed border-gray-100 rounded-3xl group hover:border-blue-500/20 transition-all mt-8"
          >
            <h4 className="text-xl font-black text-gray-400 tracking-tight mb-2">Monitor de Auditoria Operativa</h4>
            <p className="text-sm font-medium text-gray-500 max-w-sm text-center">Seleccione un registro para realizar el desglose detallado de esa jornada.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CombustibleBusDetalle;
