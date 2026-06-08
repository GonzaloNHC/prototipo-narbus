import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, Calendar, Search, Download,
  DollarSign, Users, Package, Coins, Loader2, ArrowLeft, ArrowUpRight, ArrowDownRight, RefreshCw, BarChart3, PieChart as PieChartIcon
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../../context/ThemeContext';
import { getViajes, getViajesStatsSummary, getViajesEspecialesBlancoStatsSummary, getViajesEspecialesBlanco } from '../../viajes/services/viajesService';
import { getBanosByDate } from '../../custodia/services/banoService';
import { getEncomiendasByDate, getEncargosByDate } from '../../custodia/services/custodiaService';
import { getOtros, getEmpresas } from '../services/finanzasService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';

/* ─── Sub-components ─────────────────────────────────────────────────────── */
const StatCard = ({ icon: Icon, label, value, color, loading, subText, trend }) => {
  return (
    <div className="premium-card p-5 hover:scale-[1.02] hover:shadow-xl transition-all duration-300">
      <div className="flex justify-between items-start mb-4">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center border"
          style={{
            backgroundColor: `${color}15`,
            borderColor: `${color}30`
          }}
        >
          <Icon size={22} style={{ color }} />
        </div>
        {trend && (
          <div
            className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full"
            style={{
              color: trend > 0 ? '#10b981' : '#f43f5e',
              backgroundColor: trend > 0 ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)',
            }}
          >
            {trend > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div>
        <p className="text-[var(--text-secondary)] text-[0.725rem] font-bold uppercase tracking-wider mb-1">
          {label}
        </p>
        {loading ? (
          <div className="h-8 w-3/5 rounded-lg bg-gray-500/10 animate-pulse mt-2" />
        ) : (
          <div className="flex items-baseline mt-1">
            <span className="text-[var(--text-primary)] text-2xl font-extrabold tracking-tight">{value}</span>
          </div>
        )}
      </div>
      {subText && (
        <div className="text-xs text-[var(--text-secondary)] font-semibold mt-3 pt-2 border-t border-[var(--border-color)]/20 truncate">
          {subText}
        </div>
      )}
    </div>
  );
};

const FinanzasIngresos = () => {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();

  const { inicio, fin } = getLastWeekDateRange();
  const [fechaInicio, setFechaInicio] = useState(inicio);
  const [fechaFin, setFechaFin] = useState(fin);
  const [loading, setLoading] = useState(true);
  const [empresas, setEmpresas] = useState([]);
  const [selectedEmpresa, setSelectedEmpresa] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');

  // Data state
  const [pasajesStats, setPasajesStats] = useState(null);
  const [viajesList, setViajesList] = useState([]);
  const [banosList, setBanosList] = useState([]);
  const [custodiaList, setCustodiaList] = useState([]);
  const [encargosList, setEncargosList] = useState([]);
  const [especialesBlancoStats, setEspecialesBlancoStats] = useState(null);
  const [especialesBlancoList, setEspecialesBlancoList] = useState([]);
  const [otrosList, setOtrosList] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleYearChange = (year) => {
    setSelectedYear(year);
    setCurrentPage(1);
    if (!year) {
      setFechaInicio('2025-01-01');
      setFechaFin('2026-12-31');
      return;
    }
    const month = selectedMonth || '';
    if (!month) {
      setFechaInicio(`${year}-01-01`);
      setFechaFin(`${year}-12-31`);
    } else {
      const lastDay = new Date(Number(year), Number(month), 0).getDate();
      setFechaInicio(`${year}-${month.padStart(2, '0')}-01`);
      setFechaFin(`${year}-${month.padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`);
    }
  };

  const handleMonthChange = (month) => {
    setSelectedMonth(month);
    setCurrentPage(1);
    if (!month) {
      const year = selectedYear || '2026';
      if (!selectedYear) {
        setFechaInicio('2025-01-01');
        setFechaFin('2026-12-31');
      } else {
        setFechaInicio(`${year}-01-01`);
        setFechaFin(`${year}-12-31`);
      }
      return;
    }
    const year = selectedYear || new Date().getFullYear().toString();
    const lastDay = new Date(Number(year), Number(month), 0).getDate();
    setFechaInicio(`${year}-${month.padStart(2, '0')}-01`);
    setFechaFin(`${year}-${month.padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`);
  };

  const handleDesdeChange = (val) => {
    setFechaInicio(val);
    setSelectedYear('');
    setSelectedMonth('');
    setCurrentPage(1);
  };

  const handleHastaChange = (val) => {
    setFechaFin(val);
    setSelectedYear('');
    setSelectedMonth('');
    setCurrentPage(1);
  };

  const fetchData = async () => {
    // Guard clause: do not perform fetch if dates are cleared/empty to prevent FastAPI 422 errors
    if (!fechaInicio || !fechaFin) return;

    setLoading(true);
    try {
      // Parallel fetch for journeys, bath and custody data
      const [viajesStatsRes, viajesRes, banosRes, custodiaRes, encargosRes, especialesStatsRes, especialesListRes, otrosRes] = await Promise.all([
        getViajesStatsSummary({ fecha_inicio: fechaInicio, fecha_fin: fechaFin }),
        getViajes({ fecha_inicio: fechaInicio, fecha_fin: fechaFin, limit: 10000 }),
        getBanosByDate(fechaInicio, fechaFin),
        getEncomiendasByDate(fechaInicio, fechaFin),
        getEncargosByDate(fechaInicio, fechaFin).catch(() => []),
        getViajesEspecialesBlancoStatsSummary({ fecha_inicio: fechaInicio, fecha_fin: fechaFin }),
        getViajesEspecialesBlanco({ fecha_inicio: fechaInicio, fecha_fin: fechaFin }),
        getOtros().catch(() => [])
      ]);

      setPasajesStats(viajesStatsRes);
      setViajesList(viajesRes.data || []);
      setBanosList(banosRes || []);
      setCustodiaList(custodiaRes || []);
      setEncargosList(encargosRes || []);
      setEspecialesBlancoStats(especialesStatsRes);
      setEspecialesBlancoList(especialesListRes || []);
      setOtrosList(otrosRes || []);
    } catch (error) {
      setPasajesStats(null);
      setViajesList([]);
      setBanosList([]);
      setCustodiaList([]);
      setEncargosList([]);
      setEspecialesBlancoStats(null);
      setEspecialesBlancoList([]);
      setOtrosList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getEmpresas().then(setEmpresas).catch(() => []);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fechaInicio, fechaFin]);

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

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(val);
  };
  const getEncargoDate = (record) => {
    const direct = record.fecha || record.fecha_envio || record.fecha_ingreso || record.fecha_recepcion || record.fecha_entrega || record.fecha_registro || record.fecha_creacion || record.created_at || record.cargado_en;
    if (direct) return String(direct).split('T')[0].split(' ')[0];

    const dynamicKey = Object.keys(record).find((key) => {
      const lower = key.toLowerCase();
      return lower.includes('fecha') || lower.includes('date') || lower.includes('created') || lower.includes('cargado');
    });

    const dynamicValue = dynamicKey ? record[dynamicKey] : null;
    return dynamicValue ? String(dynamicValue).split('T')[0].split(' ')[0] : null;
  };

  const getEncargoAmount = (record) => {
    return Number(record.total || record.valor_total || record.valor || record.monto_total || record.monto || record.precio || record.importe || record.neto || 0) || 0;
  };


  // ─── Mathematical Aggregations ───────────────────────────────────────────────
  const totals = useMemo(() => {
    // Helper to filter by year/month
    const matchesYearMonth = (dateStr) => {
      if (!dateStr) return false;
      const cleanDate = dateStr.split('T')[0].split(' ')[0];
      const parts = cleanDate.split('-');
      if (parts.length < 2) return false;
      const y = parts[0];
      const m = parts[1];
      const yearMatch = !selectedYear || y === selectedYear;
      const monthMatch = !selectedMonth || m === selectedMonth;
      return yearMatch && monthMatch;
    };

    // Filter company if selected
    const matchesEmpresa = (record) => {
      if (!selectedEmpresa) return true;
      const emp = record.empresa_nombre || record.empresa?.nombre || '';
      return emp.includes(selectedEmpresa);
    };

    // Pasajes (viajes)
    const filteredViajes = viajesList.filter(v => matchesYearMonth(v.fecha_salida) && matchesEmpresa(v));
    const viajesBoleteria = filteredViajes.reduce((acc, v) => {
      const val = parseFloat(String(v.venta).replace(/[^0-9.-]/g, '')) || 0;
      const valRuta = parseFloat(String(v.ven_ruta).replace(/[^0-9.-]/g, '')) || 0;
      return acc + (val - valRuta);
    }, 0);
    const viajesRuta = filteredViajes.reduce((acc, v) => {
      const valRuta = parseFloat(String(v.ven_ruta).replace(/[^0-9.-]/g, '')) || 0;
      return acc + valRuta;
    }, 0);
    const pasajesRev = viajesBoleteria + viajesRuta;

    // Especiales
    const filteredEspeciales = especialesBlancoList.filter(v => matchesYearMonth(v.fecha_salida) && matchesEmpresa(v));
    const especialesRev = filteredEspeciales.reduce((acc, v) => {
      const val = parseFloat(String(v.venta).replace(/[^0-9.-]/g, '')) || 0;
      return acc + val;
    }, 0);
    const especialesCount = filteredEspeciales.length;
    const especialesBoletos = filteredEspeciales.reduce((acc, v) => {
      const val = parseFloat(String(v.boletos).replace(/[^0-9.-]/g, '')) || 0;
      return acc + val;
    }, 0);

    // Baños
    const filteredBanos = banosList.filter(b => matchesYearMonth(b.fecha) && matchesEmpresa(b));
    const banosRev = filteredBanos.reduce((acc, b) => acc + (Number(b.total) || 0), 0);
    const banosCount = filteredBanos.length;

    // Custodia
    const filteredCustodia = custodiaList.filter(c => matchesYearMonth(c.fecha) && matchesEmpresa(c));
    const custodiaRev = filteredCustodia.reduce((acc, c) => acc + (Number(c.total) || 0), 0);
    const custodiaCount = filteredCustodia.reduce((acc, cur) => acc + (Number(cur.cantidad) || 1), 0);

    // Encargos / encomiendas
    const filteredEncargos = encargosList.filter(e => matchesYearMonth(getEncargoDate(e)) && matchesEmpresa(e));
    const encargosRev = filteredEncargos.reduce((acc, e) => acc + getEncargoAmount(e), 0);
    const encargosCount = filteredEncargos.length;

    // Otros (already filtered by date range earlier)
    const filteredOtros = otrosList.filter(o => {
      if (!o.fecha) return false;
      const f = o.fecha.split('T')[0];
      return f >= fechaInicio && f <= fechaFin && matchesEmpresa(o);
    });
    const otrosRev = filteredOtros.reduce((acc, cur) => {
      const amount = parseFloat(cur.debito) > 0 ? parseFloat(cur.debito) : parseFloat(cur.credito);
      return acc + amount;
    }, 0);

    const combined = pasajesRev + especialesRev + banosRev + custodiaRev + encargosRev + otrosRev;

    // Total boletos from viajes
    const viajesBoletos = filteredViajes.reduce((acc, v) => {
      const b = parseFloat(String(v.boletos).replace(/[^0-9.-]/g, '')) || 0;
      return acc + b;
    }, 0);

    return {
      pasajes: pasajesRev,
      pasajesBoleteria: viajesBoleteria,
      pasajesRuta: viajesRuta,
      especiales: especialesRev,
      especialesCount,
      banos: banosRev,
      custodia: custodiaRev,
      encargos: encargosRev,
      otros: otrosRev,
      total: combined,
      boletosCount: viajesBoletos + especialesBoletos,
      banosCount: banosCount,
      custodiaCount: custodiaCount,
      encargosCount,
      otrosCount: filteredOtros.length,
      viajesCount: filteredViajes.length + filteredEspeciales.length
    };
  }, [viajesList, especialesBlancoList, banosList, custodiaList, encargosList, otrosList, selectedYear, selectedMonth, selectedEmpresa, fechaInicio, fechaFin]);

  // Daily chronological aggregation for trends and Consolidated Table
  const dailyData = useMemo(() => {
    const map = {};
    const start = new Date(fechaInicio + 'T00:00:00');
    const end = new Date(fechaFin + 'T00:00:00');

    // Helper to match company
    const matchesEmpresa = (record) => {
      if (!selectedEmpresa) return true;
      const emp = record.empresa_nombre || record.empresa?.nombre || '';
      return emp.includes(selectedEmpresa);
    };

    // 1. Initialize all dates in range
    let current = new Date(start);
    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      const [y, m, d] = dateStr.split('-');
      map[dateStr] = {
        date: dateStr,
        displayDate: `${d}/${m}/${y}`,
        pasajes: 0,
        especiales: 0,
        banos: 0,
        custodia: 0,
        encargos: 0,
        otros: 0,
        total: 0
      };
      current.setDate(current.getDate() + 1);
    }

    // 2. Add Pasajes (Viajes) Daily Sales
    viajesList.forEach(v => {
      if (!matchesEmpresa(v)) return;
      const dateStr = v.fecha_salida;
      if (map[dateStr]) {
        const cleanVal = (val) => {
          if (!val) return 0;
          if (typeof val === 'number') return val;
          return parseFloat(String(val).replace(/[^0-9.-]/g, '')) || 0;
        };
        const totalVenta = cleanVal(v.venta);
        map[dateStr].pasajes += totalVenta;
      }
    });

    // 3. Add Especiales / Blanco Daily Sales
    especialesBlancoList.forEach(v => {
      if (!matchesEmpresa(v)) return;
      const dateStr = v.fecha_salida;
      if (map[dateStr]) {
        const cleanVal = (val) => {
          if (!val) return 0;
          if (typeof val === 'number') return val;
          return parseFloat(String(val).replace(/[^0-9.-]/g, '')) || 0;
        };
        const totalVenta = cleanVal(v.venta);
        map[dateStr].especiales += totalVenta;
      }
    });

    // 4. Add Baños Daily Sales
    banosList.forEach(b => {
      if (!matchesEmpresa(b)) return;
      const dateStr = b.fecha ? b.fecha.split('T')[0] : null;
      if (dateStr && map[dateStr]) {
        map[dateStr].banos += (Number(b.total) || 0);
      }
    });

    // 5. Add Custodia Daily Sales
    custodiaList.forEach(e => {
      if (!matchesEmpresa(e)) return;
      const dateStr = e.fecha ? e.fecha.split('T')[0].split(' ')[0] : null;
      if (dateStr && map[dateStr]) {
        map[dateStr].custodia += (Number(e.total) || 0);
      }
    });

    // 6. Add Encargos Daily Sales
    encargosList.forEach(e => {
      if (!matchesEmpresa(e)) return;
      const dateStr = getEncargoDate(e);
      if (dateStr && map[dateStr]) {
        map[dateStr].encargos += getEncargoAmount(e);
      }
    });

    // 7. Add Otros Daily Sales
    otrosList.forEach(o => {
      if (!matchesEmpresa(o)) return;
      if (!o.fecha) return;
      const dateStr = o.fecha.split('T')[0];
      if (map[dateStr]) {
        const amount = parseFloat(o.debito) > 0 ? parseFloat(o.debito) : parseFloat(o.credito);
        map[dateStr].otros += amount;
      }
    });

    // 8. Calculate combined daily total
    return Object.values(map).map(day => {
      day.total = day.pasajes + day.especiales + day.banos + day.custodia + day.encargos + day.otros;
      return day;
    }).sort((a, b) => b.date.localeCompare(a.date)); // Sort descending for table view
  }, [viajesList, especialesBlancoList, banosList, custodiaList, encargosList, otrosList, fechaInicio, fechaFin, selectedEmpresa]);

  const filteredDailyData = useMemo(() => {
    return dailyData.filter(d => {
      if (!searchTerm && !selectedYear && !selectedMonth) return true;
      const matchesSearch = !searchTerm || d.displayDate.toLowerCase().includes(searchTerm.toLowerCase()) || d.date.includes(searchTerm);
      const matchesYear = !selectedYear || d.date.startsWith(selectedYear);
      const matchesMonth = !selectedMonth || d.date.slice(5, 7) === selectedMonth;
      return matchesSearch && matchesYear && matchesMonth;
    });
  }, [dailyData, searchTerm, selectedYear, selectedMonth]);

  // Chart data in ascending chronological order
  const chartTrendData = useMemo(() => {
    return [...filteredDailyData].reverse();
  }, [filteredDailyData]);

  const pieChartData = useMemo(() => [
    { name: 'Pasajes Línea', value: totals.pasajes, color: '#60a5fa' },
    { name: 'Especiales / Blanco', value: totals.especiales, color: '#a78bfa' },
    { name: 'Baños', value: totals.banos, color: '#34d399' },
    { name: 'Custodia', value: totals.custodia, color: '#fbbf24' },
    { name: 'Encargos', value: totals.encargos, color: '#2dd4bf' },
    { name: 'Otros Ingresos', value: totals.otros, color: '#f472b6' }
  ].filter(d => d.value > 0), [totals]);

  // Pagination helper
  const paginatedData = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredDailyData.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredDailyData, currentPage]);

  const totalPages = Math.ceil(filteredDailyData.length / itemsPerPage);

  const handleExportCSV = () => {
    if (dailyData.length === 0) return;
    const headers = ['Fecha', 'Ingresos Pasajes Línea', 'Ingresos Especiales y Blanco', 'Ingresos Baños', 'Ingresos Custodia', 'Total Diario'];
    const rows = dailyData.map(d => [
      d.displayDate,
      d.pasajes,
      d.especiales,
      d.banos,
      d.custodia,
      d.encargos,
      d.total
    ]);
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `reporte_ingresos_${fechaInicio}_a_${fechaFin}.csv`;
    link.click();
  };

  const MONTHS = [
    { v: '', l: 'Todos' }, { v: '01', l: 'Enero' }, { v: '02', l: 'Febrero' },
    { v: '03', l: 'Marzo' }, { v: '04', l: 'Abril' }, { v: '05', l: 'Mayo' },
    { v: '06', l: 'Junio' }, { v: '07', l: 'Julio' }, { v: '08', l: 'Agosto' },
    { v: '09', l: 'Septiembre' }, { v: '10', l: 'Octubre' }, { v: '11', l: 'Noviembre' },
    { v: '12', l: 'Diciembre' }
  ];
  const YEARS = ['', ...Array.from({ length: 5 }, (_, i) => (new Date().getFullYear() - i).toString())];

  return (
    <div
      className="p-6 md:p-8 min-h-screen text-[var(--text-primary)] transition-all duration-500"
      style={{
        background: isDarkMode
          ? 'radial-gradient(circle at top right, #1e1b4b 0%, #020617 100%)'
          : 'var(--bg-secondary)'
      }}
    >
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem' }}>
        <PageTitle icon={Coins} title="Módulo de Ingresos" subtitle="Visualización consolidada de ingresos de pasajes (viajes), baños y custodia." color="#10b981" />
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.25rem' }}>
          <button
            onClick={handleExportCSV}
            disabled={loading || dailyData.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 text-blue-500 rounded-xl hover:bg-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold transition-all duration-200 cursor-pointer"
          >
            <Download size={16} /> Exportar CSV
          </button>
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center justify-center w-10 h-10 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 rounded-xl disabled:opacity-50 transition-all duration-200 cursor-pointer"
            title="Actualizar Datos"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ═══ FILTER BAR ═══ */}
      <div className="premium-card p-5 mb-6 flex flex-wrap gap-4 items-end">
        {/* Empresa */}
        <div className="flex flex-col gap-1.5 min-w-[150px] flex-1 sm:flex-initial">
          <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider">Empresa</label>
          <select
            value={selectedEmpresa}
            onChange={e => setSelectedEmpresa(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          >
            <option value="">Todas</option>
            {empresas.map(emp => <option key={emp.id} value={emp.nombre}>{emp.nombre}</option>)}
          </select>
        </div>

        {/* Fecha inicio */}
        <div 
          className="flex flex-col gap-1.5 min-w-[130px] flex-1 sm:flex-initial cursor-pointer"
          onClick={(e) => {
            const input = e.currentTarget.querySelector('input[type="date"]');
            if (input) {
              try { input.showPicker(); } catch (err) {}
            }
          }}
        >
          <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer">Desde</label>
          <input
            type="date"
            value={fechaInicio}
            onChange={e => handleDesdeChange(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            style={{ colorScheme: isDarkMode ? 'dark' : 'light' }}
          />
        </div>

        {/* Fecha fin */}
        <div 
          className="flex flex-col gap-1.5 min-w-[130px] flex-1 sm:flex-initial cursor-pointer"
          onClick={(e) => {
            const input = e.currentTarget.querySelector('input[type="date"]');
            if (input) {
              try { input.showPicker(); } catch (err) {}
            }
          }}
        >
          <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider cursor-pointer">Hasta</label>
          <input
            type="date"
            value={fechaFin}
            onChange={e => handleHastaChange(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            style={{ colorScheme: isDarkMode ? 'dark' : 'light' }}
          />
        </div>

        {/* Año */}
        <div className="flex flex-col gap-1.5 min-w-[100px] flex-1 sm:flex-initial">
          <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider">Año</label>
          <select
            value={selectedYear}
            onChange={e => handleYearChange(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          >
            {YEARS.map(y => <option key={y} value={y}>{y || 'Todos'}</option>)}
          </select>
        </div>

        {/* Mes */}
        <div className="flex flex-col gap-1.5 min-w-[120px] flex-1 sm:flex-initial">
          <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider">Mes</label>
          <select
            value={selectedMonth}
            onChange={e => handleMonthChange(e.target.value)}
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          >
            {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
          </select>
        </div>

        {/* Búsqueda */}
        <div className="flex flex-col gap-1.5 min-w-[200px] flex-1">
          <label className="text-[0.7rem] font-extrabold text-[var(--text-secondary)] uppercase tracking-wider">Búsqueda rápida</label>
          <div className="relative w-full">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
            <input
              type="text"
              placeholder="Buscar por fecha..."
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 pl-9 pr-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        <StatCard
          icon={Coins}
          label="Total Ingresos Consolidados"
          value={formatCurrency(totals.total)}
          color="#60a5fa"
          loading={loading}
          subText={`Pasajes + Especiales + Baños + Custodia + Otros`}
        />
        <StatCard
          icon={TrendingUp}
          label="Ingresos Pasajes (Línea)"
          value={formatCurrency(totals.pasajes)}
          color="#60a5fa"
          loading={loading}
          subText={`Oficina: ${formatCurrency(totals.pasajesBoleteria)} | Ruta: ${formatCurrency(totals.pasajesRuta)}`}
        />
        <StatCard
          icon={ArrowUpRight}
          label="Ingresos Especiales y Blanco"
          value={formatCurrency(totals.especiales)}
          color="#a78bfa"
          loading={loading}
          subText={`${totals.especialesCount} viajes registrados`}
        />
        <StatCard
          icon={Users}
          label="Ingresos Baños"
          value={formatCurrency(totals.banos)}
          color="#34d399"
          loading={loading}
          subText={`${totals.banosCount.toLocaleString()} accesos registrados`}
        />
        <StatCard
          icon={Package}
          label="Ingresos Custodia"
          value={formatCurrency(totals.custodia)}
          color="#fbbf24"
          loading={loading}
          subText={`${totals.custodiaCount.toLocaleString()} paquetes custodiados`}
        />
        <StatCard
          icon={Package}
          label="Ingresos Encargos"
          value={formatCurrency(totals.encargos)}
          color="#2dd4bf"
          loading={loading}
          subText={`${totals.encargosCount.toLocaleString()} encomiendas registradas`}
        />
        <StatCard
          icon={Coins}
          label="Otros Ingresos (Defontana)"
          value={formatCurrency(totals.otros)}
          color="#f472b6"
          loading={loading}
          subText={`${totals.otrosCount.toLocaleString()} movimientos registrados`}
        />
      </div>

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* DAILY TREND CHART */}
        <div className="premium-card p-5 lg:col-span-8 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <BarChart3 size={18} />
            </div>
            <div>
              <h3 className="text-[var(--text-primary)] text-lg font-bold">Tendencia de Ingresos Diarios</h3>
              <p className="text-[var(--text-secondary)] text-xs">Comparativa diaria de los canales de ingresos</p>
            </div>
          </div>

          <div className="h-[320px] w-full relative">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="animate-spin text-blue-500" size={32} />
              </div>
            ) : chartTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartTrendData}>
                  <defs>
                    <linearGradient id="colorPasajes" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorEspeciales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorBanos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorCustodia" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#fbbf24" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorEncargos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorOtros" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f472b6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#f472b6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} />
                  <XAxis dataKey="displayDate" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} formatter={(val) => `$${(val / 1000)}k`} />
                  <Tooltip
                    contentStyle={{
                      background: isDarkMode ? '#0f172a' : '#fff',
                      borderRadius: 12,
                      border: '1px solid var(--border-color)',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                      color: 'var(--text-primary)'
                    }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                    formatter={(value) => formatCurrency(value)}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="pasajes" name="Pasajes Línea" stroke="#60a5fa" strokeWidth={2} fillOpacity={1} fill="url(#colorPasajes)" />
                  <Area type="monotone" dataKey="especiales" name="Especiales / Blanco" stroke="#a78bfa" strokeWidth={2} fillOpacity={1} fill="url(#colorEspeciales)" />
                  <Area type="monotone" dataKey="banos" name="Baños" stroke="#34d399" strokeWidth={2} fillOpacity={1} fill="url(#colorBanos)" />
                  <Area type="monotone" dataKey="custodia" name="Custodia" stroke="#fbbf24" strokeWidth={2} fillOpacity={1} fill="url(#colorCustodia)" />
                  <Area type="monotone" dataKey="encargos" name="Encargos" stroke="#2dd4bf" strokeWidth={2} fillOpacity={1} fill="url(#colorEncargos)" />
                  <Area type="monotone" dataKey="otros" name="Otros Ingresos" stroke="#f472b6" strokeWidth={2} fillOpacity={1} fill="url(#colorOtros)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-[var(--text-secondary)] font-semibold text-sm">
                No hay datos en el rango seleccionado
              </div>
            )}
          </div>
        </div>

        {/* PIE CHART DISTRIBUTION */}
        <div className="premium-card p-5 lg:col-span-4 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <PieChartIcon size={18} />
            </div>
            <div>
              <h3 className="text-[var(--text-primary)] text-lg font-bold">Distribución de Ingresos</h3>
              <p className="text-[var(--text-secondary)] text-xs">Participación por canal de negocio</p>
            </div>
          </div>

          <div className="h-[320px] w-full flex items-center justify-center relative">
            {loading ? (
              <Loader2 className="animate-spin text-blue-500" size={32} />
            ) : pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={105}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{
                      background: isDarkMode ? '#0f172a' : '#fff',
                      border: '1px solid var(--border-color)',
                      borderRadius: 12,
                      color: 'var(--text-primary)'
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-[var(--text-secondary)] font-semibold text-sm">No hay datos suficientes</div>
            )}
          </div>
        </div>
      </div>

      {/* CONSOLIDATED TABLE */}
      <div className="premium-card p-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
          <div>
            <h3 className="text-[var(--text-primary)] text-xl font-bold">Detalle de Ingresos Diarios</h3>
            <p className="text-[var(--text-secondary)] text-sm">Historial cronológico consolidado por fecha</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              placeholder="Buscar por fecha..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 pl-9 pr-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[var(--bg-secondary)] border-b border-[var(--border-color)] text-[0.68rem] uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="px-5 py-3.5 font-bold">Fecha</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Pasajes (Línea)</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Especiales/Blanco</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Baños</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Custodia</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Encargos</th>
                <th className="px-5 py-3.5 font-bold">Total Diario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-10">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="animate-spin text-blue-500" size={20} />
                      <span className="text-[var(--text-secondary)] font-semibold">Cargando consolidado de ingresos...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedData.length > 0 ? (
                paginatedData.map((row) => (
                  <tr
                    key={row.date}
                    className="hover-row transition-colors text-sm"
                  >
                    <td className="px-5 py-3.5 font-bold text-[var(--text-primary)]">{row.displayDate}</td>
                    <td className="px-5 py-3.5 font-semibold text-sky-500 dark:text-sky-400">{formatCurrency(row.pasajes)}</td>
                    <td className="px-5 py-3.5 font-semibold text-violet-500 dark:text-violet-400">{formatCurrency(row.especiales)}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-500 dark:text-emerald-400">{formatCurrency(row.banos)}</td>
                    <td className="px-5 py-3.5 font-semibold text-amber-500 dark:text-amber-400">{formatCurrency(row.custodia)}</td>
                    <td className="px-5 py-3.5 font-semibold text-teal-500 dark:text-teal-400">{formatCurrency(row.encargos)}</td>
                    <td className="px-5 py-3.5 font-extrabold text-[var(--text-primary)] bg-[var(--brand-secondary)]/5">{formatCurrency(row.total)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-[var(--text-secondary)] font-medium">
                    No se encontraron registros de ingresos en este rango.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION PANEL */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-4">
            <span className="text-xs text-[var(--text-secondary)] font-semibold">
              Mostrando página {currentPage} de {totalPages} ({filteredDailyData.length} días)
            </span>

            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--card-bg)] border border-[var(--border-color)] rounded-lg cursor-pointer hover:bg-[var(--bg-secondary)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                Anterior
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--card-bg)] border border-[var(--border-color)] rounded-lg cursor-pointer hover:bg-[var(--bg-secondary)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinanzasIngresos;
