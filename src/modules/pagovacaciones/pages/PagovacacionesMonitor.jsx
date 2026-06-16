import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertCircle, BriefcaseBusiness, CalendarDays, Database, RefreshCw, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import {
  getPagovacacionesHealth,
  getPagovacacionesRows
} from '../services/pagovacacionesService';

const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#f43f5e', '#8b5cf6', '#14b8a6'];

const MONTH_OPTIONS = [
  { value: '', label: 'Todos los meses' },
  { value: '1', label: 'Enero' },
  { value: '2', label: 'Febrero' },
  { value: '3', label: 'Marzo' },
  { value: '4', label: 'Abril' },
  { value: '5', label: 'Mayo' },
  { value: '6', label: 'Junio' },
  { value: '7', label: 'Julio' },
  { value: '8', label: 'Agosto' },
  { value: '9', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' }
];

const toTitleCase = (value) =>
  String(value || 'Sin dato')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, letter => letter.toUpperCase());

const StatCard = ({ icon: Icon, label, value, accent, subText }) => (
  <div className="pvm-card pvm-stat">
    <div className="pvm-stat-icon" style={{ color: accent, background: `${accent}18`, borderColor: `${accent}30` }}>
      <Icon size={22} />
    </div>
    <div>
      <p>{label}</p>
      <strong>{value}</strong>
      {subText && <span>{subText}</span>}
    </div>
  </div>
);

