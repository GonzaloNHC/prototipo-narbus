import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, Calendar, CircleDollarSign, FileText, Loader2, RefreshCw,
  Search, Store, UserRound, Wallet
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { useTheme } from '../../../context/ThemeContext';
import { dispatchDefontanaWorkflow, getBancos, getCaja, getDefontanaWorkflowStatus, getSibusGastosIngresos } from '../services/finanzasService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';

const StatCard = ({ icon: Icon, label, value, detail, color, loading }) => (
  <div className="premium-card p-5 hover:scale-[1.02] hover:shadow-xl transition-all duration-300">
    <div className="flex justify-between items-start mb-4">
      <div 
        className="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0" 
        style={{ 
          backgroundColor: `${color}15`, 
          borderColor: `${color}30` 
        }}
      >
        <Icon size={20} style={{ color }} />
      </div>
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
    {detail && (
      <div className="text-xs text-[var(--text-secondary)] font-semibold mt-3 pt-2 border-t border-[var(--border-color)]/20 truncate">
        {detail}
      </div>
    )}
  </div>
);

const parseAmount = (value) => {
  const parsed = Number.parseFloat(String(value ?? 0).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

const getRecordDate = (item) => {
  const value = item.fecha_consulta || item.fecha || item.fecha_movimiento || item.fecha_registro || item.created_at || item.cargado_en;
  return value ? String(value).slice(0, 10) : '';
};

const getRecordOrigin = (item) => item.origen || item.origen_datos || item.source || 'Sibus';

const firstValue = (record, keys, fallback = '') => {
  const key = keys.find((candidate) => record?.[candidate] !== undefined && record?.[candidate] !== null && record?.[candidate] !== '');
  return key ? record[key] : fallback;
};

const getExternalExpenseAmount = (record) => {
  const movementType = [
    record.tipo, record.tipo_movimiento, record.tipo_mov, record.movimiento,
    record.clase, record.categoria,
  ].map(value => String(value ?? '').toLowerCase()).join(' ');

  if (!/(egreso|gasto|salida)/.test(movementType)) return 0;

  const amountFields = [
    'monto_egreso', 'valor_egreso', 'total_egreso', 'egreso', 'gasto',
    'salida', 'cargo', 'abono', 'debito', 'credito', 'debe', 'haber',
    'monto_debito', 'monto_credito', 'monto', 'valor', 'importe', 'total', 'neto',
  ];

  return amountFields.reduce((max, key) => Math.max(max, Math.abs(parseAmount(record?.[key]))), 0);
};

const normalizeExternalExpense = (record, source, index) => {
  const amount = getExternalExpenseAmount(record);
  if (amount <= 0) return null;

  const dateValue = firstValue(record, [
    'fecha', 'fecha_movimiento', 'fecha_registro', 'fecha_contable',
    'fecha_documento', 'created_at', 'cargado_en',
  ]);
  const id = firstValue(record, [
    'id', 'id_caja', 'id_banco', 'id_movimiento', 'id_transaccion',
    'folio', 'numero', 'nro_documento', 'documento',
  ], index);
  const cuenta = firstValue(record, [
    'cuenta', 'cuenta_nombre', 'nombre_cuenta', 'banco', 'banco_nombre',
    'caja', 'caja_nombre', 'nombre_caja',
  ]);

  return {
    ...record,
    id_ingrega_age: `Defontana-${source}-${id}`,
    fecha_consulta: dateValue,
    hora: firstValue(record, ['hora', 'hora_movimiento'], dateValue ? String(dateValue).slice(11, 19) : ''),
    agencia: firstValue(record, [
      'agencia', 'agencia_nombre', 'sucursal', 'oficina', 'centro_costo',
      'empresa_nombre', 'empresa', 'nombre_empresa',
    ], record?.empresa?.nombre || cuenta || 'Sin agencia'),
    concepto: firstValue(record, [
      'concepto', 'tipo_movimiento', 'tipo', 'categoria', 'cuenta_contable',
      'glosa', 'descripcion',
    ], source),
    comentario: firstValue(record, [
      'comentario', 'observacion', 'observaciones', 'descripcion', 'detalle',
      'glosa', 'referencia', 'documento',
    ], '-'),
    monto: amount,
    usuario: firstValue(record, ['usuario', 'usuario_nombre', 'creado_por', 'responsable'], '-'),
    idcajaglobal: firstValue(record, ['idcajaglobal', 'id_caja_global', 'id_caja', 'id_banco', 'cuenta_id'], '-'),
    origen: 'Defontana',
    fuente_financiera: source,
    tipo: 'E',
    en_lista_agencia: true,
  };
};

const formatCurrency = (value) => new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
}).format(value || 0);

