import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, Loader2, RefreshCw, Scale, TrendingDown, TrendingUp,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useTheme } from '../../../context/ThemeContext';
import { getBancos, getCaja, getEmpresas, getSibusGastosIngresos, getCajasRaw } from '../services/finanzasService';
import { getViajesEspecialesBlanco } from '../../viajes/services/viajesService';
import { getBanosByDate } from '../../custodia/services/banoService';
import { getEncomiendasByDate, getEncargosByDate } from '../../custodia/services/custodiaService';
import PageTitle from '../../../components/ui/PageTitle';

const monthsSpanish = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const baseCard = (isDarkMode) => ({
  background: isDarkMode ? 'rgba(30, 41, 59, 0.92)' : '#ffffff',
  border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
  borderRadius: '1rem',
  boxShadow: isDarkMode ? '0 18px 40px rgba(0, 0, 0, 0.28)' : '0 14px 30px -12px rgba(15, 23, 42, 0.18)',
});

const parseAmount = (value) => {
  const amount = Number.parseFloat(String(value ?? 0).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(amount) ? amount : 0;
};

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
    origen: 'Defontana',
    fuente_financiera: source,
    tipo: 'E',
    en_lista_agencia: true,
  };
};

const dateParts = (value) => {
  if (!value) return null;
  const parts = String(value).split('T')[0].split(' ')[0].split('-');
  if (parts.length < 2) return null;
  const year = Number.parseInt(parts[0], 10);
  const month = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return null;
  return { year, month };
};

const getEncargoDate = (record) => {
  const direct = record.fecha || record.fecha_envio || record.fecha_ingreso || record.fecha_recepcion || record.fecha_entrega || record.fecha_registro || record.fecha_creacion || record.created_at || record.cargado_en;
  return direct ? String(direct).split('T')[0].split(' ')[0] : null;
};

const getEncargoAmount = (record) => {
  return Number(record.total || record.valor_total || record.valor || record.monto_total || record.monto || record.precio || record.importe || record.neto || 0) || 0;
};

