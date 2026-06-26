import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, Calendar, Search, Download,
  DollarSign, Users, Package, Coins, Loader2, ArrowLeft, ArrowUpRight, ArrowDownRight, RefreshCw, BarChart3
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../../context/ThemeContext';
import { getBanosByDate } from '../../custodia/services/banoService';
import { getEncomiendasByDate, getEncargosByDate } from '../../custodia/services/custodiaService';
import { getEmpresas, getCajasRaw } from '../services/finanzasService';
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

/* ─── Mapeo Agencia → Empresa (igual que GastosSibus) ───────────────────── */
const COMPANY_AGENCIES = {
  'Santa Andrea': [
    'AG.CANETE', 'AG.CONTULMO', 'AG.LEBU', 'AG.LOSALAMOS', 'AG.LUMACO', 'AG.LUMACO2',
    'AG.PASTENE', 'AG.PUREN', 'AG.SAUCES', 'AG.TRAIGUEN', 'AG.TRAIGUEN ROT',
    'AG.VICTORIA HOSPITAL', 'AG.VICTORIA TERMINAL', 'AG.TEMUCO', 'APP IGILLAIMA RURAL',
    'CHILEPASAJES RURAL', 'OFI IGILLAIMA RURAL', 'SITIOWEB RURAL', 'TRAIGUENBOL',
    'VENTA RUTA RURAL',
  ],
  'IGI Llaima': [
    'AG.ALLEN', 'AG.CIPOLLETTI', 'AG.CUTRALCO', 'AG.PLOTTIER', 'AG.25MAYO',
    'AG.BAHIA', 'AG.CATRIEL', 'AG.SAN MARTIN', 'AG.CENTENARIO', 'AG.NEUQUEN',
    'AG.CHOELE CHOEL', 'AG.PUCON', 'AG.CONCEPCION', 'AG.CURACAUTIN',
    'AG.CURARREHUE', 'AG.RIO COLORADO', 'AG.GRAL.ROCA', 'AG.JUNIN', 'AG.LAS LAJAS',
    'AG.STAROSA', 'AG.VIEDMA', 'AG.VILLA REGINA', 'AG.VILLARRICA', 'AG.ZAPALA',
    'APP IGILLAIMA IGI', 'BAHIA BLANCA', 'CENTENARIO', 'CHILEPASAJES IGI',
    'RECORRIDO IGI', 'SITIOWEB IGI', 'AG.LOS ANGELES', 'RECORRIDO IGL',
  ],
  'Nar Bus': [
    'CHILEPASAJES NAR', 'PASAJEBUS NAR', 'RECORRIDO NAR', 'VALDIVIA', 'SITIOWEB NAR',
    'AG.P.LASCASAS1', 'AG.SAC', 'LOS.LAURELES', 'APP IGILLAIMA NAR', 'GORBEA',
    'APP NAR', 'LANCO_CENTRO', 'CARAHUE', 'CHOL CHOL', 'COLLIPULLI', 'LONCOCHE',
    'CUNCO_STGO', 'FREIRE', 'GALVARINO', 'MAFIL', 'MALALHUE', 'MELIPEUCO', 'NELTUME',
    'NVA.IMPERIAL', 'PANGUI TERMINAL', 'PANGUIPULLI', 'PITRUFQUEN', 'PTO.SAAVEDRA',
    'RADAL', 'RODOVIARIO TCO', 'RURAL', 'SANTIAGO', 'SANTIAGO BOL', 'VENTA RUTA',
  ],
};

const normalizeAgencyName = (value) =>
  String(value || '')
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

const getAgencyCompany = (agency) => {
  const key = normalizeAgencyName(agency);
  return Object.entries(COMPANY_AGENCY_KEYS).find(([, agencies]) => agencies.has(key))?.[0] || '';
};

