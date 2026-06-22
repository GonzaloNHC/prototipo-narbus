import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Database, RefreshCw, Search, Table2 } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import {
  getPagovacacionesColumns,
  getPagovacacionesHealth,
  getPagovacacionesRows,
  getPagovacacionesTables
} from '../services/pagovacacionesService';

const TABLE_LABELS = {
  employees: 'Empleados',
  vacation_payments: 'Pagos de vacaciones',
  audit_log: 'Auditoria'
};

const COLUMN_LABELS = {
  id: 'ID',
  employee_name: 'Empleado',
  first_name: 'Nombre',
  last_name: 'Apellido',
  rut: 'RUT',
  position: 'Cargo',
  hire_date: 'Fecha contratacion',
  is_active: 'Estado',
  created_at: 'Fecha creacion',
  updated_at: 'Fecha actualizacion',
  employee_id: 'ID empleado',
  registration_date: 'Fecha registro',
  vacation_year: 'Ano vacaciones',
  payment_date: 'Fecha pago',
  days_paid: 'Dias pagados',
  amount: 'Monto',
  payment_amount: 'Monto pago',
  total: 'Total',
  date: 'Fecha',
  created_by: 'Creado por',
  entity_type: 'Entidad',
  entity_id: 'ID entidad',
  user_id: 'Usuario',
  ip_address: 'IP',
  action: 'Accion',
  event: 'Evento',
  details: 'Detalle',
  description: 'Descripcion'
};

const HIDDEN_COLUMNS_BY_TABLE = {
  employees: ['created_at', 'updated_at'],
  vacation_payments: ['employee_id', 'created_by', 'created_at', 'updated_at'],
  audit_log: ['ip_address']
};

const SORT_OPTIONS_BY_TABLE = {
  employees: [
    { value: 'hire_date', label: 'Fecha contratacion' },
    { value: 'id', label: 'ID' }
  ],
  vacation_payments: [
    { value: 'payment_date', label: 'Fecha pago' },
    { value: 'registration_date', label: 'Fecha registro' },
    { value: 'id', label: 'ID' }
  ],
  audit_log: [
    { value: 'created_at', label: 'Fecha' },
    { value: 'entity_id', label: 'ID entidad' },
    { value: 'id', label: 'ID' }
  ]
};

const DEFAULT_SORT_BY_TABLE = {
  employees: 'hire_date',
  vacation_payments: 'payment_date',
  audit_log: 'created_at'
};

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

const formatDetails = (value) => {
  if (!value) return '-';
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    if (parsed && typeof parsed === 'object') {
      return Object.entries(parsed)
        .map(([key, itemValue]) => {
          const label = COLUMN_LABELS[key] || (key === 'monto' ? 'Monto' : key);
          return `${label}: ${itemValue}`;
        })
        .join(' | ');
    }
  } catch {
    return String(value);
  }
  return String(value);
};

const PAGE_SIZE = 25;

const formatCellValue = (columnName, value) => {
  if (value === null || value === undefined || value === '') return '-';

  const sensitivePattern = /(password|pass|token|secret|remember|hash)/i;
  if (sensitivePattern.test(columnName)) return '••••••••';

  if (typeof value === 'boolean') return value ? 'Si' : 'No';
  if (columnName === 'is_active') return Number(value) === 1 ? 'Activo' : 'Inactivo';
  if (columnName === 'details') return formatDetails(value);
  if (columnName === 'entity_type') return String(value).charAt(0).toUpperCase() + String(value).slice(1);
  if (columnName === 'action') return String(value).charAt(0).toUpperCase() + String(value).slice(1);
  if (columnName === 'payment_amount') return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(Number(value) || 0);

  // If the value is an object (e.g., validation error payload), stringify it for safe rendering
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
};

const getPrimaryText = (row, tableName) => {
  if (tableName === 'employees') {
    return [row.first_name, row.last_name].filter(Boolean).join(' ') || `Empleado ${row.id}`;
  }
  if (tableName === 'vacation_payments') {
    return row.employee_id ? `Empleado ${row.employee_id}` : `Pago ${row.id}`;
  }
  if (tableName === 'audit_log') {
    const action = row.action ? String(row.action).charAt(0).toUpperCase() + String(row.action).slice(1) : 'Evento';
    const entity = row.entity_type || 'registro';
    return `${action} ${entity} #${row.entity_id || row.id}`;
  }
  return row.action || row.event || `Registro ${row.id || ''}`;
};

