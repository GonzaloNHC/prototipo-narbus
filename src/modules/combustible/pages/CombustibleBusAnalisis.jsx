import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import { 
  Bus, MapPin, Fuel, ChevronLeft, Calendar, Search, Loader2, Info, TrendingUp, Target, Activity, 
  X, Clock, User, Award, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBusReport } from '../services/combustibleService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';
import './Combustible.css';

const StatCardAnalisis = ({ title, value, unit, subtitle, icon: Icon, color, loading, trend }) => (
  <motion.div 
    whileHover={{ y: -5 }} 
    className="chart-card relative overflow-hidden"
    style={{ borderTop: `4px solid ${color}` }}
  >
    <div className="flex justify-between items-start">
      <div>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{title}</p>
        {loading ? (
          <div className="h-8 w-24 bg-gray-100 animate-pulse rounded" />
        ) : (
          <div className="flex items-baseline gap-1">
            <h3 className="text-2xl font-black text-gray-800">{value}</h3>
            <span className="text-[10px] font-bold text-gray-400">{unit}</span>
          </div>
        )}
      </div>
      <div className="p-2.5 rounded-xl" style={{ backgroundColor: `${color}10`, color: color }}>
        <Icon size={18} />
      </div>
    </div>
    {trend && !loading && (
      <div className="mt-4 flex items-center gap-2">
        <div className={`text-[10px] font-bold flex items-center gap-0.5 ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>
          {trend > 0 ? '+' : ''}{trend}%
        </div>
        <span className="text-[9px] text-gray-400 font-medium uppercase">{subtitle}</span>
      </div>
    )}
  </motion.div>
);

const CombustibleBusAnalisis = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const { start, end } = getLastWeekDateRange();
  const [startDate, setStartDate] = useState(queryParams.get('start') || start);
  const [endDate, setEndDate] = useState(queryParams.get('end') || end);

  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const response = await getBusReport(id, startDate, endDate);
      if (response) {
        const cleanResponse = {
          ...response,
          detalles: (response.detalles || []).map(d => ({
            ...d,
            fecha: d.fecha_hora_carga ? new Date(d.fecha_hora_carga).toLocaleDateString('es-CL') : 'S/F',
            real: parseFloat(d.rendimiento_real || d.rendimiento) || 0,
            ideal: parseFloat(d.rendimiento_ideal) || 0,
            litros: parseFloat(d.litros_cargados) || 0,
            km: parseFloat(d.km_recorridos) || 0,
          })).reverse()
        };
        
        // Calcular promedios globales reales vs ideales
        const totalReal = cleanResponse.detalles.reduce((acc, curr) => acc + curr.real, 0);
        const totalIdeal = cleanResponse.detalles.reduce((acc, curr) => acc + curr.ideal, 0);
        const count = cleanResponse.detalles.length || 1;
        
        cleanResponse.avgReal = totalReal / count;
        cleanResponse.avgIdeal = totalIdeal / count;
        cleanResponse.eficienciaGlobal = totalIdeal > 0 ? (totalReal / totalIdeal) * 100 : 0;
        
        setData(cleanResponse);
        setSelectedEvent(null); // Reset detail on new search
      }
    } catch (err) {
      setError(`Error al cargar análisis del bus ${id}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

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

  const handleSearch = (e) => { e.preventDefault(); fetchData(); };

  const handleChartClick = (state) => {
    if (state && state.activePayload && state.activePayload.length > 0) {
      setSelectedEvent(state.activePayload[0].payload);
      // Smooth scroll to details
      const detailEl = document.getElementById('selected-event-detail');
      if (detailEl) detailEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const chartData = data?.detalles || [];

  return (
    <div className="combustible-container">
      {/* Header & Navigation */}
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={() => navigate('/combustible')}
          className="group flex items-center gap-2 text-gray-400 hover:text-blue-600 transition-all font-bold text-xs uppercase tracking-widest"
        >
          <div className="p-2 rounded-lg bg-gray-50 group-hover:bg-blue-50 transition-colors">
            <ChevronLeft size={16} />
          </div>
          Volver al Dashboard
        </button>
        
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
              <input type="date" className="bg-transparent text-[11px] font-bold border-none focus:ring-0 p-0 text-[var(--text-primary)] cursor-pointer" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <span className="text-[var(--text-secondary)] opacity-30 font-bold">/</span>
            <div 
              className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) { try { input.showPicker(); } catch (err) {} }
              }}
            >
              <Calendar size={14} className="text-[var(--text-secondary)]" style={{ pointerEvents: 'none' }} />
              <input type="date" className="bg-transparent text-[11px] font-bold border-none focus:ring-0 p-0 text-[var(--text-primary)] cursor-pointer" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-200">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </form>
      </div>

      {/* Main Title */}
      <div className="mb-10">
        <PageTitle icon={Bus} title={`Análisis de Eficiencia - Bus ${id}`} subtitle="Contraste de rendimiento real vs. ideal" color="#3b82f6" />
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
        <StatCardAnalisis 
          title="Rendimiento Real" value={data?.avgReal?.toFixed(2) || '0.00'} unit="Km/L"
          subtitle="PROMEDIO PERIODO" icon={Activity} color="#3b82f6" loading={loading}
        />
        <StatCardAnalisis 
          title="Rendimiento Ideal" value={data?.avgIdeal?.toFixed(2) || '0.00'} unit="Km/L"
          subtitle="OBJETIVO TEÓRICO" icon={Target} color="#8b5cf6" loading={loading}
        />
        <StatCardAnalisis 
          title="Eficiencia Global" value={data?.eficienciaGlobal?.toFixed(1) || '0.0'} unit="%"
          subtitle="REAL VS IDEAL" icon={TrendingUp} color="#10b981" loading={loading}
          trend={data ? (data.eficienciaGlobal - 100).toFixed(1) : 0}
        />
        <StatCardAnalisis 
          title="Distancia Total" value={data?.total_km?.toLocaleString() || '0'} unit="Km"
          subtitle="RECORRIDO FLOTA" icon={MapPin} color="#f59e0b" loading={loading}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-8 mb-10">
        <div className="chart-card p-8">
          <div className="flex justify-between items-center mb-10">
            <div>
              <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Comparativa Temporal de Rendimiento</h3>
              <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest mt-1">Haga clic en un punto para desglosar la información debajo</p>
            </div>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-600" />
                <span className="text-[10px] font-black text-gray-500 uppercase">Real</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-purple-400" />
                <span className="text-[10px] font-black text-gray-500 uppercase">Ideal</span>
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
                    <linearGradient id="colorIdeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="fecha" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                    labelStyle={{ fontWeight: 800, color: '#1e293b', marginBottom: '4px', fontSize: '12px' }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Area 
                    name="Real (Km/L)" 
                    type="monotone" 
                    dataKey="real" 
                    stroke="#3b82f6" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorReal)"
                    activeDot={{ r: 6, strokeWidth: 0, onClick: (e, payload) => setSelectedEvent(payload.payload) }}
                  />
                  <Area 
                    name="Ideal (Km/L)" 
                    type="monotone" 
                    dataKey="ideal" 
                    stroke="#a78bfa" 
                    strokeWidth={3} 
                    strokeDasharray="5 5" 
                    fillOpacity={1} 
                    fill="url(#colorIdeal)"
                    activeDot={{ r: 4, strokeWidth: 0, onClick: (e, payload) => setSelectedEvent(payload.payload) }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-4 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                <Info size={40} />
                <p className="font-bold text-sm">Sin datos suficientes para este período</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dynamic Breakdown Section */}
      <div id="selected-event-detail" className="min-h-[400px]">
        <AnimatePresence mode="wait">
          {selectedEvent ? (
            <motion.div 
              key={selectedEvent.id_carga}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="chart-card overflow-hidden border border-[var(--border-color)] shadow-xl bg-[var(--card-bg)]"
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
                    <p className="text-2xl font-black text-blue-900 dark:text-blue-100 text-center">{selectedEvent.real.toFixed(2)} <span className="text-xs font-bold opacity-50">Km/L</span></p>
                  </div>
                  <div className="p-5 rounded-2xl bg-purple-50 border border-purple-100 dark:bg-purple-950/20 dark:border-purple-900/30 text-purple-900 dark:text-purple-200">
                    <p className="text-[10px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-widest mb-1 text-center">Rendimiento Ideal</p>
                    <p className="text-2xl font-black text-purple-900 dark:text-purple-100 text-center">{selectedEvent.ideal.toFixed(2)} <span className="text-xs font-bold opacity-50">Km/L</span></p>
                  </div>
                  <div className="p-5 rounded-2xl bg-orange-50 border border-orange-100 dark:bg-orange-950/20 dark:border-orange-900/30 text-orange-900 dark:text-orange-200">
                    <p className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-1 text-center">Litros Consumidos</p>
                    <p className="text-2xl font-black text-orange-900 dark:text-orange-100 text-center">{selectedEvent.litros.toFixed(1)} <span className="text-xs font-bold opacity-50">L</span></p>
                  </div>
                  <div className="p-5 rounded-2xl bg-emerald-600/10 border border-emerald-500/20 flex flex-col items-center justify-center">
                    <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Estado</p>
                    {(() => {
                      const diff = ((selectedEvent.real / selectedEvent.ideal) - 1) * 100;
                      const isOptimal = diff > -5;
                      const isCritical = diff < -15;
                      return (
                        <span className={`px-4 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest ${
                          isOptimal ? 'bg-green-500 text-white' : 
                          isCritical ? 'bg-red-500 text-white' : 
                          'bg-orange-500 text-white'
                        }`}>
                          {isOptimal ? 'Óptimo' : isCritical ? 'Crítico' : 'Alerta'}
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
                      <h4 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-widest">Zonificación de Cargas (Rutas)</h4>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {selectedEvent.rutas_realizadas?.split(/[,;]+/).map((ruta, idx) => (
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
                      <h4 className="text-sm font-black text-white uppercase tracking-widest">Historial de Viajes en este registro</h4>
                    </div>
                    <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                      {selectedEvent.viajes && selectedEvent.viajes.length > 0 ? (
                        selectedEvent.viajes.map((viaje, idx) => (
                          <div key={idx} className="p-5 rounded-2xl bg-gray-50/50 dark:bg-white/5 border border-gray-100 dark:border-white/10 hover:border-blue-500/40 transition-all group relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-5">
                               <Shield size={60} strokeWidth={1} />
                            </div>
                            
                            <div className="flex justify-between items-start mb-5">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                                  <Clock size={16} />
                                </div>
                                <div>
                                   <span className="text-lg font-black text-white">{viaje.distancia_ruta || 0} <span className="text-xs font-bold opacity-40">Km</span></span>
                                   <p className="text-[10px] font-medium text-gray-400 uppercase tracking-tighter">
                                     {viaje.ruta || 'Ruta no especificada'} 
                                     {viaje.fecha_hora_salida && ` • ${new Date(viaje.fecha_hora_salida).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} hrs`}
                                   </p>
                                </div>
                              </div>
                              <span className="px-3 py-1 rounded-lg bg-white/5 text-[10px] font-black text-gray-600 border border-white/5">VIAJE #{viaje.id_viaje}</span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-6">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-400">
                                  <User size={14} />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] text-blue-400 font-black uppercase tracking-tighter">Conductor Titular</span>
                                  <span className="text-[12px] text-gray-200 font-bold">{viaje.conductor1 || 'No asignado'}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-400">
                                  <Shield size={14} />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] text-gray-400 font-black uppercase tracking-tighter">Segundo Conductor</span>
                                  <span className="text-[12px] text-gray-200 font-bold">{viaje.conductor2 || '—'}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-400">
                                  <Award size={14} />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] text-gray-400 font-black uppercase tracking-tighter">Auxiliar de Servicio</span>
                                  <span className="text-[12px] text-gray-200 font-bold">{viaje.auxiliar1 || '—'}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-12 text-center bg-white/5 rounded-3xl border-2 border-dashed border-white/5">
                          <Info size={40} className="mx-auto text-gray-600 mb-4" />
                          <p className="text-sm font-bold text-gray-500">No hay registros de viajes detallados disponibles.</p>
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
              className="chart-card p-16 flex flex-col items-center justify-center text-gray-500 bg-gray-50 border-2 border-dashed border-gray-100 rounded-3xl group hover:border-blue-500/20 transition-all"
            >
              <div className="w-20 h-20 rounded-full bg-blue-500/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Target size={32} className="text-blue-500/40" />
              </div>
              <h4 className="text-xl font-black text-gray-400 tracking-tight mb-2">Monitor de Auditoría Operativa</h4>
              <p className="text-sm font-medium text-gray-500 max-w-sm text-center">Seleccione un punto de rendimiento en la gráfica superior para realizar el desglose detallado de esa jornada.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CombustibleBusAnalisis;