const formatDate = (value) => {
  if (!value) return '-';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
};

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

const getAgencyCompany = (agency) => {
  const key = normalizeAgencyName(agency);
  return Object.entries(COMPANY_AGENCY_KEYS).find(([, agencies]) => agencies.has(key))?.[0] || '';
};

const FinanzasGastosSibus = () => {
  const { isDarkMode } = useTheme();
  const { inicio, fin } = getLastWeekDateRange();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [fechaInicio, setFechaInicio] = useState(inicio);
  const [fechaFin, setFechaFin] = useState(fin);
  const [selectedEmpresa, setSelectedEmpresa] = useState('');
  const [selectedAgencia, setSelectedAgencia] = useState('');
  const [selectedConcepto, setSelectedConcepto] = useState('');
  const [selectedOrigen, setSelectedOrigen] = useState('');
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [workflowMessage, setWorkflowMessage] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sibusData, cajaData, bancosData] = await Promise.all([
        getSibusGastosIngresos({ tipo: 'E' }).catch(() => []),
        getCaja().catch(() => []),
        getBancos().catch(() => []),
      ]);

      const sibusRecords = Array.isArray(sibusData)
        ? sibusData
          .filter(item => item.en_lista_agencia === true && item.tipo === 'E')
          .map(item => ({ ...item, origen: getRecordOrigin(item) }))
        : [];
      const cajaRecords = (Array.isArray(cajaData) ? cajaData : [])
        .map((item, index) => normalizeExternalExpense(item, 'Caja', index))
        .filter(Boolean);
      const bancoRecords = (Array.isArray(bancosData) ? bancosData : [])
        .map((item, index) => normalizeExternalExpense(item, 'Banco', index))
        .filter(Boolean);

      setRecords([...sibusRecords, ...cajaRecords, ...bancoRecords]);
    } catch (error) {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const waitForDefontanaWorkflow = async () => {
    const maxAttempts = 80;
    const intervalMs = 15000;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const run = await getDefontanaWorkflowStatus();
      if (run.status === 'completed') {
        if (run.conclusion === 'success') {
          setWorkflowMessage('Defontana actualizado correctamente. Refrescando datos...');
          await fetchData();
        } else {
          setWorkflowMessage(`Defontana termino con estado: ${run.conclusion || 'sin resultado'}.`);
        }
        return;
      }

      const label = run.status === 'in_progress' ? 'en ejecucion' : 'en cola';
      setWorkflowMessage(`Defontana ${label}. Esperando termino...`);
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }

    setWorkflowMessage('Defontana sigue ejecutandose. Puedes revisar nuevamente en unos minutos.');
  };

  const handleDispatchDefontana = async () => {
    setWorkflowLoading(true);
    setWorkflowMessage('Iniciando actualizacion Defontana...');
    try {
      await dispatchDefontanaWorkflow();
      await new Promise(resolve => setTimeout(resolve, 5000));
      await waitForDefontanaWorkflow();
    } catch (error) {
      const detail = error?.response?.data?.detail || 'No se pudo iniciar la actualizacion de Defontana.';
      setWorkflowMessage(detail);
    } finally {
      setWorkflowLoading(false);
    }
  };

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

  const agencies = useMemo(() => {
    const allowedAgencies = selectedEmpresa ? COMPANY_AGENCY_KEYS[selectedEmpresa] : null;
    return [...new Set(records.map(item => item.agencia).filter(Boolean))]
      .filter(agency => !allowedAgencies || allowedAgencies.has(normalizeAgencyName(agency)))
      .sort((a, b) => a.localeCompare(b, 'es'));
  }, [records, selectedEmpresa]);

  useEffect(() => {
    if (selectedAgencia && !agencies.includes(selectedAgencia)) {
      setSelectedAgencia('');
    }
  }, [agencies, selectedAgencia]);

  const concepts = useMemo(() => {
    return [...new Set(records.map(item => item.concepto).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'es'));
  }, [records]);

  const origins = useMemo(() => {
    return [...new Set(records.map(item => getRecordOrigin(item)).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'es'));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return records.filter((item) => {
      const recordDate = getRecordDate(item);
      const matchesSearch = !term || [
        item.agencia, item.concepto, item.comentario, item.usuario, getRecordOrigin(item),
        item.id_ingrega_age, item.idcajaglobal, item.idagencia
      ].some(value => String(value ?? '').toLowerCase().includes(term));
      const matchesDates = (!fechaInicio || !recordDate || recordDate >= fechaInicio)
        && (!fechaFin || !recordDate || recordDate <= fechaFin);
      const matchesCompany = !selectedEmpresa || getAgencyCompany(item.agencia) === selectedEmpresa;
      const matchesAgency = !selectedAgencia || item.agencia === selectedAgencia;
      const matchesConcept = !selectedConcepto || item.concepto === selectedConcepto;
      const matchesOrigin = !selectedOrigen || getRecordOrigin(item) === selectedOrigen;
      return matchesSearch
        && matchesDates
        && matchesCompany
        && matchesAgency
        && matchesConcept
        && matchesOrigin
        && item.en_lista_agencia === true
        && item.tipo === 'E';
    });
  }, [records, searchTerm, fechaInicio, fechaFin, selectedEmpresa, selectedAgencia, selectedConcepto, selectedOrigen]);

  const totals = useMemo(() => {
    const total = filteredRecords.reduce((sum, item) => sum + parseAmount(item.monto), 0);
    return {
      total,
      count: filteredRecords.length,
      average: filteredRecords.length ? total / filteredRecords.length : 0,
      agencies: new Set(filteredRecords.map(item => item.agencia).filter(Boolean)).size,
    };
  }, [filteredRecords]);

  const conceptChartData = useMemo(() => {
    const map = new Map();
    filteredRecords.forEach((item) => {
      const key = item.concepto || 'Sin concepto';
      map.set(key, (map.get(key) || 0) + parseAmount(item.monto));
    });
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [filteredRecords]);

  const agencyChartData = useMemo(() => {
    const map = new Map();
    filteredRecords.forEach((item) => {
      if (!item.agencia || item.agencia === 'Sin agencia') return;
      const key = item.agencia;
      map.set(key, (map.get(key) || 0) + parseAmount(item.monto));
    });
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [filteredRecords]);

  const sortedRows = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      const dateDiff = getRecordDate(b).localeCompare(getRecordDate(a));
      if (dateDiff !== 0) return dateDiff;
      return String(b.hora || '').localeCompare(String(a.hora || ''));
    });
  }, [filteredRecords]);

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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <PageTitle icon={Wallet} title="Gastos" subtitle="Control operativo de egresos registrados en Sibus y Defontana." color="#6366f1" />
        <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
          {workflowMessage && (
            <span className="max-w-[320px] text-right text-xs font-bold text-[var(--text-secondary)]">{workflowMessage}</span>
          )}
          <button
            onClick={handleDispatchDefontana}
            disabled={workflowLoading}
            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-500/10 px-4 text-sm font-extrabold text-emerald-600 transition-all duration-200 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400"
            title="Actualizar Defontana"
          >
            <RefreshCw size={16} className={workflowLoading ? 'animate-spin' : ''} />
            {workflowLoading ? 'Actualizando...' : 'Defontana'}
          </button>
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center justify-center w-10 h-10 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 rounded-xl disabled:opacity-50 transition-all duration-200 cursor-pointer self-end sm:self-auto"
            title="Actualizar datos"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="premium-card p-5 mb-6 flex flex-wrap gap-4 items-end">
        {/* Desde */}
        <div 
          className="flex flex-col gap-1.5 min-w-[150px] flex-1 sm:flex-initial cursor-pointer"
          onClick={(e) => {
            const input = e.currentTarget.querySelector('input[type="date"]');
            if (input) {
              try { input.showPicker(); } catch (err) {}
            }
          }}
        >
          <label className="text-[0.7rem] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer">Desde</label>
          <input 
            type="date" 
            value={fechaInicio} 
            onChange={(e) => setFechaInicio(e.target.value)} 
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            style={{ colorScheme: isDarkMode ? 'dark' : 'light' }}
          />
        </div>

        {/* Hasta */}
        <div 
          className="flex flex-col gap-1.5 min-w-[150px] flex-1 sm:flex-initial cursor-pointer"
          onClick={(e) => {
            const input = e.currentTarget.querySelector('input[type="date"]');
            if (input) {
              try { input.showPicker(); } catch (err) {}
            }
          }}
        >
          <label className="text-[0.7rem] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] cursor-pointer">Hasta</label>
          <input 
            type="date" 
            value={fechaFin} 
            onChange={(e) => setFechaFin(e.target.value)} 
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            style={{ colorScheme: isDarkMode ? 'dark' : 'light' }}
          />
        </div>

        {/* Empresa */}
        <div className="flex min-w-[170px] flex-col gap-1.5 flex-1 sm:flex-initial">
          <label className="text-[0.7rem] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">Empresa</label>
          <select
            value={selectedEmpresa}
            onChange={(e) => {
              setSelectedEmpresa(e.target.value);
              setSelectedAgencia('');
            }}
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          >
            <option value="">Todas</option>
            {Object.keys(COMPANY_AGENCIES).map(company => (
              <option key={company} value={company}>{company}</option>
            ))}
          </select>
        </div>

        {/* Agencia */}
        <div className="flex min-w-[170px] flex-col gap-1.5 flex-1 sm:flex-initial">
          <label className="text-[0.7rem] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">Agencia</label>
          <select 
            value={selectedAgencia} 
            onChange={(e) => setSelectedAgencia(e.target.value)} 
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          >
            <option value="">Todas</option>
            {agencies.map(agency => <option key={agency} value={agency}>{agency}</option>)}
          </select>
        </div>

        {/* Concepto */}
        <div className="flex min-w-[170px] flex-col gap-1.5 flex-1 sm:flex-initial">
          <label className="text-[0.7rem] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">Concepto</label>
          <select 
            value={selectedConcepto} 
            onChange={(e) => setSelectedConcepto(e.target.value)} 
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          >
            <option value="">Todos</option>
            {concepts.map(concept => <option key={concept} value={concept}>{concept}</option>)}
          </select>
        </div>

        {/* Origen */}
        <div className="flex min-w-[160px] flex-col gap-1.5 flex-1 sm:flex-initial">
          <label className="text-[0.7rem] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">Origen</label>
          <select 
            value={selectedOrigen} 
            onChange={(e) => setSelectedOrigen(e.target.value)} 
            className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 px-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all cursor-pointer focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          >
            <option value="">Todos</option>
            {origins.map(origin => <option key={origin} value={origin}>{origin}</option>)}
          </select>
        </div>

        {/* Búsqueda rápida */}
        <div className="flex flex-col gap-1.5 min-w-[200px] flex-1">
          <label className="text-[0.7rem] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">Búsqueda rápida</label>
          <div className="relative w-full">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] animate-none" />
            <input
              type="text"
              placeholder="Buscar agencia, concepto, usuario..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[var(--card-bg)] border border-[var(--border-color)] rounded-xl py-2 pl-9 pr-3 text-[var(--text-primary)] font-semibold text-sm outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>
        </div>

        {/* Botón Aplicar */}
        <button
          onClick={fetchData}
          className="px-5 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 font-extrabold text-sm transition-all duration-200 cursor-pointer self-end sm:self-auto h-[38px] flex items-center justify-center border-none"
        >
          Aplicar
        </button>
      </div>

      {/* KPI CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={CircleDollarSign} label="Total gastos" value={formatCurrency(totals.total)} detail={`${totals.count} egresos filtrados`} color="#fb7185" loading={loading} />
        <StatCard icon={Wallet} label="Promedio por registro" value={formatCurrency(totals.average)} detail="Monto medio de egreso" color="#fb923c" loading={loading} />
        <StatCard icon={Store} label="Agencias" value={totals.agencies} detail="Agencias con movimiento" color="#38bdf8" loading={loading} />
        <StatCard icon={UserRound} label="Registros validos" value={totals.count} detail="Sibus y Defontana" color="#34d399" loading={loading} />
      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Gastos por agencia */}
        <div className="premium-card p-5 lg:col-span-8 flex flex-col">
          <div className="mb-5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
              <BarChart3 size={18} />
            </div>
            <div>
              <h3 className="text-[var(--text-primary)] text-lg font-bold">Gastos por agencia</h3>
              <p className="text-[var(--text-secondary)] text-xs">Top 10 por monto acumulado</p>
            </div>
          </div>
          <div className="h-[320px] w-full relative">
            {loading ? (
              <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-blue-500" size={30} /></div>
            ) : agencyChartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={agencyChartData} layout="vertical" margin={{ left: 18, right: 18 }}>
                  <defs>
                    <linearGradient id="gastoBarGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity={0.85}/>
                      <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.4}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? 'rgba(255,255,255,0.06)' : '#eef2f7'} />
                  <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                  <YAxis dataKey="name" type="category" width={118} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ background: isDarkMode ? '#0f172a' : '#fff', border: '1px solid var(--border-color)', borderRadius: 12, color: 'var(--text-primary)' }} />
                  <Bar dataKey="value" radius={[0, 8, 8, 0]} fill="url(#gastoBarGrad)" stroke="#4f46e5" strokeWidth={1} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm font-semibold text-[var(--text-secondary)]">Sin datos para graficar</div>
            )}
          </div>
        </div>

        {/* Conceptos */}
        <div className="premium-card p-5 lg:col-span-4 flex flex-col">
          <div className="mb-5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <FileText size={18} />
            </div>
            <div>
              <h3 className="text-[var(--text-primary)] text-lg font-bold">Conceptos</h3>
              <p className="text-[var(--text-secondary)] text-xs">Distribución por tipo de gasto</p>
            </div>
          </div>
          <div className="h-[320px] w-full relative">
            {loading ? (
              <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-blue-500" size={30} /></div>
            ) : conceptChartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={conceptChartData} margin={{ top: 8, right: 10, left: 6, bottom: 52 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.06)' : '#eef2f7'} />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    angle={-35}
                    textAnchor="end"
                    height={66}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                  />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                  <Tooltip formatter={(value, name) => [formatCurrency(value), name]} contentStyle={{ background: isDarkMode ? '#0f172a' : '#fff', border: '1px solid var(--border-color)', borderRadius: 12, color: 'var(--text-primary)' }} />
                  <Bar dataKey="value" name="Monto" fill="#34d399" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm font-semibold text-[var(--text-secondary)]">Sin conceptos disponibles</div>
            )}
          </div>
        </div>
      </div>

      {/* CONSOLIDATED TABLE CARD */}
      <div className="premium-card p-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <Calendar size={18} />
            </div>
            <div>
              <h3 className="text-[var(--text-primary)] text-xl font-bold">Detalle de egresos</h3>
              <p className="text-[var(--text-secondary)] text-sm">Control operativo de egresos registrados en Sibus y Defontana</p>
            </div>
          </div>
          <span className="text-xs font-bold text-[var(--text-secondary)] px-3 py-1.5 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl">{sortedRows.length} registros</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[var(--bg-secondary)] border-b border-[var(--border-color)] text-[0.68rem] uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="px-5 py-3.5 font-bold">Fecha</th>
                <th className="px-5 py-3.5 font-bold">Hora</th>
                <th className="px-5 py-3.5 font-bold">Origen</th>
                <th className="px-5 py-3.5 font-bold">Agencia</th>
                <th className="px-5 py-3.5 font-bold">Concepto</th>
                <th className="px-5 py-3.5 font-bold">Comentario</th>
                <th className="px-5 py-3.5 text-right font-bold">Monto</th>
                <th className="px-5 py-3.5 font-bold">Usuario</th>
                <th className="px-5 py-3.5 font-bold">Caja global</th>
                <th className="px-5 py-3.5 font-bold">Lista</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {loading ? (
                <tr><td colSpan="10" className="px-5 py-10 text-center"><Loader2 className="mx-auto animate-spin text-blue-500" size={30} /></td></tr>
              ) : sortedRows.length ? (
                sortedRows.map((item) => (
                  <tr key={item.id_ingrega_age} className="hover-row transition-colors text-sm">
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-[var(--text-primary)]">{formatDate(getRecordDate(item))}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[var(--text-secondary)]">{item.hora || '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="rounded-lg bg-sky-500/10 px-2.5 py-1 text-xs font-bold text-sky-600 dark:text-sky-400">{getRecordOrigin(item)}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-[var(--text-primary)]">{item.agencia || '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-bold text-indigo-500 dark:text-indigo-400">{item.concepto || 'Sin concepto'}</span>
                    </td>
                    <td className="max-w-[260px] truncate px-5 py-3.5 text-[var(--text-secondary)]" title={item.comentario || ''}>{item.comentario || '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-black text-rose-500 dark:text-rose-400">{formatCurrency(parseAmount(item.monto))}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[var(--text-secondary)]">{item.usuario || '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[var(--text-secondary)]">{item.idcajaglobal || '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span className={`rounded-lg px-2.5 py-1 text-xs font-black ${item.en_lista_agencia ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-500/10 text-slate-500'}`}>
                        {item.en_lista_agencia ? 'Si' : 'No'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10" className="px-5 py-10 text-center text-sm font-semibold text-[var(--text-secondary)]">
                    No hay gastos para los filtros seleccionados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FinanzasGastosSibus;