const EMPRESA_OPTIONS = ['', ...Object.keys(COMPANY_AGENCIES)];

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
  const [cajasList, setCajasList] = useState([]);
  const [banosList, setBanosList] = useState([]);
  const [custodiaList, setCustodiaList] = useState([]);
  const [encargosList, setEncargosList] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [cajaSearchTerm, setCajaSearchTerm] = useState('');
  const [cajaCurrentPage, setCajaCurrentPage] = useState(1);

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
      // Parallel fetch for boxes, bath and custody data
      const [cajasRes, banosRes, custodiaRes, encargosRes] = await Promise.all([
        getCajasRaw(fechaInicio, fechaFin).catch(() => []),
        getBanosByDate(fechaInicio, fechaFin).catch(() => []),
        getEncomiendasByDate(fechaInicio, fechaFin).catch(() => []),
        getEncargosByDate(fechaInicio, fechaFin).catch(() => [])
      ]);

      setCajasList(cajasRes || []);
      setBanosList(banosRes || []);
      setCustodiaList(custodiaRes || []);
      setEncargosList(encargosRes || []);
    } catch (error) {
      console.error('Error fetching income data:', error);
      setCajasList([]);
      setBanosList([]);
      setCustodiaList([]);
      setEncargosList([]);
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
  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    } catch (e) {
      return dateStr;
    }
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

    // Filtrar por empresa usando mapeo nombreagencia → empresa (igual que GastosSibus)
    const matchesEmpresa = (record) => {
      if (!selectedEmpresa) return true;
      const empresa = getAgencyCompany(record.nombreagencia || record.empresa_nombre || record.empresa?.nombre || record.empresa || '');
      return empresa === selectedEmpresa;
    };

    // Cajas
    const filteredCajas = cajasList.filter(c => matchesYearMonth(c.fechafin) && matchesEmpresa(c));
    const cajasRev = filteredCajas.reduce((acc, c) => acc + (Number(c.total) || 0), 0);
    const cajasCount = filteredCajas.length;

    // Baños
    const filteredBanos = banosList.filter(b => matchesYearMonth(b.fecha) && matchesEmpresa(b));
    const banosRev = filteredBanos.reduce((acc, b) => acc + (Number(b.total) || 0), 0);
    const banosCount = filteredBanos.length;

    // Custodia
    const filteredCustodia = custodiaList.filter(c => matchesYearMonth(c.fecha) && matchesEmpresa(c));
    const custodiaRev = filteredCustodia.reduce((acc, c) => acc + (Number(c.total) || 0), 0);
    const custodiaCount = filteredCustodia.reduce((acc, cur) => acc + (Number(cur.cantidad) || 1), 0);

    // Encargos / encomiendas (Encomiendas)
    const filteredEncargos = encargosList.filter(e => matchesYearMonth(getEncargoDate(e)) && matchesEmpresa(e));
    const encargosRev = filteredEncargos.reduce((acc, e) => acc + getEncargoAmount(e), 0);
    const encargosCount = filteredEncargos.length;

    const combined = cajasRev + banosRev + custodiaRev + encargosRev;

    return {
      cajas: cajasRev,
      cajasCount,
      banos: banosRev,
      banosCount,
      custodia: custodiaRev,
      custodiaCount,
      encargos: encargosRev,
      encargosCount,
      total: combined
    };
  }, [cajasList, banosList, custodiaList, encargosList, selectedYear, selectedMonth, selectedEmpresa]);

  // Daily chronological aggregation for trends and Consolidated Table
  const dailyData = useMemo(() => {
    const map = {};
    const start = new Date(fechaInicio + 'T00:00:00');
    const end = new Date(fechaFin + 'T00:00:00');

    // Filtrar por empresa usando mapeo nombreagencia → empresa
    const matchesEmpresa = (record) => {
      if (!selectedEmpresa) return true;
      const empresa = getAgencyCompany(record.nombreagencia || record.empresa_nombre || record.empresa?.nombre || record.empresa || '');
      return empresa === selectedEmpresa;
    };

    // 1. Initialize all dates in range
    let current = new Date(start);
    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      const [y, m, d] = dateStr.split('-');
      map[dateStr] = {
        date: dateStr,
        displayDate: `${d}/${m}/${y}`,
        cajas: 0,
        banos: 0,
        custodia: 0,
        encargos: 0,
        total: 0
      };
      current.setDate(current.getDate() + 1);
    }

    // 2. Add Cajas Daily Sales
    cajasList.forEach(c => {
      if (!matchesEmpresa(c)) return;
      const dateStr = c.fechafin ? c.fechafin.split('T')[0] : null;
      if (dateStr && map[dateStr]) {
        map[dateStr].cajas += (Number(c.total) || 0);
      }
    });

    // 3. Add Baños Daily Sales
    banosList.forEach(b => {
      if (!matchesEmpresa(b)) return;
      const dateStr = b.fecha ? b.fecha.split('T')[0] : null;
      if (dateStr && map[dateStr]) {
        map[dateStr].banos += (Number(b.total) || 0);
      }
    });

    // 4. Add Custodia Daily Sales
    custodiaList.forEach(e => {
      if (!matchesEmpresa(e)) return;
      const dateStr = e.fecha ? e.fecha.split('T')[0].split(' ')[0] : null;
      if (dateStr && map[dateStr]) {
        map[dateStr].custodia += (Number(e.total) || 0);
      }
    });

    // 5. Add Encargos Daily Sales
    encargosList.forEach(e => {
      if (!matchesEmpresa(e)) return;
      const dateStr = getEncargoDate(e);
      if (dateStr && map[dateStr]) {
        map[dateStr].encargos += getEncargoAmount(e);
      }
    });

    // 6. Calculate combined daily total
    return Object.values(map).map(day => {
      day.total = day.cajas + day.banos + day.custodia + day.encargos;
      return day;
    }).sort((a, b) => b.date.localeCompare(a.date)); // Sort descending for table view
  }, [cajasList, banosList, custodiaList, encargosList, fechaInicio, fechaFin, selectedEmpresa]);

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

  // Pagination helper
  const paginatedData = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredDailyData.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredDailyData, currentPage]);

  const totalPages = Math.ceil(filteredDailyData.length / itemsPerPage);

  // Cajas details filter and pagination
  const filteredCajasList = useMemo(() => {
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

    // Filtrar por empresa usando mapeo nombreagencia → empresa
    const matchesEmpresa = (record) => {
      if (!selectedEmpresa) return true;
      const empresa = getAgencyCompany(record.nombreagencia || record.empresa_nombre || record.empresa?.nombre || record.empresa || '');
      return empresa === selectedEmpresa;
    };

    return cajasList.filter(c => {
      const matchesDate = matchesYearMonth(c.fechafin);
      const matchesEmp = matchesEmpresa(c);
      
      if (!matchesDate || !matchesEmp) return false;
      
      if (!cajaSearchTerm) return true;
      
      const term = cajaSearchTerm.toLowerCase();
      const name = (c.nombre || '').toLowerCase();
      const agency = (c.nombreagencia || '').toLowerCase();
      const id = String(c.idcaja || '');
      const idGlobal = (c.idcajaglobal || '').toLowerCase();
      
      return name.includes(term) || agency.includes(term) || id.includes(term) || idGlobal.includes(term);
    });
  }, [cajasList, cajaSearchTerm, selectedYear, selectedMonth, selectedEmpresa]);

  const cajaItemsPerPage = 10;
  const paginatedCajasList = useMemo(() => {
    const startIdx = (cajaCurrentPage - 1) * cajaItemsPerPage;
    return filteredCajasList.slice(startIdx, startIdx + cajaItemsPerPage);
  }, [filteredCajasList, cajaCurrentPage]);

  const cajaTotalPages = Math.ceil(filteredCajasList.length / cajaItemsPerPage);

  const handleExportCSV = () => {
    if (dailyData.length === 0) return;
    const headers = ['Fecha', 'Ingresos Cajas', 'Ingresos Baños', 'Ingresos Custodia', 'Ingresos Encomiendas', 'Total Diario'];
    const rows = dailyData.map(d => [
      d.displayDate,
      d.cajas,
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
        <PageTitle icon={Coins} title="Módulo de Ingresos" subtitle="Visualización consolidada de ingresos de cajas, baños, custodia y encomiendas." color="#10b981" />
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
            {EMPRESA_OPTIONS.map(emp => (
              <option key={emp} value={emp}>{emp || 'Todas'}</option>
            ))}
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        <StatCard
          icon={Coins}
          label="Total Ingresos Consolidados"
          value={formatCurrency(totals.total)}
          color="#60a5fa"
          loading={loading}
          subText="Cajas + Baños + Custodia + Encomiendas"
        />
        <StatCard
          icon={TrendingUp}
          label="Ingresos Cajas"
          value={formatCurrency(totals.cajas)}
          color="#60a5fa"
          loading={loading}
          subText={`${totals.cajasCount.toLocaleString()} cajas registradas`}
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
          label="Ingresos Encomiendas"
          value={formatCurrency(totals.encargos)}
          color="#2dd4bf"
          loading={loading}
          subText={`${totals.encargosCount.toLocaleString()} encomiendas registradas`}
        />
      </div>

      {/* CHARTS SECTION */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* CAJAS TREND CHART */}
        <div className="premium-card p-5 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <BarChart3 size={18} />
            </div>
            <div>
              <h3 className="text-[var(--text-primary)] text-lg font-bold">Tendencia de Cajas</h3>
              <p className="text-[var(--text-secondary)] text-xs">Ingresos diarios registrados desde cajas</p>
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
                    <linearGradient id="colorCajas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} />
                  <XAxis dataKey="displayDate" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} formatter={(val) => `$${(val / 1000000).toFixed(1)}M`} />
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
                  <Area type="monotone" dataKey="cajas" name="Cajas" stroke="#60a5fa" strokeWidth={2} fillOpacity={1} fill="url(#colorCajas)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-[var(--text-secondary)] font-semibold text-sm">
                No hay datos de cajas en el rango seleccionado
              </div>
            )}
          </div>
        </div>

        {/* OTHER INCOME TREND CHART */}
        <div className="premium-card p-5 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <BarChart3 size={18} />
            </div>
            <div>
              <h3 className="text-[var(--text-primary)] text-lg font-bold">Tendencia Otros Ingresos</h3>
              <p className="text-[var(--text-secondary)] text-xs">Banos, custodia y encomiendas por dia</p>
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
                    <linearGradient id="colorBanos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorCustodia" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#fbbf24" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorEncargos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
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
                  <Area type="monotone" dataKey="banos" name="Banos" stroke="#22c55e" strokeWidth={2} fillOpacity={1} fill="url(#colorBanos)" />
                  <Area type="monotone" dataKey="custodia" name="Custodia" stroke="#fbbf24" strokeWidth={2} fillOpacity={1} fill="url(#colorCustodia)" />
                  <Area type="monotone" dataKey="encargos" name="Encomiendas" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#colorEncargos)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-[var(--text-secondary)] font-semibold text-sm">
                No hay otros ingresos en el rango seleccionado
              </div>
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
                <th className="px-5 py-3.5 font-bold">Ingresos Cajas</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Baños</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Custodia</th>
                <th className="px-5 py-3.5 font-bold">Ingresos Encomiendas</th>
                <th className="px-5 py-3.5 font-bold">Total Diario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-10">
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
                    <td className="px-5 py-3.5 font-semibold text-sky-500 dark:text-sky-400">{formatCurrency(row.cajas)}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-500 dark:text-emerald-400">{formatCurrency(row.banos)}</td>
                    <td className="px-5 py-3.5 font-semibold text-amber-500 dark:text-amber-400">{formatCurrency(row.custodia)}</td>
                    <td className="px-5 py-3.5 font-semibold text-teal-500 dark:text-teal-400">{formatCurrency(row.encargos)}</td>
                    <td className="px-5 py-3.5 font-extrabold text-[var(--text-primary)] bg-[var(--brand-secondary)]/5">{formatCurrency(row.total)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-[var(--text-secondary)] font-medium">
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

      {/* DETALLE DE CAJAS TABLE */}
      <div className="premium-card p-5 mt-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
          <div>
            <h3 className="text-[var(--text-primary)] text-xl font-bold">Detalle de Cajas (Sesiones)</h3>
            <p className="text-[var(--text-secondary)] text-sm">Listado pormenorizado de las cajas abiertas y cerradas en el período</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              placeholder="Buscar por cajero, agencia, ID..."
              value={cajaSearchTerm}
              onChange={(e) => { setCajaSearchTerm(e.target.value); setCajaCurrentPage(1); }}
              className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 pl-9 pr-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[var(--bg-secondary)] border-b border-[var(--border-color)] text-[0.68rem] uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="px-5 py-3.5 font-bold">ID Caja / Global</th>
                <th className="px-5 py-3.5 font-bold">Agencia</th>
                <th className="px-5 py-3.5 font-bold">Cajero / Responsable</th>
                <th className="px-5 py-3.5 font-bold">Apertura</th>
                <th className="px-5 py-3.5 font-bold">Cierre</th>
                <th className="px-5 py-3.5 font-bold">Efectivo</th>
                <th className="px-5 py-3.5 font-bold">Tarjeta</th>
                <th className="px-5 py-3.5 font-bold">Total Ingreso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-10">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="animate-spin text-blue-500" size={20} />
                      <span className="text-[var(--text-secondary)] font-semibold">Cargando detalle de cajas...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedCajasList.length > 0 ? (
                paginatedCajasList.map((caja) => (
                  <tr
                    key={caja.idcajaglobal || `${caja.idcaja}-${caja.fechainicio}`}
                    className="hover-row transition-colors text-sm"
                  >
                    <td className="px-5 py-3.5 font-bold text-[var(--text-primary)]">
                      {caja.idcaja || 'N/A'} <span className="text-[var(--text-secondary)] text-xs block font-normal">{caja.idcajaglobal}</span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">{caja.nombreagencia || 'N/A'}</td>
                    <td className="px-5 py-3.5 text-[var(--text-primary)] font-medium">
                      {caja.nombre || 'N/A'} <span className="text-[var(--text-secondary)] text-xs block">{caja.rut || ''}</span>
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)] font-semibold">{formatDateTime(caja.fechainicio)}</td>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)] font-semibold">{formatDateTime(caja.fechafin)}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-500 dark:text-emerald-400">{formatCurrency(caja.efectivo || 0)}</td>
                    <td className="px-5 py-3.5 font-semibold text-blue-500 dark:text-blue-400">{formatCurrency(caja.tarjeta || 0)}</td>
                    <td className="px-5 py-3.5 font-extrabold text-[var(--text-primary)] bg-[var(--brand-secondary)]/5">{formatCurrency(caja.total || 0)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-[var(--text-secondary)] font-medium">
                    No se encontraron registros de cajas en este rango.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION PANEL */}
        {cajaTotalPages > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-4">
            <span className="text-xs text-[var(--text-secondary)] font-semibold">
              Mostrando página {cajaCurrentPage} de {cajaTotalPages} ({filteredCajasList.length} cajas)
            </span>

            <div className="flex gap-2">
              <button
                onClick={() => setCajaCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={cajaCurrentPage === 1}
                className="px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--card-bg)] border border-[var(--border-color)] rounded-lg cursor-pointer hover:bg-[var(--bg-secondary)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                Anterior
              </button>
              <button
                onClick={() => setCajaCurrentPage(prev => Math.min(prev + 1, cajaTotalPages))}
                disabled={cajaCurrentPage === cajaTotalPages}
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
