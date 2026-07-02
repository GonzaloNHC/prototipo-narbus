import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  TrendingUp, Calendar, Filter, Search, Loader2,
  MapPin, Table, Check, X, Award
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { useTheme } from '../../../context/ThemeContext';
import PageTitle from '../../../components/ui/PageTitle';

const API_URL = import.meta.env.VITE_API_URL || '';

const COMPANY_AGENCIES = {
  'Igi Llaima Rural': [
    'AG.CANETE', 'AG.CONTULMO', 'AG.LEBU', 'AG.LOSALAMOS', 'AG.LUMACO', 'AG.LUMACO2',
    'AG.PASTENE', 'AG.PUREN', 'AG.SAUCES', 'AG.TRAIGUEN', 'AG.TRAIGUEN ROT',
    'AG.VICTORIA HOSPITAL', 'AG.VICTORIA TERMINAL', 'APP IGILLAIMA RURAL',
    'CHILEPASAJES RURAL', 'OFF IGILLAIMA RURAL', 'SITIOWEB RURAL', 'TRAIGUENBOL',
    'VENTA RUTA RURAL',
  ],
  'Igi Llaima': [
    'AG.ALLEN', 'AG.CIPOLLETTI', 'AG.CUTRALCO', 'AG.PLOTTIER', 'AG.25MAYO',
    'AG.BAHIA', 'AG.CATRIEL', 'AG.SAN MARTIN', 'AG.CENTENARIO', 'AG.NEUQUEN',
    'AG.CHOELE CHOEL', 'AG.PUCON', 'AG.CONCEPCION', 'AG.CURACAUTIN',
    'AG.CURARREHUE', 'AG.RIO COLORADO', 'AG.GRAL ROCA', 'AG.JUNIN', 'AG.LAS LAJAS',
    'AG.STAROSA', 'AG.VIEDMA', 'AG.VILLA REGINA', 'AG.VILLARRICA', 'AG.ZAPALA',
    'APP IGILLAIMA IGI', 'BAHIA BLANCA', 'CENTENARIO', 'CHILEPASAJES IGI',
    'RECORRIDO IGI', 'SITIOWEB IGI', 'AG.LOS ANGELES', 'RECORRIDO IGL', 'AG.TEMUCO',
  ],
  'Nar Bus': [
    'CHILEPASAJES NAR', 'PASAJEBUS NAR', 'RECORRIDO NAR', 'VALDIVIA', 'SITIOWEB NAR',
    'AG.P.LASCASAS1', 'AG.SAC', 'LOS.LAURELES', 'APP IGILLAIMA NAR', 'GORBEA',
    'APP NAR', 'LANCO_CENTRO', 'CARAHUE', 'CHOL CHOL', 'COLLIPULLI', 'LONCOCHE',
    'CUNCO_STGO', 'FREIRE', 'GALVARINO', 'MALALHUE', 'MELIPEUCO', 'NELTUME',
    'NVA.IMPERIAL', 'PANGUI TERMINAL', 'PANGUIPULLI', 'PITRUFQUEN', 'PTO.SAAVEDRA',
    'RADAL', 'RODOVIARIO TCO', 'RURAL', 'SANTIAGO BOL', 'VENTA RUTA',
  ],
};

const normalizeAgencyName = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^A-Z0-9]/gi, '')
  .toUpperCase();

const COMPANY_AGENCY_KEYS = Object.fromEntries(
  Object.entries(COMPANY_AGENCIES).map(([company, agencies]) => [
    company,
    new Set(agencies.map(normalizeAgencyName)),
  ])
);

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'accept': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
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

const CustomAreaTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const ventas = payload[0].value || 0;
    const fmtCLP = (val) => {
      return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(val);
    };
    return (
      <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-4 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] space-y-1 font-sans">
        <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">{formatMonth(label)}</p>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
          <span className="text-[12px] font-mono font-black text-emerald-600 dark:text-emerald-400">{fmtCLP(ventas)}</span>
        </div>
      </div>
    );
  }
  return null;
};