const countBy = (rows, key, fallback = 'Sin dato') => {
  const groups = rows.reduce((acc, row) => {
    const value = key === 'position'
      ? toTitleCase(row[key] || fallback)
      : String(row[key] || fallback).trim() || fallback;
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(groups)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
};

const hiresByYear = (rows) => {
  const groups = rows.reduce((acc, row) => {
    const year = row.hire_date ? String(row.hire_date).slice(0, 4) : 'Sin dato';
    acc[year] = (acc[year] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(groups)
    .map(([year, total]) => ({ year, total }))
    .filter(item => item.year !== 'Sin dato')
    .sort((a, b) => Number(a.year) - Number(b.year))
    .slice(-10);
};

const findAmountTotal = (rows) => {
  const amountKeys = ['amount', 'monto', 'total', 'payment_amount', 'net_amount'];
  return rows.reduce((sum, row) => {
    const key = amountKeys.find(candidate => row[candidate] !== undefined && row[candidate] !== null);
    const value = key ? Number(row[key]) : 0;
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(value || 0);

const employeeName = (row) =>
  [row.first_name, row.last_name].filter(Boolean).join(' ') || `Empleado ${row.id || ''}`;

const employeeColumns = [
  { key: 'name', label: 'Empleado' },
  { key: 'rut', label: 'RUT' },
  { key: 'position', label: 'Cargo' },
  { key: 'hire_date', label: 'Fecha contratacion' },
  { key: 'is_active', label: 'Estado' }
];

const mapEmployeeRows = (rows) => rows.map(row => ({
  ...row,
  name: employeeName(row),
  position: toTitleCase(row.position),
  is_active: Number(row.is_active) === 1 || row.is_active === true ? 'Activo' : 'Inactivo'
}));

const PagovacacionesMonitor = () => {
  const { isDarkMode } = useTheme();
  const [health, setHealth] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [audit, setAudit] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [availableYears, setAvailableYears] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState({
    title: 'Detalle',
    subtitle: 'Sin seleccion',
    rows: [],
    columns: employeeColumns,
    open: false
  });
  const detailRef = useRef(null);

  const scrollToDetail = () => {
    window.requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const loadAvailableYears = async () => {
    try {
      const [employeesData, paymentsData, auditData] = await Promise.all([
        getPagovacacionesRows('employees', { limit: 5000, offset: 0, order_by: 'id' }),
        getPagovacacionesRows('vacation_payments', { limit: 5000, offset: 0, order_by: 'id' }),
        getPagovacacionesRows('audit_log', { limit: 5000, offset: 0, order_by: 'id' })
      ]);
      const yearsSet = new Set();
      const addYears = (rows) => {
        rows.forEach(row => {
          const dateStr = row.hire_date || row.payment_date || row.registration_date || row.created_at || row.date;
          if (dateStr) {
            const yr = new Date(dateStr).getFullYear();
            if (!isNaN(yr)) yearsSet.add(yr);
          }
        });
      };
      addYears(employeesData.rows || []);
      addYears(paymentsData.rows || []);
      addYears(auditData.rows || []);
      setAvailableYears(Array.from(yearsSet).sort((a, b) => b - a));
    } catch (err) {
      console.error('Error loading available years:', err);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const dateParams = {
        anio: selectedYear || undefined,
        mes: selectedMonth || undefined
      };
      const [healthData, employeesData, paymentsData, auditData] = await Promise.all([
        getPagovacacionesHealth(),
        getPagovacacionesRows('employees', { limit: 5000, offset: 0, order_by: 'id', ...dateParams }),
        getPagovacacionesRows('vacation_payments', { limit: 5000, offset: 0, order_by: 'id', ...dateParams }),
        getPagovacacionesRows('audit_log', { limit: 5000, offset: 0, order_by: 'id', ...dateParams })
      ]);
      setHealth(healthData);
      setEmployees(employeesData.rows || []);
      setPayments(paymentsData.rows || []);
      setAudit(auditData.rows || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'No se pudo cargar el monitor de Pago Vacaciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAvailableYears();
  }, []);

  useEffect(() => {
    fetchData();
  }, [selectedYear, selectedMonth]);

  const activeEmployees = useMemo(
    () => employees.filter(row => Number(row.is_active) === 1 || row.is_active === true).length,
    [employees]
  );
  const positionData = useMemo(() => countBy(employees, 'position'), [employees]);
  const hireData = useMemo(() => hiresByYear(employees), [employees]);
  const paymentTotal = useMemo(() => findAmountTotal(payments), [payments]);

  const openPositionDetail = (positionName) => {
    if (!positionName) return;
    const filtered = employees.filter(row => toTitleCase(row.position || 'Sin dato') === String(positionName).trim());
    setDetail({
      title: `Empleados - ${positionName}`,
      subtitle: `${filtered.length} registros`,
      rows: mapEmployeeRows(filtered),
      columns: employeeColumns,
      open: true
    });
    scrollToDetail();
  };

  const positionTotal = positionData.reduce((sum, item) => sum + item.value, 0);

  const openHireDetail = (year) => {
    if (!year) return;
    const filtered = employees.filter(row => String(row.hire_date || '').slice(0, 4) === String(year));
    setDetail({
      title: `Contrataciones ${year}`,
      subtitle: `${filtered.length} contrataciones`,
      rows: mapEmployeeRows(filtered).sort((a, b) => String(a.hire_date || '').localeCompare(String(b.hire_date || ''))),
      columns: employeeColumns,
      open: true
    });
    scrollToDetail();
  };

  return (
    <div className="pvm-page">
      <div className="pvm-header">
        <PageTitle
          icon={Activity}
          title="Monitor Pago Vacaciones"
          subtitle="Resumen operativo desde igillai1_pagovacaciones."
          color="#0ea5e9"
        />
        <div className="pvm-actions">
          <label className="pvm-filter">
            <span>Año</span>
            <select
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
              }}
            >
              <option value="">Todos los años</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </label>
          <label className="pvm-filter">
            <span>Mes</span>
            <select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>
              {MONTH_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <span className={`pvm-status ${error ? 'error' : 'ok'}`}>
            {error ? 'Sin conexion' : health?.database || 'Conectado'}
          </span>
          <button onClick={fetchData} title="Actualizar">
            <RefreshCw size={18} className={loading ? 'pvm-spin' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="pvm-alert">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="pvm-stats">
        <StatCard icon={Users} label="Empleados" value={employees.length} accent="#0ea5e9" subText={`${activeEmployees} activos`} />
        <StatCard icon={BriefcaseBusiness} label="Cargos distintos" value={positionData.length} accent="#22c55e" />
        <StatCard icon={CalendarDays} label="Pagos registrados" value={payments.length} accent="#f59e0b" subText={paymentTotal ? formatCurrency(paymentTotal) : 'Sin monto detectable'} />
        <StatCard icon={Database} label="Eventos auditoria" value={audit.length} accent="#8b5cf6" subText={health?.server_version || ''} />
      </div>

      <div className="pvm-grid">
        <section className="pvm-card pvm-chart pvm-bar-panel">
          <h3>Empleados por cargo</h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={positionData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDarkMode ? '#cbd5e1' : '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: isDarkMode ? '#cbd5e1' : '#475569' }} />
              <Tooltip />
              <Bar
                dataKey="value"
                radius={[8, 8, 0, 0]}
                fill="#0ea5e9"
                cursor="pointer"
                onClick={(data) => openPositionDetail(data?.payload?.name || data?.name)}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="pvm-card pvm-chart pvm-pie-panel">
          <h3>Distribucion de cargos</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={positionData}
                dataKey="value"
                nameKey="name"
                innerRadius={76}
                outerRadius={118}
                paddingAngle={3}
                cursor="pointer"
                onClick={(data) => openPositionDetail(data?.name)}
              >
                {positionData.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => [`${positionTotal ? ((value / positionTotal) * 100).toFixed(1) : 0}%`, 'Porcentaje']}
              />
            </PieChart>
          </ResponsiveContainer>
        </section>

        <section className="pvm-card pvm-chart pvm-wide">
          <h3>Contrataciones por anio</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={hireData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: isDarkMode ? '#cbd5e1' : '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: isDarkMode ? '#cbd5e1' : '#475569' }} />
              <Tooltip />
              <Bar
                dataKey="total"
                radius={[8, 8, 0, 0]}
                fill="#22c55e"
                cursor="pointer"
                onClick={(data) => openHireDetail(data?.payload?.year || data?.year)}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section ref={detailRef} className={`pvm-card pvm-detail ${detail.open ? 'open' : ''}`}>
          <div className="pvm-detail-head">
            <div>
              <h3>{detail.title}</h3>
              <p>{detail.subtitle}</p>
            </div>
            <button onClick={() => setDetail(prev => ({ ...prev, open: !prev.open }))}>
              {detail.open ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          {detail.open && (
            <div className="pvm-detail-table-wrap">
              <table className="pvm-detail-table">
                <thead>
                  <tr>
                    {detail.columns.map(column => (
                      <th key={column.key}>{column.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {detail.rows.length ? detail.rows.map((row, index) => (
                    <tr key={row.id || index}>
                      {detail.columns.map(column => (
                        <td key={column.key}>{row[column.key] || '-'}</td>
                      ))}
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={detail.columns.length} className="pvm-empty">Sin registros para mostrar.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <style>{`
        .pvm-page {
          min-height: 100vh;
          padding: 2.5rem;
          background: ${isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'};
        }
        .pvm-header,
        .pvm-actions {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
        }
        .pvm-actions {
          align-items: center;
        }
        .pvm-filter {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          background: ${isDarkMode ? 'rgba(15,23,42,0.5)' : '#ffffff'};
          color: var(--text-secondary);
          border-radius: 0.75rem;
          padding: 0.55rem 0.75rem;
        }
        .pvm-filter span {
          font-size: 0.72rem;
          font-weight: 900;
        }
        .pvm-filter input,
        .pvm-filter select {
          min-width: 84px;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text-primary);
          font-size: 0.82rem;
          font-weight: 800;
        }
        .pvm-actions button {
          width: 42px;
          height: 42px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 0.75rem;
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          background: ${isDarkMode ? 'rgba(30,41,59,0.72)' : '#ffffff'};
          color: var(--text-primary);
        }
        .pvm-status {
          border-radius: 999px;
          padding: 0.55rem 0.8rem;
          font-size: 0.75rem;
          font-weight: 900;
        }
        .pvm-status.ok {
          color: #047857;
          background: #ecfdf5;
          border: 1px solid #bbf7d0;
        }
        .pvm-status.error {
          color: #dc2626;
          background: #fef2f2;
          border: 1px solid #fecaca;
        }
        .pvm-alert {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          margin: 1.25rem 0;
          border-radius: 0.85rem;
          padding: 0.85rem 1rem;
          color: #dc2626;
          background: rgba(239,68,68,0.08);
          border: 1px solid rgba(239,68,68,0.18);
          font-weight: 800;
        }
        .pvm-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 1rem;
          margin: 2rem 0;
        }
        .pvm-card {
          background: ${isDarkMode ? 'rgba(30,41,59,0.62)' : '#ffffff'};
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          border-radius: 1rem;
          box-shadow: ${isDarkMode ? '0 14px 32px rgba(0,0,0,0.18)' : '0 10px 30px rgba(15,23,42,0.05)'};
        }
        .pvm-stat {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1.15rem;
        }
        .pvm-stat-icon {
          width: 48px;
          height: 48px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid;
          border-radius: 0.9rem;
          flex: 0 0 auto;
        }
        .pvm-stat p,
        .pvm-stat span {
          margin: 0;
          color: var(--text-secondary);
          font-size: 0.72rem;
          font-weight: 800;
        }
        .pvm-stat strong {
          display: block;
          color: var(--text-primary);
          font-size: 1.65rem;
          line-height: 1.1;
          margin: 0.2rem 0;
        }
        .pvm-grid {
          display: grid;
          grid-template-columns: minmax(0, 2fr) minmax(260px, 0.8fr);
          gap: 1.25rem;
        }
        .pvm-chart,
        .pvm-detail {
          min-width: 0;
          padding: 1.25rem;
        }
        .pvm-wide {
          grid-column: span 2;
        }
        .pvm-chart h3,
        .pvm-detail h3 {
          margin: 0 0 1rem;
          color: var(--text-primary);
          font-size: 0.95rem;
          font-weight: 900;
        }
        .pvm-detail {
          grid-column: span 2;
        }
        .pvm-detail-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
          flex-wrap: wrap;
        }
        .pvm-detail-head h3 {
          margin-bottom: 0.25rem;
        }
        .pvm-detail-head p {
          margin: 0;
          color: var(--text-secondary);
          font-size: 0.76rem;
          font-weight: 800;
        }
        .pvm-detail-head button {
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          background: ${isDarkMode ? 'rgba(15,23,42,0.5)' : '#f8fafc'};
          color: var(--text-primary);
          border-radius: 0.75rem;
          padding: 0.6rem 0.85rem;
          font-size: 0.76rem;
          font-weight: 900;
        }
        .pvm-detail-table-wrap {
          margin-top: 1rem;
          overflow: auto;
          max-height: 360px;
          border-radius: 0.85rem;
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0'};
        }
        .pvm-detail-table {
          width: 100%;
          min-width: 720px;
          border-collapse: separate;
          border-spacing: 0;
        }
        .pvm-detail-table th {
          position: sticky;
          top: 0;
          background: ${isDarkMode ? '#1e293b' : '#f8fafc'};
          color: var(--text-secondary);
          text-align: left;
          font-size: 0.72rem;
          font-weight: 900;
          padding: 0.8rem 0.9rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0'};
        }
        .pvm-detail-table td {
          color: var(--text-primary);
          font-size: 0.8rem;
          font-weight: 700;
          padding: 0.8rem 0.9rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : '#edf2f7'};
        }
        .pvm-empty {
          color: var(--text-secondary);
          font-size: 0.76rem;
          font-weight: 750;
          text-align: center;
          padding: 1.5rem !important;
        }
        .pvm-spin {
          animation: pvmSpin 1s linear infinite;
        }
        @keyframes pvmSpin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 1100px) {
          .pvm-stats,
          .pvm-grid {
            grid-template-columns: 1fr;
          }
          .pvm-wide {
            grid-column: auto;
          }
          .pvm-detail {
            grid-column: auto;
          }
        }
      `}</style>
    </div>
  );
};

export default PagovacacionesMonitor;
