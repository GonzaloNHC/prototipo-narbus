import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  TrendingUp, Calendar, Loader2, Clock, Award, X
} from 'lucide-react';
import { motion } from 'framer-motion';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, 
  ComposedChart, Bar, Line, Area, LabelList, PieChart, Pie, Cell 
} from 'recharts';
import PageTitle from '../../../components/ui/PageTitle';

const API_URL = import.meta.env.VITE_API_URL || '';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

const COLORS = ['#ffcd56', '#36a2eb', '#9966ff'];
const JORNADA_COLORS = {
  'Mañana (00-11)': '#ffcd56',
  'Tarde (12-17)': '#36a2eb',
  'Noche (18-23)': '#9966ff'
};

const formatMonth = (tick) => {
  if (typeof tick === 'string' && tick.includes('-')) {
    const [year, month] = tick.split('-');
    const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const idx = parseInt(month, 10) - 1;
    return `${monthNames[idx]} ${year}`;
  }
  return tick;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const boletos = payload.find(p => p.name === "Cant. Boletos" || p.dataKey === "boletos")?.value || 0;
    const ventas = payload.find(p => p.name === "Ingresos ($)" || p.dataKey === "ventas")?.value || 0;
    const fmtCLP = (val) => {
      return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(val);
    };
    return (
      <div className="bg-slate-950/90 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] space-y-2.5 font-sans min-w-[200px]">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{formatMonth(label)}</p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-[#38bdf8]"></div>
              <span className="text-[11px] font-bold text-slate-300">Boletos</span>
            </div>
            <span className="text-[12px] font-mono font-black text-white">{boletos.toLocaleString('es-CL')}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-[#f43f5e]"></div>
              <span className="text-[11px] font-bold text-slate-300">Ingresos</span>
            </div>
            <span className="text-[12px] font-mono font-black text-emerald-400">{fmtCLP(ventas)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

const AnalizadorVentasRural = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filtros de Endpoint (Database)
  const [fechaInicio, setFechaInicio] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  });
  const [fechaFin, setFechaFin] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFin, setHoraFin] = useState('');
  const [empresa, setEmpresa] = useState('Igi Llaima Rural');

  // Datos del Backend
  const [dbData, setDbData] = useState(null);

  // Carga de datos de la API
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_URL}/api/v1/operaciones-rural`, {
        params: {
          fecha_inicio: fechaInicio,
          fecha_fin: fechaFin,
          hora_inicio: horaInicio || undefined,
          hora_fin: horaFin || undefined,
          empresa: empresa
        },
        headers: getHeaders()
      });
      setDbData(response.data);
    } catch (err) {
      console.error(err);
      setError('Error al obtener los datos de ventas y turnos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fechaInicio, fechaFin, horaInicio, horaFin, empresa]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-red-500 gap-4">
        <p className="font-bold text-lg">{error}</p>
        <button 
          onClick={fetchData} 
          className="px-4 py-2 bg-blue-600 rounded-xl text-white font-black hover:bg-blue-700 transition"
        >
          Reintentar Carga
        </button>
      </div>
    );
  }

  // Formateador de CLP
  const fmtCLP = (val) => {
    return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(val);
  };

  const clearTimeFilters = () => {
    setHoraInicio('');
    setHoraFin('');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* CABECERA CON CONTROLES */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 mb-4 font-sans">
        <PageTitle icon={TrendingUp} title="Analizador Dinámico de Ventas" subtitle="Cronología de boletos, ingresos consolidados y análisis por turnos" color="#10b981" />
        
        {/* Controles de Carga Dinámica */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Selector de Empresa */}
          <div className="flex items-center gap-2 bg-[var(--card-bg)] border border-[var(--border-color)] px-3 py-2 rounded-2xl shadow-sm">
            <Award size={14} className="text-blue-500" />
            <select
              value={empresa}
              onChange={(e) => setEmpresa(e.target.value)}
              className="bg-transparent border-none text-[11px] font-black uppercase text-[var(--text-primary)] outline-none cursor-pointer"
            >
              <option value="Igi Llaima Rural">Igi Llaima Rural</option>
              <option value="Nar Bus">Nar Bus</option>
              <option value="Igi Llaima">Igi Llaima Express</option>
              <option value="ALL">Todas las Empresas</option>
            </select>
          </div>

          {/* Rango de Fechas */}
          <div className="flex items-center gap-2 bg-[var(--card-bg)] border border-[var(--border-color)] p-1.5 rounded-2xl shadow-sm">
            <div 
              className="flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) { try { input.showPicker(); } catch (err) {} }
              }}
            >
              <Calendar size={14} className="text-slate-500" style={{ pointerEvents: 'none' }} />
              <input 
                type="date" 
                value={fechaInicio} 
                onChange={(e) => setFechaInicio(e.target.value)}
                className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none cursor-pointer"
              />
            </div>
            <span className="text-slate-500 font-bold">/</span>
            <div 
              className="flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) { try { input.showPicker(); } catch (err) {} }
              }}
            >
              <Calendar size={14} className="text-slate-500" style={{ pointerEvents: 'none' }} />
              <input 
                type="date" 
                value={fechaFin} 
                onChange={(e) => setFechaFin(e.target.value)}
                className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none cursor-pointer"
              />
            </div>
          </div>

          {/* Rango Horario */}
          <div className="flex items-center gap-2 bg-[var(--card-bg)] border border-[var(--border-color)] px-3 py-2 rounded-2xl shadow-sm">
            <Clock size={14} className="text-amber-500" />
            <input 
              type="time" 
              value={horaInicio} 
              onChange={(e) => setHoraInicio(e.target.value)}
              className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none cursor-pointer"
              title="Hora Desde"
            />
            <span className="text-slate-500 font-bold">/</span>
            <input 
              type="time" 
              value={horaFin} 
              onChange={(e) => setHoraFin(e.target.value)}
              className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none cursor-pointer"
              title="Hora Hasta"
            />
            {(horaInicio || horaFin) && (
              <button 
                onClick={clearTimeFilters}
                className="ml-1 text-slate-500 hover:text-red-500 transition cursor-pointer"
                title="Limpiar horas"
              >
                <X size={12} />
              </button>
            )}
          </div>
          
          <button 
            onClick={fetchData}
            disabled={loading}
            className="px-4 py-2.5 bg-blue-600 rounded-2xl text-white hover:bg-blue-700 transition flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-blue-500/10 cursor-pointer"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <TrendingUp size={14} />}
            <span className="text-[10px] font-black uppercase tracking-wider">Refrescar</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
          <Loader2 size={40} className="text-blue-500 animate-spin" />
          <p className="text-slate-500 text-sm font-black uppercase tracking-widest animate-pulse">Analizando turnos y horas...</p>
        </div>
      ) : (
        <>
          {/* TARJETAS DE KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-3xl shadow-sm flex items-center justify-between">
              <div>
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Total Boletos Vendidos</h3>
                <p className="text-3xl font-black text-blue-500">{(dbData?.kpis?.total_boletos || 0).toLocaleString('es-CL')}</p>
              </div>
              <div className="p-3 bg-blue-500/5 text-blue-500 rounded-2xl">
                <Clock className="w-6 h-6" />
              </div>
            </div>
            <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-3xl shadow-sm flex items-center justify-between">
              <div>
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Total Ingresos Generados</h3>
                <p className="text-3xl font-black text-emerald-500">{fmtCLP(dbData?.kpis?.total_ventas || 0)}</p>
              </div>
              <div className="p-3 bg-emerald-500/5 text-emerald-500 rounded-2xl">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* GRAFICO COMBINADO DUAL-AXIS DE ALTA DEFINICIÓN */}
          <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-[32px] shadow-2xl flex flex-col h-[420px]">
            <div className="flex items-center gap-3 border-b border-[var(--border-color)] pb-4 mb-4">
              <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
              <h2 className="text-sm font-black uppercase tracking-[0.2em] text-white">Evolución en el Tiempo (Boletos vs Ingresos)</h2>
            </div>
            <div className="flex-1 w-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={dbData?.evolucion_mensual || []} margin={{ top: 20, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="boletosGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.8}/>
                      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.15}/>
                    </linearGradient>
                    <linearGradient id="ventasAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.15}/>
                      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0}/>
                    </linearGradient>
                    <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#f43f5e" floodOpacity="0.4"/>
                    </filter>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
                  <XAxis dataKey="mes" stroke="#475569" fontSize={10} tickLine={false} tickFormatter={formatMonth} />
                  
                  {/* Eje Izquierdo: Boletos */}
                  <YAxis 
                    yAxisId="left" 
                    stroke="#0284c7" 
                    fontSize={10} 
                    tickLine={false} 
                    label={{ value: 'Nº de Boletos', angle: -90, position: 'insideLeft', fill: '#0284c7', fontSize: 10, fontWeight: 'bold' }} 
                  />
                  
                  {/* Eje Derecho: Ventas */}
                  <YAxis 
                    yAxisId="right" 
                    orientation="right" 
                    stroke="#f43f5e" 
                    fontSize={10} 
                    tickLine={false} 
                    tickFormatter={v => `$${v/1e6}M`} 
                    label={{ value: 'Ingresos ($)', angle: 90, position: 'insideRight', fill: '#f43f5e', fontSize: 10, fontWeight: 'bold' }} 
                  />
                  
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="top" height={36} iconSize={12} wrapperStyle={{ fontSize: 11 }} />
                  
                  {/* Barras de Boletos con Etiquetas directas encima (LabelList) */}
                  <Bar yAxisId="left" dataKey="boletos" name="Cant. Boletos" fill="url(#boletosGrad)" stroke="#0284c7" strokeWidth={1} radius={[8, 8, 0, 0]}>
                    <LabelList 
                      dataKey="boletos" 
                      position="top" 
                      style={{ fill: '#e2e8f0', fontSize: 9, fontWeight: 'bold' }} 
                      formatter={v => v.toLocaleString()}
                    />
                  </Bar>
                  
                  {/* Glowing Area under line */}
                  <Area yAxisId="right" type="monotone" dataKey="ventas" fill="url(#ventasAreaGrad)" stroke="none" />
                  
                  {/* Línea de Ingresos (con efecto neon glow) */}
                  <Line yAxisId="right" type="monotone" dataKey="ventas" name="Ingresos ($)" stroke="#f43f5e" strokeWidth={3} strokeDasharray="none" dot={{ r: 4, stroke: '#f43f5e', strokeWidth: 1, fill: '#1e1b4b' }} activeDot={{ r: 7, stroke: '#f43f5e', strokeWidth: 2, fill: '#fff' }} filter="url(#lineGlow)" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* DISTRIBUCION POR JORNADA EN PARALELO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Jornada Donut 1: Cantidad de Boletos */}
            <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-[32px] shadow-lg flex flex-col h-[280px]">
              <div className="flex items-center gap-2 mb-4">
                <Clock size={14} className="text-yellow-500" />
                <span className="text-[10px] font-black uppercase tracking-wider text-white">Cantidad de Boletos (Por Jornada)</span>
              </div>
              <div className="flex-1 flex items-center justify-center min-h-0">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dbData?.jornadas || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="boletos"
                      >
                        {(dbData?.jornadas || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={JORNADA_COLORS[entry.jornada] || COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}
                        itemStyle={{ fontSize: 11 }}
                        formatter={(val) => [val.toLocaleString() + ' boletos']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 space-y-2 pl-4">
                  {(dbData?.jornadas || []).map((j, index) => (
                    <div key={j.jornada} className="flex items-center gap-2.5">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: JORNADA_COLORS[j.jornada] || COLORS[index % COLORS.length] }}></div>
                      <div className="text-[11px]">
                        <p className="font-bold text-white leading-none">{j.jornada}</p>
                        <p className="text-slate-500 font-bold mt-0.5">{j.boletos.toLocaleString()} boletos</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Jornada Donut 2: Distribución de Ingresos */}
            <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-[32px] shadow-lg flex flex-col h-[280px]">
              <div className="flex items-center gap-2 mb-4">
                <Clock size={14} className="text-purple-500" />
                <span className="text-[10px] font-black uppercase tracking-wider text-white">Distribución de Ingresos (Por Jornada)</span>
              </div>
              <div className="flex-1 flex items-center justify-center min-h-0">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dbData?.jornadas || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="ventas"
                      >
                        {(dbData?.jornadas || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={JORNADA_COLORS[entry.jornada] || COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}
                        itemStyle={{ fontSize: 11 }}
                        formatter={(val) => [fmtCLP(val)]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 space-y-2 pl-4">
                  {(dbData?.jornadas || []).map((j, index) => (
                    <div key={j.jornada} className="flex items-center gap-2.5">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: JORNADA_COLORS[j.jornada] || COLORS[index % COLORS.length] }}></div>
                      <div className="text-[11px]">
                        <p className="font-bold text-white leading-none">{j.jornada}</p>
                        <p className="text-slate-500 font-bold mt-0.5">{fmtCLP(j.ventas)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
};

export default AnalizadorVentasRural;
