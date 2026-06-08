import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getGeneralReport } from '../../combustible/services/combustibleService';
import { 
  Bus, Search, Loader2, Eye, TrendingUp, Filter, 
  ChevronRight, ArrowUpDown, Info, MoreHorizontal 
} from 'lucide-react';
import { motion } from 'framer-motion';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';

const FlotaBuses = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  
  const [loading, setLoading] = useState(true);
  const [rawData, setRawData] = useState([]);
  const [busesData, setBusesData] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [clasificacionFilter, setClasificacionFilter] = useState('');
  const [error, setError] = useState(null);

  const { start, end } = getLastWeekDateRange();
  const [startDate, setStartDate] = useState(queryParams.get('start') || start);
  const [endDate, setEndDate] = useState(queryParams.get('end') || end);

  const aggregateBuses = (cargas) => {
    if (!Array.isArray(cargas)) return [];
    
    const map = new Map();
    
    // Iteración única optimizada
    for (let i = 0; i < cargas.length; i++) {
      const c = cargas[i];
      const key = (c.n_bus || 'SIN_BUS').toString().trim();
      
      let busEntry = map.get(key);
      if (!busEntry) {
        busEntry = { 
          n_bus: key, 
          patente: (c.patente || '—').trim().toUpperCase(), 
          clasificaciones: new Set(),
          rutas: new Set(),
          conductores: new Set(),
          litros: 0, 
          km: 0 
        };
        map.set(key, busEntry);
      }
      
      // Rutas
      if (c.rutas_realizadas) {
        const rList = c.rutas_realizadas.split(/[,;]+/);
        for (let j = 0; j < rList.length; j++) {
          const r = rList[j].trim();
          if (r) busEntry.rutas.add(r);
        }
      }
      
      if (c.clasificacion_ruta) {
        busEntry.clasificaciones.add(c.clasificacion_ruta.trim().toUpperCase());
      }

      // Conductores y Clasificaciones de Viajes
      const viajes = c.viajes;
      if (viajes && viajes.length > 0) {
        for (let j = 0; j < viajes.length; j++) {
          const v = viajes[j];
          if (v.conductor1) busEntry.conductores.add(v.conductor1.trim());
          if (v.conductor2) busEntry.conductores.add(v.conductor2.trim());
          if (v.auxiliar1) busEntry.conductores.add(v.auxiliar1.trim());
          if (v.clasificacion) busEntry.clasificaciones.add(v.clasificacion.trim().toUpperCase());
        }
      }
      
      busEntry.litros += Number(c.litros_cargados) || 0;
      busEntry.km += Number(c.km_recorridos) || 0;
    }
    
    // Transformación final
    return Array.from(map.values())
      .map(b => ({ 
      ...b, 
      ruta: Array.from(b.rutas).join(', ') || '—',
      conductor: Array.from(b.conductores).join(', ') || '—',
      clasificaciones_arr: Array.from(b.clasificaciones),
      rendimiento: b.litros > 0 ? parseFloat((b.km / b.litros).toFixed(2)) : 0 
    })).sort((a, b) => a.n_bus.localeCompare(b.n_bus, undefined, { numeric: true }));
  };

  const fetchData = async () => {
    if (loading && rawData.length > 0) return; // Evitar llamadas dobles
    setLoading(true);
    setError(null);
    try {
      const general = await getGeneralReport(startDate, endDate, 10000);
      const rawArr = (Array.isArray(general) ? general : []).filter(c => {
        const num = Number(c.n_bus);
        return !isNaN(num) && num !== 1 && num < 1000;
      });
      setRawData(rawArr);
      setBusesData(aggregateBuses(rawArr));
    } catch (err) {
      setError('Error al cargar datos de la flota');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Efecto para cargar datos al cambiar fechas (opcional pero solicitado implícitamente por fallos en filtros)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 300); // Pequeño debounce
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

  const availableClases = [...new Set(rawData.flatMap(c => {
    const cls = [];
    if (c.clasificacion_ruta) cls.push(c.clasificacion_ruta.trim().toUpperCase());
    if (c.viajes) {
      c.viajes.forEach(v => {
        if (v.clasificacion) cls.push(v.clasificacion.trim().toUpperCase());
      });
    }
    return cls;
  }))].sort();

  const filteredBuses = busesData.filter(b => {
    if (clasificacionFilter && !(b.clasificaciones_arr || []).includes(clasificacionFilter)) return false;
    if (searchTerm && !b.n_bus.includes(searchTerm)) return false;
    return true;
  });

  const getRendColor = (val) => {
    if (val === 0) return 'text-slate-500';
    return val < 2.5 ? 'text-red-400' : val < 3.2 ? 'text-amber-400' : 'text-emerald-400';
  };

  const getRendBg = (val) => {
    if (val === 0) return 'bg-slate-500/10';
    return val < 2.5 ? 'bg-red-500/10' : val < 3.2 ? 'bg-amber-500/10' : 'bg-emerald-500/10';
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center mb-4">
        <PageTitle icon={Bus} title="Flota de Buses" subtitle="Resumen detallado de las unidades operativas" color="#3b82f6" />
        
        <div className="flex gap-4">
          <div className="flex items-center gap-2 bg-[var(--card-bg)] border border-[var(--border-color)] p-2 rounded-2xl shadow-sm">
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none"
            />
            <span className="text-slate-500 font-bold">/</span>
            <input 
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none"
            />
            <button 
              onClick={fetchData} 
              disabled={loading}
              className="ml-2 px-3 py-1.5 bg-blue-600 rounded-xl text-white hover:bg-blue-700 transition flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              <span className="text-[10px] font-black uppercase tracking-wider">Buscar</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Unidades Activas', value: busesData.length, icon: Bus, color: 'text-blue-500' },
          { label: 'Rendimiento Promedio', value: (() => {
              const busesConLitros = busesData.filter(b => b.litros > 0);
              const tKm = busesConLitros.reduce((acc, b) => acc + b.km, 0);
              const tLitros = busesConLitros.reduce((acc, b) => acc + b.litros, 0);
              return tLitros > 0 ? (tKm / tLitros).toFixed(2) : "0.00";
            })(), icon: TrendingUp, color: 'text-emerald-500' },
          { label: 'Km Totales', value: busesData.reduce((acc, b) => acc + b.km, 0).toLocaleString(), icon: MoreHorizontal, color: 'text-purple-500' },
        ].map((stat, i) => (
          <div key={i} className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-3xl shadow-sm group hover:border-[var(--sidebar-active)] transition-all">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl bg-slate-500/5 group-hover:scale-110 transition-transform`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-500 mb-1">{stat.label}</p>
                <p className="text-2xl font-black text-[var(--text-primary)]">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[var(--card-bg)] rounded-[32px] border border-[var(--border-color)] shadow-2xl overflow-hidden relative backdrop-blur-md">
        <div className="p-8 border-b border-[var(--border-color)] flex justify-between items-center bg-black/5">
          <div className="flex items-center gap-3">
             <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
             <h3 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-[0.2em]">Listado Maestro de Flota</h3>
          </div>
          
          <div className="flex items-center gap-4">
            <select
              value={clasificacionFilter}
              onChange={(e) => setClasificacionFilter(e.target.value)}
              className="px-4 py-2.5 bg-black/20 border border-white/5 rounded-2xl text-xs text-white focus:border-blue-500 outline-none transition-all shadow-xl cursor-pointer"
            >
              <option value="">Todas las clasificaciones</option>
              {availableClases.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4 pointer-events-none" />
              <input 
                type="text"
                placeholder="Buscar N° Bus..."
                value={searchTerm}
                maxLength={4}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setSearchTerm(val);
                }}
                className="pl-10 pr-4 py-2.5 bg-black/20 border border-white/5 rounded-2xl text-xs text-white w-48 focus:border-blue-500 outline-none transition-all shadow-xl"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto p-4">
          <table className="w-full text-left border-separate border-spacing-y-2">
            <thead>
              <tr>
                {['Unidad', 'Patente', 'Rutas', 'Conductores', 'Rendimiento', 'Acciones'].map((h, i) => (
                  <th key={i} className="px-5 pb-3 font-bold text-[10px] uppercase text-slate-600 tracking-widest">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}><td colSpan="6" className="p-4"><div className="h-14 bg-white/5 animate-pulse rounded-2xl" /></td></tr>
                ))
              ) : filteredBuses.length === 0 ? (
                <tr><td colSpan="6" className="py-20 text-center text-slate-500 font-bold uppercase tracking-widest opacity-30">No se encontraron unidades</td></tr>
              ) : filteredBuses.map((bus) => (
                <tr 
                  key={bus.n_bus}
                  className="group hover:bg-white/[0.03] transition-colors"
                >
                  <td className="px-5 py-4 bg-white/[0.02] rounded-l-2xl border-l border-t border-b border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-500 flex items-center justify-center font-black text-xs">
                        {bus.n_bus}
                      </div>
                      <span className="text-sm font-black text-white">N° {bus.n_bus}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 border-t border-b border-white/5 bg-white/[0.02]">
                    <span className="font-mono text-xs text-slate-400 bg-black/20 px-2 py-1 rounded-lg border border-white/5 uppercase">
                      {bus.patente}
                    </span>
                  </td>
                  <td className="px-5 py-4 border-t border-b border-white/5 bg-white/[0.02]">
                    <div className="max-w-[200px] truncate text-xs text-slate-500 font-medium" title={bus.ruta}>
                      {bus.ruta}
                    </div>
                  </td>
                  <td className="px-5 py-4 border-t border-b border-white/5 bg-white/[0.02]">
                    <div className="max-w-[180px] truncate text-xs text-slate-400 font-bold" title={bus.conductor}>
                      {bus.conductor}
                    </div>
                  </td>
                  <td className="px-5 py-4 border-t border-b border-white/5 bg-white/[0.02]">
                    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl font-black text-xs ${getRendBg(bus.rendimiento)} ${getRendColor(bus.rendimiento)}`}>
                      {bus.rendimiento.toFixed(2)} Km/L
                    </div>
                  </td>
                  <td className="px-5 py-4 border-t border-b border-white/5 border-r rounded-r-2xl bg-white/[0.02]">
                    <div className="flex gap-2 justify-end">

                      <button 
                        onClick={() => navigate(`/combustible/bus/${bus.n_bus}?start=${startDate}&end=${endDate}`, { state: { from: location.pathname } })}
                        className="p-2.5 rounded-xl bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all"
                        title="Ver Ficha"
                      >
                        <Eye size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
};

export default FlotaBuses;
