import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { Search, Filter, MoreHorizontal, Eye, Loader2, Activity, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { getGeneralReport } from '../services/combustibleService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';
import './Combustible.css';

const historyData = [
  { id: 1, fecha: '12 May 2024', estacion: 'Shell Central Norte', conductor: 'R. Sánchez', litros: '340 L', tipo: 'LLENO', km: '124,500 km' },
  { id: 2, fecha: '10 May 2024', estacion: 'Base Operativa Sur', conductor: 'L. Herrera', litros: '120 L', tipo: 'PARCIAL', km: '124,180 km' },
  { id: 3, fecha: '08 May 2024', estacion: 'Petrobras Terminal 1', conductor: 'R. Sánchez', litros: '405 L', tipo: 'LLENO', km: '123,800 km' },
  { id: 4, fecha: '05 May 2024', estacion: 'Shell Central Norte', conductor: 'M. Gomez', litros: '310 L', tipo: 'LLENO', km: '123,450 km' },
  { id: 5, fecha: '03 May 2024', estacion: 'Base Operativa Norte', conductor: 'J. Perez', litros: '150 L', tipo: 'PARCIAL', km: '123,100 km' },
  { id: 6, fecha: '01 May 2024', estacion: 'Shell Central Norte', conductor: 'R. Sánchez', litros: '380 L', tipo: 'LLENO', km: '122,800 km' },
];

const CombustibleHistorial = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [rawData, setRawData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [granularity, setGranularity] = useState('day');
  const [sortField, setSortField] = useState('fecha_hora_carga');
  const [sortDirection, setSortDirection] = useState('desc');
  const [filterFromChart, setFilterFromChart] = useState(null);

  const { start, end } = getLastWeekDateRange();
  const [startDate, setStartDate] = useState(queryParams.get('start') || start);
  const [endDate, setEndDate] = useState(queryParams.get('end') || end);

  const fetchData = async () => {
    if (loading && rawData.length > 0) return;
    setLoading(true);
    setError(null);
    setFilterFromChart(null); // Reset filter on new search
    try {
      const response = await getGeneralReport(startDate, endDate, 10000);
      const raw = (Array.isArray(response) ? response : []).filter(c => {
        const num = Number(c.n_bus);
        return !isNaN(num) && num !== 1 && num < 1000;
      });
      setRawData(raw);
    } catch (err) {
      setError('Error al cargar el historial de flota');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 400); 
    return () => clearTimeout(timer);
  }, [startDate, endDate]);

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

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedAndFiltered = [...rawData]
    .filter(row => {
      const q = searchTerm.toLowerCase();
      const trip = row.viajes && row.viajes.length > 0 ? row.viajes[0] : {};
      const matchesSearch = (
        row.n_bus?.toString().includes(q) ||
        row.patente?.toLowerCase().includes(q) ||
        row.rutas_realizadas?.toLowerCase().includes(q) ||
        trip.conductor1?.toLowerCase().includes(q) ||
        trip.conductor2?.toLowerCase().includes(q) ||
        trip.auxiliar1?.toLowerCase().includes(q)
      );

      if (!matchesSearch) return false;

      if (filterFromChart) {
        const d = new Date(row.fecha_hora_carga);
        if (isNaN(d.getTime())) return false; // Safety check
        const pad = (n) => n.toString().padStart(2, '0');
        const rowDay = `${pad(d.getDate())}/${pad(d.getMonth()+1)}`;
        const rowHour = `${rowDay} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
        
        // Si el filtro es de día (ej: "21/03"), comparamos con el día de la fila
        if (filterFromChart.length === 5) {
          return rowDay === filterFromChart;
        }
        // Si el filtro es de hora (ej: "21/03 14:30"), comparamos con la hora completa
        return rowHour === filterFromChart;
      }
      return true;
    })
    .sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (sortField === 'n_bus') {
        valA = parseInt(valA) || 0;
        valB = parseInt(valB) || 0;
      }
      if (sortField === 'fecha_hora_carga') {
        valA = new Date(valA).getTime();
        valB = new Date(valB).getTime();
      }

      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

  const fmtDate = (v) => {
    if (!v) return '—';
    const d = new Date(v);
    const pad = (n) => n.toString().padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const fmtNum = (v, d=0) => v != null ? parseFloat(v).toLocaleString('es-CL', { minimumFractionDigits:d, maximumFractionDigits:d }) : '—';

  const chartData = (() => {
    const sourceData = sortedAndFiltered;
    
    // Generar rango completo de fechas
    const allDates = [];
    const curr = new Date(startDate);
    const end = new Date(endDate);
    while(curr <= end) {
      allDates.push(curr.toISOString().split('T')[0]);
      curr.setDate(curr.getDate() + 1);
    }

    if (granularity === 'hour') {
      return [...sourceData]
        .sort((a,b) => new Date(a.fecha_hora_carga) - new Date(b.fecha_hora_carga))
        .map(r => {
          const d = new Date(r.fecha_hora_carga);
          const pad = (n) => n.toString().padStart(2, '0');
          const rend = parseFloat(r.rendimiento) || 0;
          return {
            ...r,
            label: `${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
            litros: parseFloat(r.litros_cargados) || 0,
            rendimiento: rend > 0 ? rend : null,
          };
        });
    }

    // Agrupación Diaria con Rango Continuo
    const map = {};
    sourceData.forEach(r => {
      const d = r.fecha_hora_carga?.split('T')[0];
      if (!d) return;
      if (!map[d]) map[d] = { litros: 0, rendTotal: 0, count: 0 };
      map[d].litros += parseFloat(r.litros_cargados) || 0;
      map[d].rendTotal += parseFloat(r.rendimiento) || 0;
      map[d].count += 1;
    });

    return allDates.map(dStr => {
      const i = map[dStr];
      const rend = (i?.count > 0) ? (i.rendTotal / i.count) : null;
      return {
        key: dStr,
        label: dStr.split('-').reverse().slice(0,2).join('/'),
        litros: i?.litros || 0,
        rendimiento: rend && rend > 0 ? parseFloat(rend.toFixed(2)) : null
      };
    });
  })();


  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="combustible-container"
    >
      <div className="dashboard-header flex justify-between items-center mb-8">
        <PageTitle icon={Activity} title="Historial de Carga" subtitle="Listado cronológico detallado de eventos" color="#3b82f6" />
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 bg-[var(--card-bg)] border border-[var(--border-color)] p-1.5 rounded-xl">
             <div 
               className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
               onClick={(e) => {
                 const input = e.currentTarget.querySelector('input[type="date"]');
                 if (input) { try { input.showPicker(); } catch (err) {} }
               }}
             >
               <input type="date" className="bg-transparent border-none text-xs text-[var(--text-primary)] outline-none cursor-pointer" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
             </div>
             <span className="text-gray-400">/</span>
             <div 
               className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
               onClick={(e) => {
                 const input = e.currentTarget.querySelector('input[type="date"]');
                 if (input) { try { input.showPicker(); } catch (err) {} }
               }}
             >
               <input type="date" className="bg-transparent text-[11px] font-bold border-none focus:ring-0 p-0 text-[var(--text-primary)] cursor-pointer" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
             </div>
             
             <div className="h-4 w-[1px] bg-[var(--border-color)] mx-2"></div>
             <span className="text-[10px] uppercase font-bold text-gray-400">Ver por:</span>
             <select 
               value={granularity} 
               onChange={(e) => setGranularity(e.target.value)}
               className="bg-transparent border-none text-xs text-blue-500 font-bold outline-none cursor-pointer"
             >
               <option value="day">Día</option>
               <option value="hour">Hora</option>
             </select>

             <button 
               onClick={fetchData} 
               disabled={loading}
               className="ml-2 p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
             >
               {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
             </button>
          </div>
        </div>
      </div>

      <div className="bg-[var(--card-bg)] rounded-2xl border border-[var(--border-color)] p-6 mb-8 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div>
             <h3 className="text-lg font-bold text-[var(--text-primary)]">Tendencia de Eficiencia por Carga</h3>
             <p className="text-xs text-[var(--text-secondary)]">Evolución de Km/L y Consumo Total por día</p>
          </div>
          <div className="flex gap-4">
             <div className="flex items-center gap-1.5 text-[10px] font-bold text-blue-500">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div> KM/L
             </div>
             <div className="flex items-center gap-1.5 text-[10px] font-bold text-teal-500">
                <div className="w-2 h-2 rounded-full bg-teal-500"></div> LITROS
             </div>
          </div>
        </div>
        <div style={{ height: 280, width: '100%' }}>
          {loading ? (
            <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin text-blue-500" /></div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart 
                data={chartData}
                onClick={(data) => {
                  if (data && data.activeLabel) setFilterFromChart(data.activeLabel);
                }}
                className="cursor-pointer"
              >
                <defs>
                  <linearGradient id="colorL" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} dy={10} />
                <YAxis yAxisId="L" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} orientation="right" />
                <YAxis yAxisId="R" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                <Tooltip 
                  contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '14px', fontSize: '11px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}
                  itemStyle={{ fontWeight: 800, padding: '2px 0', color: 'var(--text-primary)' }}
                  labelStyle={{ color: 'var(--text-secondary)', fontWeight: 900, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                />
                <Area yAxisId="L" type="monotone" dataKey="litros" stroke="#2dd4bf" strokeWidth={2} fillOpacity={1} fill="url(#colorL)" />
                <Line yAxisId="R" type="monotone" dataKey="rendimiento" stroke="#3b82f6" strokeWidth={3} dot={false} activeDot={{ r: 6, strokeWidth: 0, fill: '#3b82f6' }} connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 text-sm">Sin datos para graficar</div>
          )}
        </div>
      </div>


      <div className="bg-[var(--card-bg)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden mb-12">
        <div className="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-4">
            <h3 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-wider">Bitácora de Cargas Detallada</h3>
            {filterFromChart && (
              <button 
                onClick={() => setFilterFromChart(null)}
                className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[10px] font-black text-blue-500 hover:bg-blue-500/20 transition-all uppercase animate-pulse"
              >
                Punto: {filterFromChart} <Activity size={12} className="ml-1" />
              </button>
            )}
          </div>
          
          {/* Buscador sobre la tabla */}
          <div className="relative">
            <input 
              type="text"
              placeholder="Buscar por Número de Bus (ej: 626)..."
              value={searchTerm}
              maxLength={4}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                setSearchTerm(val);
              }}
              className="pl-9 pr-4 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-xs text-[var(--text-primary)] w-80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all shadow-sm font-bold"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th 
                  onClick={() => handleSort('n_bus')}
                  className="text-left pb-4 font-bold text-xs uppercase text-gray-400 cursor-pointer hover:text-blue-500 transition"
                >
                  Bus {sortField === 'n_bus' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th 
                  onClick={() => handleSort('fecha_hora_carga')}
                  className="text-left pb-4 font-bold text-xs uppercase text-gray-400 cursor-pointer hover:text-blue-500 transition"
                >
                  Fecha {sortField === 'fecha_hora_carga' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th 
                  onClick={() => handleSort('rutas_realizadas')}
                  className="text-left pb-4 font-bold text-xs uppercase text-gray-400 cursor-pointer hover:text-blue-500 transition"
                >
                  Ruta {sortField === 'rutas_realizadas' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th className="text-left pb-4 font-bold text-xs uppercase text-gray-400">Cond. 1</th>
                <th className="text-left pb-4 font-bold text-xs uppercase text-gray-400">Cond. 2</th>
                <th className="text-left pb-4 font-bold text-xs uppercase text-gray-400">Auxiliar</th>
                <th className="text-right pb-4 font-bold text-xs uppercase text-gray-400">Litros</th>
                <th className="text-right pb-4 font-bold text-xs uppercase text-gray-400">Km</th>
                <th className="text-right pb-4 font-bold text-xs uppercase text-gray-400">Odómetro</th>
                <th 
                  onClick={() => handleSort('rendimiento')}
                  className="text-right pb-4 font-bold text-xs uppercase text-gray-400 cursor-pointer hover:text-blue-500 transition"
                >
                  Rend {sortField === 'rendimiento' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th className="text-center pb-4 font-bold text-xs uppercase text-gray-400">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}><td colSpan="11" className="p-4"><div className="h-4 bg-gray-100 animate-pulse rounded" /></td></tr>
                ))
              ) : sortedAndFiltered.length === 0 ? (
                <tr><td colSpan="11" className="py-12 text-center text-gray-400">Sin registros detallados</td></tr>
              ) : sortedAndFiltered.map((row, i) => {
                const trip = row.viajes && row.viajes.length > 0 ? row.viajes[0] : {};
                return (
                  <tr key={row.id_carga || i} className="hover-row transition">
                    <td className="font-bold text-[var(--text-primary)]">{row.n_bus}</td>
                    <td className="text-xs text-gray-500 whitespace-nowrap">{fmtDate(row.fecha_hora_carga)}</td>
                    <td className="text-xs text-[var(--text-primary)] max-w-[180px] truncate" title={row.rutas_realizadas}>{row.rutas_realizadas || '—'}</td>
                    <td className="text-[10px] font-bold text-gray-600 truncate max-w-[120px]">{trip.conductor1 || '—'}</td>
                    <td className="text-[10px] text-gray-500 truncate max-w-[120px]">{trip.conductor2 || '—'}</td>
                    <td className="text-[10px] text-gray-400 truncate max-w-[120px]">{trip.auxiliar1 || '—'}</td>
                    <td className="text-right font-medium text-xs">{fmtNum(row.litros_cargados, 1)} L</td>
                    <td className="text-right font-medium text-xs">{fmtNum(row.km_recorridos, 0)} Km</td>
                    <td className="text-right font-medium text-xs text-gray-500">{fmtNum(row.odometro, 0)} Km</td>
                    <td className="text-right">
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${row.rendimiento > 3.2 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>
                        {fmtNum(row.rendimiento, 2)}
                      </span>
                    </td>
                    <td className="text-center">
                      <Link 
                        to={`/combustible/bus/${row.n_bus}?start=${startDate}&end=${endDate}`} 
                        state={{ from: location.pathname }}
                        className="p-1 px-3 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-all inline-flex items-center gap-1.5 font-bold text-[10px] uppercase shadow-sm border border-blue-100"
                        title="Ver detalle del bus"
                      >
                        <Eye size={12} /> Detalle
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

export default CombustibleHistorial;