const FinanzasBalance = () => {
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(true);
  const [empresas, setEmpresas] = useState([]);
  const [gastosData, setGastosData] = useState([]);
  const [cajasData, setCajasData] = useState([]);
  const [encargosData, setEncargosData] = useState([]);
  const [especialesData, setEspecialesData] = useState([]);
  const [banosData, setBanosData] = useState([]);
  const [custodiaData, setCustodiaData] = useState([]);
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedMonth, setSelectedMonth] = useState('Todas');

  const yearsOptions = ['Todas', '2025', '2026'];
  const monthsOptions = [
    { value: 'Todas', label: 'Todas' },
    { value: '1', label: 'enero' },
    { value: '2', label: 'febrero' },
    { value: '3', label: 'marzo' },
    { value: '4', label: 'abril' },
    { value: '5', label: 'mayo' },
    { value: '6', label: 'junio' },
    { value: '7', label: 'julio' },
    { value: '8', label: 'agosto' },
    { value: '9', label: 'septiembre' },
    { value: '10', label: 'octubre' },
    { value: '11', label: 'noviembre' },
    { value: '12', label: 'diciembre' },
  ];

  const formatCurrency = (val) => (
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(val || 0)
  );

  const fetchData = async () => {
    setLoading(true);
    try {
      const start = '2025-01-01';
      const end = '2026-12-31';
      const [empresasRes, gastosRes, cajaRes, bancosRes, cajasRes, especialesRes, banosRes, custodiaRes, encargosRes] = await Promise.all([
        getEmpresas().catch(() => []),
        getSibusGastosIngresos({ tipo: 'E' }).catch(() => []),
        getCaja().catch(() => []),
        getBancos().catch(() => []),
        getCajasRaw(start, end).catch(() => []),
        getViajesEspecialesBlanco({ fecha_inicio: start, fecha_fin: end }).catch(() => []),
        getBanosByDate(start, end).catch(() => []),
        getEncomiendasByDate(start, end).catch(() => []),
        getEncargosByDate(start, end).catch(() => []),
      ]);

      const sibusRecords = (gastosRes || []).filter(item => item.en_lista_agencia === true && item.tipo === 'E');
      const cajaRecords = (Array.isArray(cajaRes) ? cajaRes : [])
        .map((item, index) => normalizeExternalExpense(item, 'Caja', index))
        .filter(Boolean);
      const bancoRecords = (Array.isArray(bancosRes) ? bancosRes : [])
        .map((item, index) => normalizeExternalExpense(item, 'Banco', index))
        .filter(Boolean);

      setEmpresas(empresasRes || []);
      setGastosData([...sibusRecords, ...cajaRecords, ...bancoRecords]);
      setCajasData(cajasRes || []);
      setEncargosData(encargosRes || []);
      setEspecialesData(especialesRes || []);
      setBanosData(banosRes || []);
      setCustodiaData(custodiaRes || []);
    } catch {
      setEmpresas([]);
      setGastosData([]);
      setCajasData([]);
      setEncargosData([]);
      setEspecialesData([]);
      setBanosData([]);
      setCustodiaData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const monthlyData = useMemo(() => {
    const monthsMap = {};
    const ensureMonth = (year, month) => {
      const key = `${year}-${String(month).padStart(2, '0')}`;
      if (!monthsMap[key]) {
        monthsMap[key] = {
          key,
          year,
          month: month - 1,
          display: `${monthsSpanish[month - 1]} ${year}`,
          ingresos: 0,
          gastos: 0,
        };
      }
      return monthsMap[key];
    };
    const addRevenue = (dateStr, amount) => {
      const parts = dateParts(dateStr);
      if (!parts) return;
      ensureMonth(parts.year, parts.month).ingresos += amount;
    };
    const addExpense = (dateStr, amount) => {
      const parts = dateParts(dateStr);
      if (!parts) return;
      ensureMonth(parts.year, parts.month).gastos += amount;
    };

    cajasData.forEach(c => addRevenue(c.fechafin, parseAmount(c.total)));
    encargosData.forEach(e => addRevenue(getEncargoDate(e), getEncargoAmount(e)));
    especialesData.forEach(v => addRevenue(v.fecha_salida, parseAmount(v.venta)));
    banosData.forEach(b => addRevenue(b.fecha, parseAmount(b.total)));
    custodiaData.forEach(e => addRevenue(e.fecha, parseAmount(e.total)));
    gastosData.forEach(g => addExpense(g.fecha_consulta, parseAmount(g.monto)));

    return Object.values(monthsMap)
      .map(item => ({ ...item, balance: item.ingresos - item.gastos }))
      .sort((a, b) => a.key.localeCompare(b.key));
  }, [cajasData, encargosData, especialesData, banosData, custodiaData, gastosData]);

  const matchesActivePeriod = (dateValue) => {
    const parts = dateParts(dateValue);
    if (!parts) return false;
    if (selectedYear !== 'Todas' && String(parts.year) !== selectedYear) return false;
    if (selectedMonth !== 'Todas' && String(parts.month) !== selectedMonth) return false;
    return true;
  };

  const filteredMonthlyData = useMemo(() => (
    monthlyData.filter(m => {
      const matchesYear = selectedYear === 'Todas' || String(m.year) === selectedYear;
      const matchesMonth = selectedMonth === 'Todas' || String(m.month + 1) === selectedMonth;
      return matchesYear && matchesMonth;
    })
  ), [monthlyData, selectedYear, selectedMonth]);

  const totals = useMemo(() => (
    filteredMonthlyData.reduce((acc, item) => ({
      ingresos: acc.ingresos + item.ingresos,
      gastos: acc.gastos + item.gastos,
      balance: acc.balance + item.balance,
    }), { ingresos: 0, gastos: 0, balance: 0 })
  ), [filteredMonthlyData]);

  const expensesBySource = useMemo(() => {
    const map = {
      'SIBUS': 0,
      'DEFONTANA': 0,
    };
    gastosData.forEach(g => {
      if (!matchesActivePeriod(g.fecha_consulta)) return;
      const amount = parseAmount(g.monto);
      if (amount <= 0) return;
      const source = g.origen === 'Defontana' ? 'DEFONTANA' : 'SIBUS';
      map[source] += amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [gastosData, selectedYear, selectedMonth]);

  const top10Expenses = useMemo(() => {
    return gastosData
      .filter(g => matchesActivePeriod(g.fecha_consulta))
      .map(g => ({
        concepto: g.concepto || g.origen || 'Egreso',
        comentario: g.comentario || '-',
        agencia: g.agencia || 'Sin agencia',
        total: parseAmount(g.monto),
      }))
      .filter(item => item.total > 1000)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [gastosData, selectedYear, selectedMonth]);

  const top10Incomes = useMemo(() => {
    const list = [];

    cajasData.forEach(c => {
      if (!matchesActivePeriod(c.fechafin)) return;
      list.push({
        concepto: 'Pasajes (Caja)',
        detalle: c.nombreagencia || 'Sin agencia',
        fecha: c.fechafin ? String(c.fechafin).split('T')[0] : '-',
        total: parseAmount(c.total)
      });
    });

    encargosData.forEach(e => {
      const f = getEncargoDate(e);
      if (!matchesActivePeriod(f)) return;
      list.push({
        concepto: 'Encomiendas',
        detalle: e.agencia_nombre || e.agencia || e.sucursal || 'Sin agencia',
        fecha: f ? String(f).split('T')[0] : '-',
        total: getEncargoAmount(e)
      });
    });

    especialesData.forEach(v => {
      if (!matchesActivePeriod(v.fecha_salida)) return;
      list.push({
        concepto: 'Viaje Especial',
        detalle: v.trayecto || v.nombre || 'Viaje especial',
        fecha: v.fecha_salida ? String(v.fecha_salida).split('T')[0] : '-',
        total: parseAmount(v.venta)
      });
    });

    banosData.forEach(b => {
      if (!matchesActivePeriod(b.fecha)) return;
      list.push({
        concepto: 'Baños',
        detalle: b.agencia?.nombre || 'Baños',
        fecha: b.fecha ? String(b.fecha).split('T')[0] : '-',
        total: parseAmount(b.total)
      });
    });

    custodiaData.forEach(e => {
      if (!matchesActivePeriod(e.fecha)) return;
      list.push({
        concepto: 'Custodia',
        detalle: e.agencia?.nombre || 'Santiago',
        fecha: e.fecha ? String(e.fecha).split('T')[0] : '-',
        total: parseAmount(e.total)
      });
    });

    return list
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [cajasData, encargosData, especialesData, banosData, custodiaData, selectedYear, selectedMonth]);

  const agencyRevenues = useMemo(() => {
    const map = {};
    const addAgencyRevenue = (name, amount) => {
      const cleanName = (name || 'Sin agencia').toUpperCase();
      map[cleanName] = { name: cleanName, value: (map[cleanName]?.value || 0) + amount };
    };

    cajasData.forEach(c => {
      if (!matchesActivePeriod(c.fechafin)) return;
      addAgencyRevenue(c.nombreagencia, parseAmount(c.total));
    });
    encargosData.forEach(e => {
      if (!matchesActivePeriod(getEncargoDate(e))) return;
      addAgencyRevenue(e.agencia_nombre || e.agencia || e.sucursal || 'Sin agencia', getEncargoAmount(e));
    });
    custodiaData.forEach(e => {
      if (!matchesActivePeriod(e.fecha)) return;
      addAgencyRevenue(e.agencia?.nombre || 'Santiago', parseAmount(e.total));
    });
    banosData.forEach(b => {
      if (!matchesActivePeriod(b.fecha)) return;
      addAgencyRevenue(b.agencia?.nombre || 'Baños', parseAmount(b.total));
    });

    return Object.values(map).sort((a, b) => b.value - a.value).slice(0, 10);
  }, [cajasData, encargosData, custodiaData, banosData, selectedYear, selectedMonth]);

  const activeMonthLabel = selectedMonth === 'Todas'
    ? 'Todos los meses'
    : monthsOptions.find(m => m.value === selectedMonth)?.label;
  const card = baseCard(isDarkMode);
  const tooltipStyle = {
    background: isDarkMode ? '#0f172a' : '#ffffff',
    border: '1px solid var(--border-color)',
    borderRadius: 12,
    boxShadow: '0 16px 32px rgba(15, 23, 42, 0.18)',
    color: 'var(--text-primary)',
    fontSize: '0.82rem',
  };
  const selectStyle = {
    background: isDarkMode ? '#0f172a' : '#fff',
    border: '1px solid var(--border-color)',
    borderRadius: '0.65rem',
    padding: '0.6rem 0.85rem',
    color: 'var(--text-primary)',
    fontSize: '0.85rem',
    fontWeight: 700,
    outline: 'none',
    colorScheme: isDarkMode ? 'dark' : 'light',
  };

  return (
    <div style={{
      minHeight: '100vh',
      padding: '2rem 2.5rem',
      background: isDarkMode ? 'linear-gradient(135deg, #111827 0%, #020617 100%)' : 'var(--bg-secondary)',
      color: 'var(--text-primary)',
      fontFamily: "'Inter', sans-serif",
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.5rem' }}>
        <PageTitle icon={Scale} title="Balance General" subtitle="Resumen consolidado de ingresos operacionales y egresos reales." color="#0ea5e9" />
        <button
          onClick={fetchData}
          disabled={loading}
          style={{
            width: 42,
            height: 42,
            border: '1px solid rgba(14,165,233,0.22)',
            borderRadius: '0.8rem',
            background: 'rgba(14,165,233,0.12)',
            color: '#0ea5e9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: loading ? 'default' : 'pointer',
          }}
          title="Actualizar datos"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading ? (
        <div style={{ ...card, minHeight: '55vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
          <Loader2 className="animate-spin text-blue-500" size={42} />
          <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Cargando balance consolidado</span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ ...card, padding: '1rem 1.25rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
            <div style={{ minWidth: 190, flex: '1 1 260px' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>Periodo activo</p>
              <p style={{ margin: '0.25rem 0 0', color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 900 }}>
                {activeMonthLabel} · {selectedYear}
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', minWidth: 130 }}>
              <label style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Año</label>
              <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} style={selectStyle}>
                {yearsOptions.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', minWidth: 150 }}>
              <label style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Mes</label>
              <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} style={selectStyle}>
                {monthsOptions.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Ingresos totales', value: totals.ingresos, color: '#10b981', icon: TrendingUp, detail: 'Pasajes, especiales, baños y custodia' },
              { label: 'Gastos', value: totals.gastos, color: '#f43f5e', icon: TrendingDown, detail: 'Sibus y Defontana' },
              { label: 'Balance neto', value: totals.balance, color: totals.balance >= 0 ? '#0ea5e9' : '#f43f5e', icon: Scale, detail: totals.balance >= 0 ? 'Resultado positivo' : 'Resultado negativo' },
              { label: 'Egresos cargados', value: gastosData.length, color: '#7c3aed', icon: BarChart3, detail: `${top10Expenses.length} egresos destacados`, raw: true },
            ].map(({ label, value, color, icon: Icon, detail, raw }) => (
              <div key={label} style={{ ...card, padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase' }}>{label}</p>
                    <p style={{ margin: '0.35rem 0 0', color, fontSize: '1.65rem', fontWeight: 900, lineHeight: 1.1 }}>
                      {raw ? value : formatCurrency(value)}
                    </p>
                    <p style={{ margin: '0.55rem 0 0', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 650 }}>{detail}</p>
                  </div>
                  <div style={{ width: 44, height: 44, borderRadius: '0.85rem', background: `${color}18`, border: `1px solid ${color}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={22} style={{ color }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ ...card, padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900 }}>Evolución mensual</h3>
                <p style={{ margin: '0.25rem 0 0', color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 650 }}>Comparación de ingresos, gastos y balance del periodo.</p>
              </div>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 800 }}>{filteredMonthlyData.length} meses</span>
            </div>
            <div style={{ height: 330 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredMonthlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.07)' : '#e2e8f0'} />
                  <XAxis dataKey="display" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 700 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} tickFormatter={(val) => `$${(val / 1000000).toFixed(0)}M`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatCurrency(value)} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12, fontWeight: 700 }} />
                  <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="gastos" name="Gastos" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="balance" name="Balance" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
            <div style={{ ...card, padding: '1.25rem' }}>
              <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 900 }}>Ingresos por agencia</h3>
              <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 650 }}>Principales puntos de venta e ingresos operacionales.</p>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={agencyRevenues} layout="vertical" margin={{ left: 18, right: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? 'rgba(255,255,255,0.07)' : '#e2e8f0'} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} tickFormatter={(val) => `$${(val / 1000000).toFixed(0)}M`} />
                    <YAxis dataKey="name" type="category" width={118} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatCurrency(value)} />
                    <Bar dataKey="value" name="Ingreso" fill="#0ea5e9" radius={[0, 7, 7, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ ...card, padding: '1.25rem' }}>
              <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 900 }}>Gastos por fuente</h3>
              <p style={{ margin: '0 0 1rem', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 650 }}>Egresos agrupados por origen de datos.</p>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={expensesBySource} layout="vertical" margin={{ left: 18, right: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDarkMode ? 'rgba(255,255,255,0.07)' : '#e2e8f0'} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} tickFormatter={(val) => `$${(val / 1000000).toFixed(0)}M`} />
                    <YAxis dataKey="name" type="category" width={90} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 700 }} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatCurrency(value)} />
                    <Bar dataKey="value" name="Gasto" fill="#f43f5e" radius={[0, 7, 7, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
            <div style={{ ...card, padding: '1.25rem', overflow: 'hidden' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 900 }}>Top 10 mayores egresos</h3>
              <p style={{ margin: '0.25rem 0 0.75rem', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 650 }}>Concepto, comentario y monto registrado.</p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: 500, borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900 }}>Concepto</th>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900 }}>Comentario</th>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900 }}>Agencia</th>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900, textAlign: 'right' }}>Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top10Expenses.length > 0 ? top10Expenses.map((ex, idx) => (
                      <tr key={`${ex.concepto}-${idx}`} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '0.7rem 0.5rem', fontWeight: 800 }}>{ex.concepto}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: 'var(--text-secondary)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={ex.comentario}>{ex.comentario}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{ex.agencia}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#e11d48', fontWeight: 900, textAlign: 'right', whiteSpace: 'nowrap' }}>{formatCurrency(ex.total)}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontWeight: 700 }}>No hay egresos en este rango.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ ...card, padding: '1.25rem', overflow: 'hidden' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 900 }}>Top 10 mayores ingresos</h3>
              <p style={{ margin: '0.25rem 0 0.75rem', color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 650 }}>Concepto, detalle / agencia y monto registrado.</p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: 500, borderCollapse: 'collapse', fontSize: '0.78rem', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900 }}>Concepto</th>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900 }}>Detalle / Agencia</th>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900 }}>Fecha</th>
                      <th style={{ padding: '0.65rem 0.5rem', fontWeight: 900, textAlign: 'right' }}>Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top10Incomes.length > 0 ? top10Incomes.map((inc, idx) => (
                      <tr key={`${inc.concepto}-${idx}`} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '0.7rem 0.5rem', fontWeight: 800, color: '#10b981' }}>{inc.concepto}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{inc.detalle}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: 'var(--text-secondary)' }}>{inc.fecha}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#10b981', fontWeight: 900, textAlign: 'right', whiteSpace: 'nowrap' }}>{formatCurrency(inc.total)}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontWeight: 700 }}>No hay ingresos en este rango.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinanzasBalance;