const StatusPill = ({ health, loading, error }) => {
  if (loading) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-500">
        <RefreshCw size={14} className="animate-spin" />
        Conectando
      </span>
    );
  }

  if (error) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
        <AlertCircle size={14} />
        Sin conexion
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
      <CheckCircle2 size={14} />
      {health?.database || 'Conectado'}
    </span>
  );
};

const PagovacacionesDashboard = ({ initialTable = 'employees', title = 'Pago Vacaciones', subtitle = 'Consulta de datos externos desde igillai1_pagovacaciones.' }) => {
  const { isDarkMode } = useTheme();
  const [health, setHealth] = useState(null);
  const [tables, setTables] = useState([]);
  const [columns, setColumns] = useState([]);
  const [rowsData, setRowsData] = useState({ rows: [], total: 0, limit: PAGE_SIZE, offset: 0 });
  const [selectedTable, setSelectedTable] = useState(initialTable);
  const [sortBy, setSortBy] = useState(DEFAULT_SORT_BY_TABLE[initialTable] || 'id');
  const [employeesLookup, setEmployeesLookup] = useState({});
  const [selectedYear, setSelectedYear] = useState('');
const [availableYears, setAvailableYears] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [rowsLoading, setRowsLoading] = useState(false);
  const [error, setError] = useState('');

  const totalPages = Math.max(1, Math.ceil((rowsData.total || 0) / PAGE_SIZE));

  const displayColumns = useMemo(() => {
    const hidden = HIDDEN_COLUMNS_BY_TABLE[selectedTable] || [];
    const filtered = columns.filter(column => !hidden.includes(column.name));
    if (selectedTable === 'vacation_payments') {
      return [{ name: 'employee_name', type: 'varchar', nullable: true }, ...filtered];
    }
    return filtered;
  }, [columns, selectedTable]);

  const enrichedRows = useMemo(() => {
    if (selectedTable !== 'vacation_payments') return rowsData.rows || [];
    return (rowsData.rows || []).map(row => ({
      ...row,
      employee_name: employeesLookup[row.employee_id] || `Empleado ${row.employee_id}`
    }));
  }, [rowsData.rows, selectedTable, employeesLookup]);

  const visibleRows = useMemo(() => {
    if (!search.trim()) return enrichedRows;
    const needle = search.trim().toLowerCase();
    return enrichedRows.filter(row =>
      Object.values(row).some(value => String(value ?? '').toLowerCase().includes(needle))
    );
  }, [enrichedRows, search]);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const [healthData, tableData] = await Promise.all([
        getPagovacacionesHealth(),
        getPagovacacionesTables()
      ]);
      setHealth(healthData);
      setTables(tableData.filter(table => table.name !== 'users'));
      if (!tableData.some(table => table.name === selectedTable) && tableData[0]?.name) {
        setSelectedTable(tableData[0].name);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || 'No se pudo conectar con Pago Vacaciones');
    } finally {
      setLoading(false);
    }
  };

  const fetchTableData = async () => {
    setRowsLoading(true);
    setError('');
    try {
      const offset = (page - 1) * PAGE_SIZE;
      const requests = [
        getPagovacacionesColumns(selectedTable),
        getPagovacacionesRows(selectedTable, {
          limit: PAGE_SIZE,
          offset,
          order_by: sortBy,
          anio: selectedYear || undefined,
          mes: selectedMonth || undefined
        })
      ];

      if (selectedTable === 'vacation_payments' && Object.keys(employeesLookup).length === 0) {
        requests.push(getPagovacacionesRows('employees', { limit: 5000, offset: 0, order_by: 'id' }));
      }

      const [columnsData, rowsResponse, employeesResponse] = await Promise.all(requests);
      setColumns(columnsData);
      // Guard against unexpected API shape (e.g., 422 returns {type, loc, msg, input, ctx})
      if (!rowsResponse || !Array.isArray(rowsResponse.rows)) {
        setError('Respuesta inesperada del servidor al cargar filas');
        setRowsData({ rows: [], total: 0, limit: PAGE_SIZE, offset: 0 });
      } else {
        setRowsData(rowsResponse);
      }
      if (employeesResponse?.rows) {
        setEmployeesLookup(
          employeesResponse.rows.reduce((acc, employee) => {
            acc[employee.id] = [employee.first_name, employee.last_name].filter(Boolean).join(' ') || `Empleado ${employee.id}`;
            return acc;
          }, {})
        );
      }
    } catch (err) {
      setError(err?.response?.data?.detail || 'No se pudieron cargar los datos');
      setColumns([]);
      setRowsData({ rows: [], total: 0, limit: PAGE_SIZE, offset: 0 });
    } finally {
      setRowsLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    let active = true;
    const loadYears = async () => {
      try {
        const res = await getPagovacacionesRows(selectedTable, {
          limit: 5000,
          offset: 0,
          order_by: 'id'
        });
        if (!active) return;
        if (res && Array.isArray(res.rows)) {
          const yearsSet = new Set();
          res.rows.forEach(row => {
            const dateStr = row.payment_date || row.registration_date || row.created_at || row.date || row.hire_date;
            if (dateStr) {
              const yr = new Date(dateStr).getFullYear();
              if (!isNaN(yr)) yearsSet.add(yr);
            }
          });
          setAvailableYears(Array.from(yearsSet).sort((a, b) => b - a));
        } else {
          setAvailableYears([]);
        }
      } catch (err) {
        console.error("Error loading available years for dashboard table:", selectedTable, err);
        if (active) setAvailableYears([]);
      }
    };
    loadYears();
    return () => {
      active = false;
    };
  }, [selectedTable]);

  useEffect(() => {
    setSelectedTable(initialTable);
    setSortBy(DEFAULT_SORT_BY_TABLE[initialTable] || 'id');
    setPage(1);
    setSearch('');
  }, [initialTable]);

  useEffect(() => {
    fetchTableData();
  }, [selectedTable, page, sortBy, selectedYear, selectedMonth]);

  const handleTableChange = (tableName) => {
    setSelectedTable(tableName);
    setSortBy(DEFAULT_SORT_BY_TABLE[tableName] || 'id');
    setPage(1);
    setSearch('');
  };

  return (
    <div style={{
      padding: '2.5rem',
      minHeight: '100vh',
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : 'var(--bg-secondary)'
    }}>
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <PageTitle
          icon={Database}
          title={title}
          subtitle={subtitle}
          color="#0ea5e9"
        />
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <StatusPill health={health} loading={loading} error={error} />
          <button
            onClick={() => {
              fetchInitialData();
              fetchTableData();
            }}
            className="pv-icon-button"
            title="Actualizar"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {error && (
        <div className="pv-alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="pv-grid pv-grid-single">
        <section className="pv-panel pv-main">
          <div className="pv-toolbar">
            <div>
              <h2>{TABLE_LABELS[selectedTable] || selectedTable}</h2>
              <p>{rowsData.total || 0} registros disponibles</p>
            </div>
            <label className="pv-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar en esta pagina"
              />
            </label>
            <label className="pv-sort">
              <span>Ordenar</span>
              <select
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value);
                  setPage(1);
                }}
              >
                {(SORT_OPTIONS_BY_TABLE[selectedTable] || SORT_OPTIONS_BY_TABLE.audit_log).map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="pv-sort">
              <span>Año</span>
              <select
                value={selectedYear}
                onChange={(event) => {
                  setSelectedYear(event.target.value);
                  setPage(1);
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
            <label className="pv-sort">
              <span>Mes</span>
              <select
                value={selectedMonth}
                onChange={(event) => {
                  setSelectedMonth(event.target.value);
                  setPage(1);
                }}
              >
                {MONTH_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="pv-table-wrap">
            <table className="pv-data-table">
              <thead>
                <tr>
                  <th>Registro</th>
                  {displayColumns.map(column => (
                    <th key={column.name}>{COLUMN_LABELS[column.name] || column.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rowsLoading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <tr key={`loading-${index}`}>
                      <td colSpan={displayColumns.length + 1}>
                        <div className="pv-skeleton" />
                      </td>
                    </tr>
                  ))
                ) : visibleRows.length > 0 ? (
                  visibleRows.map((row, index) => (
                    <tr key={`${selectedTable}-${row.id || index}`}>
                      <td className="pv-primary-cell">{getPrimaryText(row, selectedTable)}</td>
                      {displayColumns.map(column => (
                        <td key={column.name}>{formatCellValue(column.name, row[column.name])}</td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={displayColumns.length + 1} className="pv-empty">
                      No hay registros para mostrar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pv-pagination">
            <button disabled={page <= 1 || rowsLoading} onClick={() => setPage(prev => Math.max(1, prev - 1))}>
              Anterior
            </button>
            <span>Pagina {page} de {totalPages}</span>
            <button disabled={page >= totalPages || rowsLoading} onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}>
              Siguiente
            </button>
          </div>
        </section>
      </div>

      <style>{`
        .pv-grid {
          display: grid;
          grid-template-columns: minmax(220px, 280px) 1fr;
          gap: 1.5rem;
          align-items: start;
        }
        .pv-grid-single {
          grid-template-columns: minmax(0, 1fr);
        }
        .pv-panel {
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.62)' : '#ffffff'};
          border: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'var(--border-color)'};
          border-radius: 1rem;
          box-shadow: ${isDarkMode ? '0 14px 32px rgba(0,0,0,0.18)' : '0 10px 30px rgba(15, 23, 42, 0.05)'};
        }
        .pv-side {
          padding: 1rem;
          position: sticky;
          top: 1rem;
        }
        .pv-main {
          min-width: 0;
          overflow: hidden;
        }
        .pv-panel-title {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: var(--text-primary);
          font-size: 0.85rem;
          font-weight: 800;
          margin-bottom: 0.75rem;
        }
        .pv-table-list {
          display: grid;
          gap: 0.5rem;
        }
        .pv-table-option {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          border: 1px solid transparent;
          border-radius: 0.75rem;
          padding: 0.75rem;
          background: transparent;
          color: var(--text-secondary);
          font-weight: 800;
          text-align: left;
          transition: all 0.2s ease;
        }
        .pv-table-option small {
          color: var(--text-secondary);
          font-size: 0.68rem;
          font-weight: 700;
        }
        .pv-table-option.active {
          background: rgba(14, 165, 233, 0.12);
          border-color: rgba(14, 165, 233, 0.22);
          color: #0284c7;
        }
        .pv-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
          padding: 1.25rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
        }
        .pv-toolbar h2 {
          color: var(--text-primary);
          font-size: 1.15rem;
          font-weight: 900;
          margin: 0;
        }
        .pv-toolbar p {
          color: var(--text-secondary);
          font-size: 0.78rem;
          font-weight: 700;
          margin: 0.25rem 0 0;
        }
        .pv-search {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          min-width: 260px;
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          background: ${isDarkMode ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc'};
          color: var(--text-secondary);
          border-radius: 0.75rem;
          padding: 0.65rem 0.75rem;
        }
        .pv-search input {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text-primary);
          font-size: 0.85rem;
          font-weight: 700;
        }
        .pv-sort {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          background: ${isDarkMode ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc'};
          color: var(--text-secondary);
          border-radius: 0.75rem;
          padding: 0.55rem 0.75rem;
          white-space: nowrap;
        }
        .pv-sort span {
          font-size: 0.72rem;
          font-weight: 900;
        }
        .pv-sort select,
        .pv-sort input {
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text-primary);
          font-size: 0.82rem;
          font-weight: 800;
          min-width: 84px;
        }
        .pv-table-wrap {
          overflow: auto;
          max-height: calc(100vh - 330px);
        }
        .pv-data-table {
          width: 100%;
          min-width: 900px;
          border-collapse: separate;
          border-spacing: 0;
        }
        .pv-data-table th {
          position: sticky;
          top: 0;
          z-index: 1;
          background: ${isDarkMode ? '#1e293b' : '#f8fafc'};
          color: var(--text-secondary);
          font-size: 0.72rem;
          font-weight: 900;
          text-align: left;
          padding: 0.85rem 1rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          white-space: nowrap;
        }
        .pv-data-table td {
          color: var(--text-primary);
          font-size: 0.8rem;
          font-weight: 650;
          padding: 0.85rem 1rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : '#edf2f7'};
          white-space: nowrap;
        }
        .pv-primary-cell {
          font-weight: 900 !important;
          color: #0284c7 !important;
        }
        .pv-pagination {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem 1.25rem;
          color: var(--text-secondary);
          font-size: 0.78rem;
          font-weight: 800;
        }
        .pv-pagination button,
        .pv-icon-button {
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'var(--border-color)'};
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.72)' : '#ffffff'};
          color: var(--text-primary);
          border-radius: 0.75rem;
          font-weight: 800;
          padding: 0.65rem 0.85rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }
        .pv-pagination button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .pv-alert {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          margin-bottom: 1rem;
          border: 1px solid rgba(239, 68, 68, 0.18);
          background: rgba(239, 68, 68, 0.08);
          color: #dc2626;
          border-radius: 0.85rem;
          padding: 0.85rem 1rem;
          font-size: 0.85rem;
          font-weight: 800;
        }
        .pv-skeleton {
          height: 22px;
          width: 100%;
          border-radius: 0.5rem;
          background: ${isDarkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0'};
          animation: pvPulse 1.4s ease-in-out infinite;
        }
        .pv-empty {
          text-align: center;
          color: var(--text-secondary) !important;
          padding: 2rem !important;
        }
        @keyframes pvPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
        @media (max-width: 980px) {
          .pv-grid {
            grid-template-columns: 1fr;
          }
          .pv-side {
            position: static;
          }
          .pv-toolbar {
            align-items: stretch;
            flex-direction: column;
          }
          .pv-search,
          .pv-sort {
            min-width: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default PagovacacionesDashboard;