const DashboardOperacionesRural = () => {
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filtros de Endpoint (Database)
  const [fechaInicio, setFechaInicio] = useState(() => {
    try {
      const stored = localStorage.getItem('global_fecha_inicio');
      if (stored) return stored;
    } catch (e) {}
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  });
  const [fechaFin, setFechaFin] = useState(() => {
    try {
      const stored = localStorage.getItem('global_fecha_fin');
      if (stored) return stored;
    } catch (e) {}
    return new Date().toISOString().split('T')[0];
  });

  useEffect(() => {
    if (fechaInicio && fechaFin) {
      try {
        localStorage.setItem('global_fecha_inicio', fechaInicio);
        localStorage.setItem('global_fecha_fin', fechaFin);
      } catch (e) {
        console.error('Error saving dates to localStorage', e);
      }
    }
  }, [fechaInicio, fechaFin]);
  const [empresa, setEmpresa] = useState('ALL');

  // Datos del Backend
  const [dbData, setDbData] = useState(null);

  // Filtros en Memoria (Client-side)
  const [selectedRutas, setSelectedRutas] = useState([]);
  const [selectedAgencia, setSelectedAgencia] = useState('ALL');
  const [selectedAgencias, setSelectedAgencias] = useState([]);
  const [selectedOrigen, setSelectedOrigen] = useState('ALL');
  const [routeSearch, setRouteSearch] = useState('');
  const [isAgencyDropdownOpen, setIsAgencyDropdownOpen] = useState(false);
  const agencyDropdownRef = useRef(null);

  const getAvailableAgencies = (data = dbData) => {
    const agencies = data?.catalogos?.agencias || [];
    const allowedAgencies = empresa === 'ALL' ? null : COMPANY_AGENCY_KEYS[empresa];
    return agencies.filter(agency => !allowedAgencies || allowedAgencies.has(normalizeAgencyName(agency)));
  };

  const getAvailableOrigins = (data = dbData, agencies = getAvailableAgencies(data)) => {
    if (empresa === 'ALL') return data?.catalogos?.origenes || [];

    const agencySet = new Set(agencies);
    const origins = new Set();
    (data?.matriz_ruta_agencia || []).forEach(item => {
      if (agencySet.has(item.agencia) && item.origen) {
        origins.add(item.origen);
      }
    });
    return [...origins].sort((a, b) => a.localeCompare(b, 'es'));
  };

  const availableAgencies = useMemo(() => getAvailableAgencies(), [dbData, empresa]);
  const availableOrigins = useMemo(() => getAvailableOrigins(dbData, availableAgencies), [dbData, empresa, availableAgencies]);

  // Double scrollbar state and refs
  const topScrollRef = useRef(null);
  const tableScrollRef = useRef(null);
  const [tableContentWidth, setTableContentWidth] = useState(0);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const isSyncingScroll = useRef(false);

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

  // Log de Monitoreo de Montaje/Desmontaje
  useEffect(() => {
    console.log("[DEBUG DashboardOperacionesRural] MOUNTED");
    return () => {
      console.log("[DEBUG DashboardOperacionesRural] UNMOUNTED");
    };
  }, []);

  // Carga de datos de la API
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_URL}/api/v1/operaciones-rural`, {
        params: {
          fecha_inicio: fechaInicio,
          fecha_fin: fechaFin,
          empresa: empresa
        },
        headers: getHeaders()
      });

      const data = response.data;
      setDbData(data);

      // Auto-seleccionar todas las rutas por defecto solo si no había selección previa o si cambiaron
      if (data?.catalogos?.rutas) {
        setSelectedRutas(prev => {
          if (prev && prev.length > 0) {
            const intersection = prev.filter(r => data.catalogos.rutas.includes(r));
            return intersection.length > 0 ? intersection : data.catalogos.rutas;
          }
          return data.catalogos.rutas;
        });
      }

      // Auto-seleccionar todas las agencias por defecto
      if (data?.catalogos?.agencias) {
        const availableAgencies = getAvailableAgencies(data);
        setSelectedAgencias(prev => {
          if (prev && prev.length > 0) {
            const intersection = prev.filter(a => availableAgencies.includes(a));
            return intersection.length > 0 ? intersection : availableAgencies;
          }
          return availableAgencies;
        });
      }

      const availableOrigins = getAvailableOrigins(data, getAvailableAgencies(data));
      setSelectedOrigen(prev => (prev === 'ALL' || availableOrigins.includes(prev) ? prev : 'ALL'));
    } catch (err) {
      console.error(err);
      setError('Error al obtener las analíticas de operaciones rurales');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fechaInicio, fechaFin, empresa]);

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

  // Filtrado de datos en memoria para KPIs y tablas
  const getFilteredData = () => {
    if (!dbData) return { kpis: { total_ventas: 0, total_boletos: 0 }, matriz: [], origen: [], mensual: [] };

    // 1. Filtrar Matriz Rutas vs Agencia
    const filteredMatriz = dbData.matriz_ruta_agencia.filter(item => {
      const passRuta = selectedRutas.includes(item.ruta);
      const passAgencia = (selectedAgencia === 'ALL' || item.agencia === selectedAgencia) && selectedAgencias.includes(item.agencia);
      const passOrigen = selectedOrigen === 'ALL' || item.origen === selectedOrigen;
      return passRuta && passAgencia && passOrigen;
    });

    // Re-calcular KPIs
    const totalVentas = filteredMatriz.reduce((sum, item) => sum + item.ventas, 0);
    const totalBoletos = filteredMatriz.reduce((sum, item) => sum + (item.boletos || 0), 0);

    const totalVentasAllCompanies = dbData.kpis.total_ventas;
    const share = totalVentasAllCompanies > 0 ? ((totalVentas / totalVentasAllCompanies) * 100).toFixed(1) + "%" : "0%";

    // 2. Gráfico Origen Filtrado
    const origenMap = {};
    filteredMatriz.forEach(item => {
      const origen = item.origen || 'SIN ORIGEN';
      if (!origenMap[origen]) origenMap[origen] = { origen, ventas: 0, boletos: 0 };
      origenMap[origen].ventas += item.ventas || 0;
      origenMap[origen].boletos += item.boletos || 0;
    });
    const filteredOrigen = Object.values(origenMap)
      .filter(o => o.ventas > 0)
      .sort((a, b) => b.ventas - a.ventas);

    // 3. Gráfico Evolución Filtrado
    const totalVentasGlobal = dbData.kpis.total_ventas || 1;
    const ratio = totalVentas / totalVentasGlobal;
    const filteredMensual = dbData.evolucion_mensual.map(m => ({
      mes: m.mes,
      ventas: m.ventas * ratio,
      boletos: Math.round(m.boletos * ratio)
    }));

    return {
      kpis: {
        total_ventas: totalVentas,
        total_boletos: totalBoletos,
        share
      },
      matriz: filteredMatriz,
      origen: filteredOrigen,
      mensual: filteredMensual
    };
  };

  const filtered = getFilteredData();

  // Formateador de CLP
  const fmtCLP = (val) => {
    return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(val);
  };

  // Cerrar el dropdown de agencias cuando se hace clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (agencyDropdownRef.current && !agencyDropdownRef.current.contains(event.target)) {
        setIsAgencyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Controladores de scroll para sincronizar la barra superior e inferior
  const handleTopScroll = () => {
    if (!isSyncingScroll.current && topScrollRef.current && tableScrollRef.current) {
      isSyncingScroll.current = true;
      tableScrollRef.current.scrollLeft = topScrollRef.current.scrollLeft;
      isSyncingScroll.current = false;
    }
  };

  const handleTableScroll = () => {
    if (!isSyncingScroll.current && topScrollRef.current && tableScrollRef.current) {
      isSyncingScroll.current = true;
      topScrollRef.current.scrollLeft = tableScrollRef.current.scrollLeft;
      isSyncingScroll.current = false;
    }
  };

  // Medir dinámicamente el ancho de la tabla para el scroll superior
  useEffect(() => {
    if (!tableScrollRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const scrollWidth = entry.target.scrollWidth;
        const clientWidth = entry.target.clientWidth;
        setTableContentWidth(scrollWidth);
        setIsOverflowing(scrollWidth > clientWidth);
      }
    });

    resizeObserver.observe(tableScrollRef.current);

    const scrollWidth = tableScrollRef.current.scrollWidth;
    const clientWidth = tableScrollRef.current.clientWidth;
    setTableContentWidth(scrollWidth);
    setIsOverflowing(scrollWidth > clientWidth);

    return () => {
      resizeObserver.disconnect();
    };
  }, [filtered.matriz]);

  const toggleAllAgencies = (val) => {
    if (val) {
      setSelectedAgencias(availableAgencies);
    } else {
      setSelectedAgencias([]);
    }
  };

  const handleAgencyCheckbox = (agencia) => {
    if (!availableAgencies.includes(agencia)) return;
    setSelectedAgencias(prev => {
      if (prev.includes(agencia)) {
        return prev.filter(a => a !== agencia);
      } else {
        return [...prev, agencia];
      }
    });
  };

  // Lógica del filtro de rutas
  const toggleAllRoutes = (val) => {
    if (val) {
      setSelectedRutas(dbData?.catalogos?.rutas || []);
    } else {
      setSelectedRutas([]);
    }
  };

  const handleRouteCheckbox = (ruta) => {
    setSelectedRutas(prev => {
      if (prev.includes(ruta)) {
        return prev.filter(r => r !== ruta);
      } else {
        return [...prev, ruta];
      }
    });
  };

  useEffect(() => {
    setSelectedAgencias(prev => prev.filter(agencia => availableAgencies.includes(agencia)));
    if (selectedAgencia !== 'ALL' && !availableAgencies.includes(selectedAgencia)) {
      setSelectedAgencia('ALL');
    }
  }, [availableAgencies, selectedAgencia]);

  useEffect(() => {
    if (selectedOrigen !== 'ALL' && !availableOrigins.includes(selectedOrigen)) {
      setSelectedOrigen('ALL');
    }
  }, [availableOrigins, selectedOrigen]);

  // Reconstruir tabla Pivot (Matriz)
  const renderPivotTable = () => {
    if (!dbData || filtered.matriz.length === 0) {
      return (
        <div className="py-12 text-center text-[var(--text-secondary)] font-bold uppercase tracking-widest opacity-40">
          No hay datos para la combinación de filtros seleccionada
        </div>
      );
    }

    const agencias = [...new Set(filtered.matriz.map(d => d.agencia))].sort();
    const rutas = [...new Set(filtered.matriz.map(d => d.ruta))].sort();

    const pivotMap = {};
    filtered.matriz.forEach(d => {
      if (!pivotMap[d.ruta]) pivotMap[d.ruta] = {};
      pivotMap[d.ruta][d.agencia] = (pivotMap[d.ruta][d.agencia] || 0) + d.ventas;
    });

    return (
      <div className="flex flex-col">
        {/* Deslizador superior */}
        <div
          ref={topScrollRef}
          onScroll={handleTopScroll}
          className="overflow-x-scroll overflow-y-hidden w-full mb-3"
          style={{ height: '8px' }}
        >
          <div style={{ width: `${tableContentWidth}px`, height: '1px' }} />
        </div>

        {/* Contenedor de la tabla con deslizador inferior */}
        <div
          ref={tableScrollRef}
          onScroll={handleTableScroll}
          className="overflow-x-scroll max-h-[600px] overflow-y-auto custom-scrollbar"
        >
          <table className="w-full text-left border-separate border-spacing-y-1.5 font-sans">
            <thead>
              <tr>
                <th className="sticky top-0 z-10 px-5 py-3 font-black text-[10px] uppercase text-[var(--text-secondary)] tracking-wider bg-[var(--card-bg)] border border-[var(--border-color)] rounded-l-2xl">Ruta / Agencia</th>
                {agencias.map(a => (
                  <th key={a} className="sticky top-0 z-10 px-4 py-3 font-black text-[10px] uppercase text-[var(--text-secondary)] tracking-wider text-right bg-[var(--card-bg)] border-t border-b border-r border-[var(--border-color)]">{a}</th>
                ))}
                <th className="sticky top-0 z-10 px-5 py-3 font-black text-[10px] uppercase text-[var(--text-secondary)] tracking-wider text-right bg-[var(--card-bg)] border-t border-b border-r border-[var(--border-color)] rounded-r-2xl">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              {rutas.map(r => {
                let totalRuta = 0;
                return (
                  <tr key={r} className="hover-row transition-all">
                    <td className="px-5 py-3.5 font-bold text-xs text-[var(--text-primary)] bg-[var(--bg-secondary)]/[0.1] rounded-l-2xl border-l border-t border-b border-[var(--border-color)]">
                      {r}
                    </td>
                    {agencias.map(a => {
                      const v = pivotMap[r]?.[a] || 0;
                      totalRuta += v;
                      return (
                        <td key={a} className="px-4 py-3.5 text-right font-mono text-xs text-[var(--text-secondary)] bg-[var(--bg-secondary)]/[0.05] border-t border-b border-[var(--border-color)]">
                          {v > 0 ? fmtCLP(v) : <span className="opacity-20">-</span>}
                        </td>
                      );
                    })}
                    <td className="px-5 py-3.5 text-right font-bold text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 rounded-r-2xl border-r border-t border-b border-emerald-500/10">
                      {fmtCLP(totalRuta)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* CABECERA CON CONTROLES */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 mb-4">
        <PageTitle icon={MapPin} title="Control Operaciones Rural" subtitle="Matriz geográfica de rutas vs agencias de venta y orígenes" color="#3b82f6" />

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
              <option value="ALL">Todas las Empresas</option>
              <option value="Igi Llaima Rural">Igi Llaima Rural</option>
              <option value="Nar Bus">Nar Bus</option>
              <option value="Igi Llaima">Igi Llaima Express</option>
            </select>
          </div>

          {/* Rango de Fechas */}
          <div className="flex items-center gap-2 bg-[var(--card-bg)] border border-[var(--border-color)] px-3 py-2 rounded-2xl shadow-sm">
            <div 
              className="flex items-center gap-2 cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) {
                  try { input.showPicker(); } catch (err) {}
                }
              }}
            >
              <Calendar size={14} className="text-slate-500 cursor-pointer" />
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none cursor-pointer"
                onClick={(e) => {
                  try { e.target.showPicker(); } catch (err) {}
                }}
              />
            </div>
            <span className="text-slate-500 font-bold">/</span>
            <div 
              className="flex items-center gap-2 cursor-pointer"
              onClick={(e) => {
                const input = e.currentTarget.querySelector('input[type="date"]');
                if (input) {
                  try { input.showPicker(); } catch (err) {}
                }
              }}
            >
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="bg-transparent border-none text-[11px] font-bold text-[var(--text-primary)] outline-none cursor-pointer"
                onClick={(e) => {
                  try { e.target.showPicker(); } catch (err) {}
                }}
              />
            </div>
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

      {!dbData ? (
        <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
          <Loader2 size={40} className="text-blue-500 animate-spin" />
          <p className="text-slate-500 text-sm font-black uppercase tracking-widest animate-pulse">Cargando operaciones...</p>
        </div>
      ) : (
        <>
          {/* GRILLA DE METRICAS (KPIs) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Venta Total Rural', value: fmtCLP(filtered.kpis.total_ventas), color: 'text-blue-500', desc: 'Ventas filtradas netas' },
              { label: 'Boletos Emitidos', value: filtered.kpis.total_boletos.toLocaleString('es-CL'), color: 'text-emerald-500', desc: 'Registros de pasaje cargados' },
              { label: 'Participación', value: filtered.kpis.share, color: 'text-purple-500', desc: 'Participación del filtro actual' },
            ].map((stat, i) => (
              <div key={i} className={`bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-3xl shadow-sm relative overflow-hidden group transition-all duration-300 ${loading ? 'opacity-60' : ''}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-500 mb-1">{stat.label}</p>
                    <p className="text-2xl font-black text-[var(--text-primary)]">{stat.value}</p>
                    <p className="text-[10px] text-slate-500 font-bold mt-1">{stat.desc}</p>
                  </div>
                  <div className={`p-3 rounded-2xl bg-slate-500/5 ${stat.color} group-hover:scale-105 transition-transform`}>
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CUERPO CENTRAL: FILTROS LATERALES Y GRAFICOS */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* PANEL DE CONTROL DE FILTROS LATERAL */}
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-3xl shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
                  <Filter size={16} className="text-blue-500" />
                  <span className="text-xs font-black uppercase tracking-wider text-[var(--text-primary)]">Filtro por Rutas</span>
                </div>

                {/* Buscar y Acciones Rápidas */}
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] w-3.5 h-3.5 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Buscar ruta..."
                      value={routeSearch}
                      onChange={(e) => setRouteSearch(e.target.value)}
                      className="pl-9 pr-3 py-2 bg-[var(--bg-secondary)]/[0.3] border border-[var(--border-color)] rounded-xl text-xs text-[var(--text-primary)] w-full outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-[var(--text-secondary)]">
                    <button onClick={() => toggleAllRoutes(true)} className="hover:text-blue-500 transition cursor-pointer">Todas</button>
                    <button onClick={() => toggleAllRoutes(false)} className="hover:text-red-500 transition cursor-pointer">Ninguna</button>
                  </div>
                </div>

                {/* Lista de Checkboxes con Scroll */}
                <div className="max-h-[300px] overflow-y-auto space-y-1 bg-[var(--bg-secondary)]/[0.1] p-2 rounded-2xl border border-[var(--border-color)]">
                  {getSortedOptions(dbData?.catalogos?.rutas, selectedRutas, routeSearch).map(ruta => {
                    const isChecked = selectedRutas.map(String).includes(String(ruta));
                    return (
                      <label
                        key={ruta}
                        className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--bg-secondary)]/[0.2] cursor-pointer select-none transition"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleRouteCheckbox(ruta)}
                          className="w-3.5 h-3.5 rounded border-[var(--border-color)] text-blue-600 focus:ring-0 cursor-pointer"
                        />
                        <span className="text-[11px] font-bold text-[var(--text-secondary)] truncate">{ruta}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Filtros Dropdowns */}
              <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-3xl shadow-sm space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">Agencia Vende</label>
                  <select
                    value={selectedAgencia}
                    onChange={(e) => setSelectedAgencia(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--bg-secondary)]/[0.3] border border-[var(--border-color)] rounded-xl text-xs text-[var(--text-primary)] focus:border-blue-500 outline-none transition cursor-pointer"
                  >
                    <option value="ALL">Todas las Agencias</option>
                    {availableAgencies.map(a => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">Ciudad Origen</label>
                  <select
                    value={selectedOrigen}
                    onChange={(e) => setSelectedOrigen(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--bg-secondary)]/[0.3] border border-[var(--border-color)] rounded-xl text-xs text-[var(--text-primary)] focus:border-blue-500 outline-none transition cursor-pointer"
                  >
                    <option value="ALL">Todos los Orígenes</option>
                    {availableOrigins.map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* SECCION DE GRAFICOS */}
            <div className="lg:col-span-3 flex flex-col gap-6">
              {/* Gráfico 1: Ventas por Origen */}
              <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-3xl shadow-sm flex flex-col h-[380px] relative">
                {loading && (
                  <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex items-center justify-center z-10 rounded-3xl">
                    <Loader2 size={24} className="text-blue-500 animate-spin" />
                  </div>
                )}
                <div className="flex items-center gap-2 mb-4">
                  <MapPin size={14} className="text-blue-500" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-primary)]">Ventas por Ciudad de Origen</span>
                </div>
                <div className="flex-1 w-full min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={filtered.origen}>
                      <defs>
                        <linearGradient id="origenBarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.8} />
                          <stop offset="100%" stopColor="#0284c7" stopOpacity={0.15} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"} />
                      <XAxis dataKey="origen" stroke="var(--text-secondary)" fontSize={9} tickLine={false} />
                      <YAxis stroke="var(--text-secondary)" fontSize={9} tickLine={false} tickFormatter={v => `$${v / 1e6}M`} />
                      <Tooltip
                        contentStyle={{ backgroundColor: 'var(--card-bg)', backdropFilter: 'blur(12px)', borderColor: 'var(--border-color)', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', color: 'var(--text-primary)' }}
                        labelStyle={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: 11 }}
                        itemStyle={{ color: '#38bdf8', fontSize: 12, fontWeight: 'bold' }}
                        formatter={(val) => [fmtCLP(val), 'Ventas']}
                      />
                      <Bar dataKey="ventas" fill="url(#origenBarGrad)" stroke="#0284c7" strokeWidth={1} radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 2: Evolución Mensual */}
              <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-3xl shadow-sm flex flex-col h-[380px] relative">
                {loading && (
                  <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex items-center justify-center z-10 rounded-3xl">
                    <Loader2 size={24} className="text-emerald-500 animate-spin" />
                  </div>
                )}
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp size={14} className="text-emerald-500" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-primary)]">Evolución Mensual (Ingresos)</span>
                </div>
                <div className="flex-1 w-full min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={filtered.mensual}>
                      <defs>
                        <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <filter id="areaGlow" x="-20%" y="-20%" width="140%" height="140%">
                          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#10b981" floodOpacity="0.3" />
                        </filter>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"} />
                      <XAxis dataKey="mes" stroke="var(--text-secondary)" fontSize={10} tickLine={false} tickFormatter={formatMonth} />
                      <YAxis stroke="var(--text-secondary)" fontSize={10} tickLine={false} tickFormatter={v => `$${v / 1e6}M`} />
                      <Tooltip content={<CustomAreaTooltip />} />
                      <Area type="monotone" dataKey="ventas" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorVentas)" filter="url(#areaGlow)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* MATRIZ DE VENTAS RUTAS VS AGENCIA */}
          <div className="bg-[var(--card-bg)] rounded-[32px] border border-[var(--border-color)] shadow-2xl overflow-hidden relative backdrop-blur-md">
            {loading && (
              <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex items-center justify-center z-10">
                <Loader2 size={32} className="text-blue-500 animate-spin" />
              </div>
            )}
            <div className="p-8 border-b border-[var(--border-color)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-black/5">
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-6 bg-blue-600 rounded-full"></div>
                <h3 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-[0.2em]">Matriz Cruzada: Rutas vs Agencias de Venta</h3>
              </div>

              {/* Selector de Agencias Multi-select */}
              <div className="relative" ref={agencyDropdownRef}>
                <button
                  onClick={() => setIsAgencyDropdownOpen(!isAgencyDropdownOpen)}
                  className="px-4 py-2 bg-[var(--bg-secondary)]/[0.3] border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-primary)] hover:border-blue-500 transition flex items-center gap-2 cursor-pointer"
                >
                  <Filter size={14} className="text-blue-500" />
                  <span>
                    Agencias: {
                      selectedAgencias.length === availableAgencies.length
                        ? 'Todas'
                        : selectedAgencias.length === 0
                          ? 'Ninguna'
                          : `${selectedAgencias.length} sel.`
                    }
                  </span>
                  <svg className={`w-4 h-4 transition-transform ${isAgencyDropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isAgencyDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-[var(--card-bg)] border border-[var(--border-color)] shadow-2xl rounded-2xl p-4 z-20 space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-[var(--text-secondary)] border-b border-[var(--border-color)] pb-2">
                      <span>Seleccionar</span>
                      <div className="flex gap-2">
                        <button onClick={() => toggleAllAgencies(true)} className="hover:text-blue-500 transition cursor-pointer">Todas</button>
                        <span>|</span>
                        <button onClick={() => toggleAllAgencies(false)} className="hover:text-red-500 transition cursor-pointer">Ninguna</button>
                      </div>
                    </div>

                    <div className="max-h-[200px] overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                      {availableAgencies.map(agencia => {
                        const isChecked = selectedAgencias.includes(agencia);
                        return (
                          <label
                            key={agencia}
                            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--bg-secondary)]/[0.2] cursor-pointer select-none transition"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleAgencyCheckbox(agencia)}
                              className="w-3.5 h-3.5 rounded border-[var(--border-color)] text-blue-600 focus:ring-0 cursor-pointer"
                            />
                            <span className="text-[11px] font-bold text-[var(--text-secondary)] truncate">{agencia}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="p-6">
              {renderPivotTable()}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
};

export default DashboardOperacionesRural;
