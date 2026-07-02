import React, { useEffect, useMemo, useState, useRef } from 'react';
import { AlertCircle, CheckCircle2, Database, RefreshCw, Search, Table2, Edit3, PlusCircle, Printer, Trash2, X, UploadCloud, FileUp, Info } from 'lucide-react';
import PageTitle from '../../../components/ui/PageTitle';
import { useTheme } from '../../../context/ThemeContext';
import {
  createVacationPayment,
  deleteVacationPayment,
  getPagovacacionesColumns,
  getPagovacacionesHealth,
  getPagovacacionesRows,
  getPagovacacionesTables,
  updateVacationPayment,
  importEmployeesFile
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

const VACATION_TYPES = [
  { value: 'taken', label: 'Vac. Tomadas' },
  { value: 'paid', label: 'Vac. Pagadas' },
  { value: 'partial', label: 'Vac. Parciales' }
];

const VACATION_TYPE_LABELS = {
  taken: 'VACACIONES TOMADAS',
  paid: 'VACACIONES PAGADAS',
  partial: 'VACACIONES PARCIALES'
};

const getTodayDate = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseVacationDetails = (value) => {
  if (!value) return {};
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return { observacion: String(value) };
  }
};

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

const toInputDate = (value) => {
  if (!value) return getTodayDate();
  return String(value).slice(0, 10);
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
  const [sortDir, setSortDir] = useState('ASC');
  const [employeesLookup, setEmployeesLookup] = useState({});
  const [employeeMetaLookup, setEmployeeMetaLookup] = useState({});
  const [employeesList, setEmployeesList] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [availableYears, setAvailableYears] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [rowsLoading, setRowsLoading] = useState(false);
  const [error, setError] = useState('');

  // MODAL STATES
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    id: null, employee_id: '', registration_date: getTodayDate(),
    vacation_year: new Date().getFullYear(), payment_date: getTodayDate(),
    days_paid: '', amount: '', type: 'taken', observacion: ''
  });
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printData, setPrintData] = useState(null);

  // IMPORT MODAL STATES
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  const printRef = useRef();

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir(prev => prev === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(column);
      setSortDir('ASC');
    }
    setPage(1);
  };

  const handleOpenModal = (row = null) => {
    if (row) {
      setIsEditing(true);
      const details = parseVacationDetails(row.details);
      setFormData({
        id: row.id,
        employee_id: row.employee_id || '',
        registration_date: toInputDate(row.registration_date),
        vacation_year: row.vacation_year || new Date().getFullYear(),
        payment_date: toInputDate(row.payment_date),
        days_paid: row.days_paid || '',
        amount: row.payment_amount || row.amount || '',
        type: details.TIPO || 'taken',
        observacion: details.observacion || formatDetails(row.details) || ''
      });
    } else {
      setIsEditing(false);
      setFormData({
        id: null, employee_id: '', registration_date: getTodayDate(),
        vacation_year: new Date().getFullYear(), payment_date: getTodayDate(),
        days_paid: '', amount: '', type: 'taken', observacion: ''
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleSaveModal = async () => {
    try {
      const payload = {
        employee_id: formData.employee_id,
        registration_date: formData.registration_date,
        vacation_year: formData.vacation_year,
        payment_date: formData.payment_date,
        days_paid: formData.days_paid,
        payment_amount: formData.amount,
        details: JSON.stringify({ TIPO: formData.type, observacion: formData.observacion })
      };
      
      if (isEditing) {
        await updateVacationPayment(formData.id, payload);
      } else {
        await createVacationPayment(payload);
      }
      setShowModal(false);
      fetchTableData();
    } catch (err) {
      alert('Error al guardar: ' + (err?.response?.data?.detail || err.message));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Está seguro de que desea eliminar este registro?')) {
      try {
        await deleteVacationPayment(id);
        fetchTableData();
      } catch (err) {
        alert('Error al eliminar: ' + (err?.response?.data?.detail || err.message));
      }
    }
  };

  const handlePrint = (row) => {
    setPrintData(row);
    setShowPrintModal(true);
  };

  const executePrint = () => {
    window.print();
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImportFile(e.target.files[0]);
    }
  };

  const handleImportSubmit = async () => {
    if (!importFile) return;
    setIsImporting(true);
    try {
      await importEmployeesFile(importFile);
      setShowImportModal(false);
      setImportFile(null);
      fetchTableData();
      alert('Empleados importados correctamente');
    } catch (err) {
      alert('Error al importar empleados: ' + (err?.response?.data?.detail || err.message));
    } finally {
      setIsImporting(false);
    }
  };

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
      employee_name: employeeMetaLookup[row.employee_id]?.name || employeesLookup[row.employee_id] || `Empleado ${row.employee_id}`,
      employee_rut: employeeMetaLookup[row.employee_id]?.rut || row.employee_rut || row.rut,
      employee_position: employeeMetaLookup[row.employee_id]?.position || row.employee_position || row.position
    }));
  }, [rowsData.rows, selectedTable, employeesLookup, employeeMetaLookup]);

  const visibleRows = useMemo(() => {
    let rows = enrichedRows;
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      rows = rows.filter(row =>
        Object.values(row).some(value => String(value ?? '').toLowerCase().includes(needle))
      );
    }
    if (sortDir === 'DESC') {
      rows = [...rows].reverse();
    }
    return rows;
  }, [enrichedRows, search, sortDir]);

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
          order_by: sortBy.replace(/ DESC$/i, '').trim(), // siempre enviamos solo el nombre de columna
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
        const employeeItems = employeesResponse.rows.map((employee) => {
          const name = [employee.first_name, employee.last_name].filter(Boolean).join(' ') || employee.name || `Empleado ${employee.id}`;
          const rut = employee.rut || employee.run || employee.document || '';
          const position = employee.position || employee.cargo || '';
          return {
            id: employee.id,
            name,
            rut,
            position,
            label: rut ? `${name} (${rut})` : name
          };
        });
        setEmployeesList(employeeItems);
        setEmployeesLookup(
          employeeItems.reduce((acc, employee) => {
            acc[employee.id] = employee.name;
            return acc;
          }, {})
        );
        setEmployeeMetaLookup(
          employeeItems.reduce((acc, employee) => {
            acc[employee.id] = employee;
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
    setSortDir('ASC');
    setPage(1);
    setSearch('');
  };

  const getEmployeeInitials = (name) => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'PV';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  };

  const formatMoney = (value) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
      .format(Number(value) || 0)
      .replace(/\$/g, '$ ');

  const formatShortDate = (value) => {
    if (!value) return '-';
    const strVal = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(strVal)) {
      const [year, month, day] = strVal.split('-');
      return `${day}/${month}/${year}`;
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return strVal.slice(0, 10);
    return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
  };

  return (
    <div style={{
      padding: '2.5rem',
      minHeight: '100vh',
      background: isDarkMode ? 'radial-gradient(circle at top right, #0f172a 0%, #020617 100%)' : '#eef3f9'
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
          <div className={`pv-toolbar ${selectedTable === 'vacation_payments' ? 'pv-vacation-toolbar' : ''}`}>
            <div className={selectedTable === 'vacation_payments' ? 'pv-vacation-heading' : ''}>
              <h2>{TABLE_LABELS[selectedTable] || selectedTable}</h2>
              <p>{rowsData.total || 0} registros disponibles</p>
            </div>
            <label className="pv-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={selectedTable === 'vacation_payments' ? 'Buscar empleado o RUT...' : 'Buscar en esta pagina'}
              />
            </label>
            <label className="pv-sort">
              <span>Ordenar</span>
              <select
                value={sortBy.replace(/ DESC$/i, '').trim()}
                onChange={(event) => {
                  setSortBy(event.target.value);
                  setSortDir('ASC');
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
                onChange={(e) => {
                  setSelectedYear(e.target.value);
                  setPage(1);
                }}
                className="pv-filter"
              >
                <option value="">Todos los años</option>
                {availableYears.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </label>
            <label className="pv-sort">
              {selectedTable === 'vacation_payments' && (
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(e.target.value);
                    setPage(1);
                  }}
                  className="pv-filter"
                >
                  {MONTH_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              )}
            </label>
            {selectedTable === 'vacation_payments' && (
              <div style={{ marginLeft: 'auto' }}>
                <button 
                  type="button"
                  className="pv-register-button" 
                  onClick={(event) => {
                    event.preventDefault();
                    handleOpenModal();
                  }}
                  style={{ background: 'transparent', color: '#000', border: '1px solid #ccc', padding: '0.5rem 1rem' }}
                >
                  <PlusCircle size={18} /> Registro Vacaciones
                </button>
              </div>
            )}
            {selectedTable === 'employees' && (
              <div style={{ marginLeft: 'auto' }}>
                <button 
                  type="button"
                  className="pv-register-button" 
                  onClick={(event) => {
                    event.preventDefault();
                    setShowImportModal(true);
                  }}
                  style={{ background: 'transparent', color: '#000', border: '1px solid #ccc', padding: '0.5rem 1rem' }}
                >
                  <FileUp size={18} /> Importar Excel
                </button>
              </div>
            )}
          </div>

          <div className="pv-table-wrap">
            <table className="pv-data-table">
              {selectedTable === 'vacation_payments' ? (
                <>
                  <thead>
                    <tr>
                      <th className="pv-employee-col pv-sortable" onClick={() => handleSort('employee_id')}>
                        EMPLEADO {sortBy === 'employee_id' && <span style={{ fontSize: '0.75rem' }}>{sortDir === 'DESC' ? '↓' : '↑'}</span>}
                      </th>
                      <th className="pv-center-col pv-sortable" onClick={() => handleSort('vacation_year')}>
                        AÑO {sortBy === 'vacation_year' && <span style={{ fontSize: '0.75rem' }}>{sortDir === 'DESC' ? '↓' : '↑'}</span>}
                      </th>
                      <th className="pv-center-col pv-sortable" onClick={() => handleSort('days_paid')}>
                        DÍAS {sortBy === 'days_paid' && <span style={{ fontSize: '0.75rem' }}>{sortDir === 'DESC' ? '↓' : '↑'}</span>}
                      </th>
                      <th className="pv-money-col pv-sortable" onClick={() => handleSort('payment_amount')}>
                        MONTO {sortBy === 'payment_amount' && <span style={{ fontSize: '0.75rem' }}>{sortDir === 'DESC' ? '↓' : '↑'}</span>}
                      </th>
                      <th className="pv-date-col pv-sortable" onClick={() => handleSort('registration_date')}>
                        F. REGISTRO {sortBy === 'registration_date' && <span style={{ fontSize: '0.75rem' }}>{sortDir === 'DESC' ? '↓' : '↑'}</span>}
                      </th>
                      <th className="pv-actions-col">ACCIONES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rowsLoading ? (
                      Array.from({ length: 6 }).map((_, index) => (
                        <tr key={`loading-${index}`}>
                          <td colSpan={6}>
                            <div className="pv-skeleton" />
                          </td>
                        </tr>
                      ))
                    ) : visibleRows.length > 0 ? (
                      visibleRows.map((row, index) => {
                        const employeeName = row.employee_name || `Empleado ${row.employee_id || row.id}`;
                        return (
                          <tr key={`${selectedTable}-${row.id || index}`}>
                            <td className="pv-employee-cell">
                              <span className="pv-avatar">{getEmployeeInitials(employeeName)}</span>
                              <span>
                                <strong>{employeeName}</strong>
                                <small>{row.employee_rut || row.rut || row.employee_id || '-'}</small>
                              </span>
                            </td>
                            <td className="pv-center-col">{row.vacation_year || '-'}</td>
                            <td className="pv-center-col"><span className="pv-days-chip">{row.days_paid || 0}</span></td>
                            <td className="pv-money-col">{formatMoney(row.payment_amount ?? row.amount)}</td>
                            <td className="pv-date-col">{formatShortDate(row.registration_date || row.payment_date)}</td>
                            <td className="pv-actions-cell">
                              <div className="pv-row-actions">
                                <button type="button" onClick={(event) => { event.stopPropagation(); handlePrint(row); }} className="print" title="Imprimir"><Printer size={16} /></button>
                                <button type="button" onClick={(event) => { event.stopPropagation(); handleOpenModal(row); }} className="edit" title="Editar"><Edit3 size={16} /></button>
                                <button type="button" onClick={(event) => { event.stopPropagation(); handleDelete(row.id); }} className="danger" title="Eliminar"><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="pv-empty">
                          No hay registros para mostrar.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </>
              ) : (
                <>
                  <thead>
                    <tr>
                      <th>Registro</th>
                      {displayColumns.map(col => (
                        <th
                          key={col.name}
                          className="pv-sortable"
                          onClick={() => handleSort(col.name)}
                        >
                          {COLUMN_LABELS[col.name] || col.name.toUpperCase()}
                          {sortBy.replace(/ DESC$/i, '').trim() === col.name && (
                            <span style={{ marginLeft: '4px', fontSize: '0.75rem' }}>
                              {sortDir === 'DESC' ? '↓' : '↑'}
                            </span>
                          )}
                        </th>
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
                </>
              )}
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

      {showModal && (
        <div className="pv-modal-backdrop">
          <div className="pv-vacation-modal">
            <div className="pv-modal-head">
              <div>
                <h2>{isEditing ? 'Editar Registro' : 'Nuevo Registro'}</h2>
                <p>Complete los datos para el registro de vacaciones</p>
              </div>
              <button type="button" onClick={handleCloseModal} className="pv-modal-close"><X size={24} /></button>
            </div>
            <div className="pv-modal-body">
              <div className="pv-field">
                <span>Empleado</span>
                <select value={formData.employee_id} onChange={e => setFormData({...formData, employee_id: e.target.value})}>
                  <option value="">Seleccionar empleado...</option>
                  {employeesList.map(employee => (
                    <option key={employee.id} value={employee.id}>
                      {employee.label}
                    </option>
                  ))}
                  {formData.employee_id && !employeesList.some(employee => String(employee.id) === String(formData.employee_id)) && (
                    <option value={formData.employee_id}>Empleado {formData.employee_id}</option>
                  )}
                </select>
              </div>
              <div className="pv-field">
                <span>Fecha Registro</span>
                <input type="date" value={formData.registration_date} onChange={e => setFormData({...formData, registration_date: e.target.value})} />
              </div>
              <div className="pv-field">
                <span>Año Vacaciones</span>
                <input type="number" value={formData.vacation_year} onChange={e => setFormData({...formData, vacation_year: e.target.value})} />
              </div>
              <div className="pv-field">
                <span>Fecha Pago</span>
                <input type="date" value={formData.payment_date} onChange={e => setFormData({...formData, payment_date: e.target.value})} />
              </div>
              <div className="pv-field">
                <span>Días</span>
                <input type="number" value={formData.days_paid} onChange={e => setFormData({...formData, days_paid: e.target.value})} placeholder="Cantidad de días" />
              </div>
              <div className="pv-field">
                <span>Monto ($)</span>
                <input type="number" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} placeholder="Monto del pago" />
              </div>
              <div className="pv-field pv-full">
                <span>Tipo de Vacaciones</span>
                <div className="pv-type-grid">
                  {VACATION_TYPES.map(vt => (
                    <button type="button" key={vt.value} className={`pv-type-option ${formData.type === vt.value ? 'active' : ''}`} onClick={() => setFormData({...formData, type: vt.value})}>
                      {vt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="pv-field pv-full">
                <span>Observaciones</span>
                <textarea value={formData.observacion} onChange={e => setFormData({...formData, observacion: e.target.value})} placeholder="Añadir observaciones o detalles extras..." rows={3} />
              </div>
            </div>
            <div className="pv-modal-actions">
              <button type="button" onClick={handleCloseModal} className="pv-cancel">Cancelar</button>
              <button type="button" onClick={() => handlePrint({ ...formData, employee_name: employeesLookup[formData.employee_id] || `Empleado ${formData.employee_id}`, payment_amount: formData.amount })} className="pv-print"><Printer size={20} /></button>
              <button type="button" onClick={handleSaveModal} className="pv-save">{isEditing ? 'Actualizar' : 'Guardar'}</button>
            </div>
          </div>
        </div>
      )}

      {showImportModal && (
        <div className="pv-modal-backdrop">
          <div className="pv-vacation-modal" style={{ maxWidth: '400px', textAlign: 'center', padding: '2rem 1.5rem', background: '#fff', color: '#334155' }}>
            <button onClick={() => { setShowImportModal(false); setImportFile(null); }} className="pv-modal-close" style={{ position: 'absolute', top: '15px', right: '15px', color: '#94a3b8' }}>
              <X size={20} />
            </button>

            <div style={{ width: '48px', height: '48px', background: '#dcfce7', color: '#16a34a', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <FileUp size={24} />
            </div>

            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: '0 0 1.5rem', color: '#1e293b' }}>Importar Empleados</h2>

            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '0.5rem', padding: '1rem', textAlign: 'left', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <Info size={20} color="#1e40af" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ color: '#1e40af', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Formato CSV Requerido:</div>
                <div style={{ color: '#3b82f6', fontSize: '0.8rem' }}>Nombre, Apellido, RUT, Cargo, Fecha Ingreso.</div>
              </div>
            </div>

            <div 
              style={{ border: '2px dashed #cbd5e1', borderRadius: '0.75rem', padding: '2rem', marginBottom: '2rem', cursor: 'pointer', position: 'relative' }}
              onClick={() => document.getElementById('importFileInput').click()}
            >
              <UploadCloud size={32} color="#94a3b8" style={{ margin: '0 auto 0.5rem' }} />
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                {importFile ? importFile.name : 'Click para seleccionar archivo CSV'}
              </div>
              <input 
                id="importFileInput" 
                type="file" 
                accept=".csv, .xlsx" 
                style={{ display: 'none' }} 
                onChange={handleFileChange} 
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                onClick={() => { setShowImportModal(false); setImportFile(null); }} 
                style={{ flex: 1, padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 'bold', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button 
                onClick={handleImportSubmit} 
                disabled={isImporting || !importFile}
                style={{ flex: 1, padding: '0.75rem', borderRadius: '0.5rem', border: 'none', background: '#0f172a', color: '#fff', fontWeight: 'bold', cursor: (isImporting || !importFile) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: (isImporting || !importFile) ? 0.7 : 1 }}
              >
                {isImporting ? 'Importando...' : 'Importar →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPrintModal && printData && (
        <div className="pv-modal-backdrop print-modal-backdrop">
          <div className="pv-vacation-modal" style={{ maxWidth: '800px' }}>
            <div className="pv-modal-head no-print">
              <div>
                <h2>Imprimir Comprobante</h2>
                <p>Vista previa del comprobante interno</p>
              </div>
              <button type="button" onClick={() => setShowPrintModal(false)} className="pv-modal-close"><X size={24} /></button>
            </div>
            <div className="pv-modal-body" style={{ background: '#fff', color: '#000', padding: '2rem' }}>
              <div ref={printRef} className="print-container" style={{ border: '2px dashed #000', padding: '2rem', fontFamily: 'monospace', fontSize: '14px', width: '100%', maxWidth: '700px', margin: '0 auto', background: '#fff' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem', fontWeight: 'bold' }}>
                  <h2 style={{ margin: 0, fontSize: '18px' }}>COMPROBANTE INTERNO</h2>
                  <div style={{ border: '2px solid #000', display: 'inline-block', padding: '5px 15px', margin: '10px 0', fontSize: '16px' }}>
                    {VACATION_TYPE_LABELS[parseVacationDetails(printData.details).TIPO || printData.type] || 'VACACIONES TOMADAS'}
                  </div>
                  <div style={{ fontSize: '12px' }}>Gestión Vacaciones - Folio #--</div>
                </div>
                <div style={{ borderBottom: '2px dashed #000', margin: '1rem 0' }}></div>
                
                <table style={{ width: '100%', marginBottom: '1rem' }}>
                  <tbody>
                    <tr><td style={{ padding: '4px 0' }}>Trabajador:</td><td style={{ textAlign: 'right', fontWeight: 'bold' }}>{(printData.employee_name || employeeMetaLookup[printData.employee_id]?.name || `Empleado ${printData.employee_id || ''}`).toUpperCase()}</td></tr>
                    <tr><td style={{ padding: '4px 0' }}>RUT:</td><td style={{ textAlign: 'right', fontWeight: 'bold' }}>{printData.employee_rut || printData.rut || employeeMetaLookup[printData.employee_id]?.rut || '-'}</td></tr>
                    <tr><td style={{ padding: '4px 0' }}>Cargo:</td><td style={{ textAlign: 'right', fontWeight: 'bold' }}>{printData.employee_position || printData.position || employeeMetaLookup[printData.employee_id]?.position || '-'}</td></tr>
                  </tbody>
                </table>
                <div style={{ borderBottom: '1px dashed #ccc', margin: '1rem 0' }}></div>

                <table style={{ width: '100%', marginBottom: '1rem' }}>
                  <tbody>
                    <tr><td style={{ padding: '4px 0' }}>Año Vacaciones:</td><td style={{ textAlign: 'right', fontWeight: 'bold' }}>{printData.vacation_year}</td></tr>
                    <tr><td style={{ padding: '4px 0' }}>Días Registrados:</td><td style={{ textAlign: 'right', fontWeight: 'bold' }}>{printData.days_paid} días</td></tr>
                    <tr><td style={{ padding: '4px 0' }}>Fecha Registro:</td><td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatShortDate(printData.registration_date)}</td></tr>
                  </tbody>
                </table>
                <div style={{ borderBottom: '1px dashed #ccc', margin: '1rem 0' }}></div>

                <div style={{ textAlign: 'right', fontSize: '18px', fontWeight: 'bold', margin: '1.5rem 0' }}>
                  MONTO: $ {new Intl.NumberFormat('es-CL').format(printData.payment_amount || printData.amount || 0)}
                </div>
                <div style={{ borderBottom: '1px dashed #ccc', margin: '1rem 0' }}></div>

                <div style={{ minHeight: '60px' }}>
                  <span style={{ display: 'block', marginBottom: '8px' }}>Observaciones:</span>
                  {parseVacationDetails(printData.details).observacion || printData.observacion || formatDetails(printData.details)}
                </div>

                <div style={{ textAlign: 'center', marginTop: '3rem', fontSize: '11px' }}>
                  Este documento es un comprobante de uso interno.
                </div>
              </div>
            </div>
            <div className="pv-modal-actions print-actions no-print">
              <button type="button" onClick={() => setShowPrintModal(false)} className="pv-cancel">Cerrar</button>
              <button type="button" onClick={executePrint} className="pv-print">
                <Printer size={18} /> Imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-container, .print-container * { visibility: visible; }
          .print-container {
            position: absolute !important;
            left: 50% !important;
            top: 36px !important;
            transform: translateX(-50%) !important;
            width: 745px !important;
            min-height: 458px !important;
            margin: 0 !important;
            border: 2px dashed #000 !important;
            box-shadow: none !important;
          }
          .no-print { display: none !important; }
          .print-modal-backdrop { background: #fff !important; position: absolute; }
        }
        .print-modal-backdrop {
          align-items: flex-start;
          background: #ffffff !important;
          backdrop-filter: none;
          overflow: auto;
        }
        .print-modal-backdrop .pv-vacation-modal {
          width: min(900px, 100%);
          max-width: 900px !important;
          background: #ffffff;
          box-shadow: none;
          border-radius: 0;
        }
        .print-modal-backdrop .pv-modal-body {
          display: block !important;
          background: #ffffff !important;
          color: #000000 !important;
          padding: 28px 0 18px !important;
        }
        .print-container {
          width: 745px !important;
          max-width: 745px !important;
          min-height: 458px !important;
          margin: 0 auto !important;
          padding: 20px 20px 18px !important;
          border: 2px dashed #000000 !important;
          background: #ffffff !important;
          color: #000000 !important;
          font-family: "Courier New", Courier, monospace !important;
          font-size: 13px !important;
          line-height: 1.35 !important;
          box-sizing: border-box !important;
        }
        .print-container > div:first-child {
          margin: 0 0 14px !important;
          text-align: center !important;
          font-weight: 700 !important;
        }
        .print-container h2 {
          margin: 0 0 7px !important;
          font-family: "Courier New", Courier, monospace !important;
          font-size: 18px !important;
          font-weight: 800 !important;
          line-height: 1.1 !important;
        }
        .print-container h2 + div {
          display: inline-block !important;
          margin: 0 0 2px !important;
          padding: 4px 12px !important;
          border: 2px solid #000 !important;
          font-size: 15px !important;
          font-weight: 800 !important;
          line-height: 1.1 !important;
        }
        .print-container h2 + div + div {
          font-size: 12px !important;
          font-weight: 400 !important;
        }
        .print-container > div:nth-child(2) {
          margin: 14px 0 18px !important;
          border-bottom: 2px dashed #000 !important;
        }
        .print-container table {
          width: 100% !important;
          margin: 0 0 18px !important;
          border-collapse: collapse !important;
        }
        .print-container table td {
          padding: 2px 0 !important;
          border: 0 !important;
          color: #000 !important;
          font-family: "Courier New", Courier, monospace !important;
          font-size: 13px !important;
          font-weight: 700 !important;
          line-height: 1.35 !important;
        }
        .print-container table td:first-child {
          width: 210px !important;
          text-align: left !important;
        }
        .print-container table td:last-child {
          text-align: right !important;
          font-weight: 400 !important;
        }
        .print-container table + div {
          margin: 10px 0 14px !important;
          border-bottom: 1px dashed #b8b8b8 !important;
        }
        .print-container table + div + table {
          margin-top: 0 !important;
          margin-bottom: 12px !important;
        }
        .print-container table + div + table + div {
          margin: 10px 0 12px !important;
          border-bottom: 1px dashed #b8b8b8 !important;
        }
        .print-container table + div + table + div + div {
          margin: 13px 0 13px !important;
          text-align: right !important;
          font-size: 18px !important;
          font-weight: 800 !important;
          line-height: 1.1 !important;
        }
        .print-container table + div + table + div + div + div {
          margin: 0 0 13px !important;
          border-bottom: 1px dashed #b8b8b8 !important;
        }
        .print-container table + div + table + div + div + div + div {
          min-height: 38px !important;
          font-weight: 700 !important;
        }
        .print-container table + div + table + div + div + div + div span {
          display: block !important;
          margin: 0 0 8px !important;
          font-weight: 700 !important;
        }
        .print-container > div:last-child {
          margin-top: 26px !important;
          text-align: center !important;
          font-size: 11px !important;
          font-weight: 700 !important;
        }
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
          border: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#dfe7f1'};
          border-radius: 0.85rem;
          box-shadow: ${isDarkMode ? '0 14px 32px rgba(0,0,0,0.18)' : '0 12px 28px rgba(15, 23, 42, 0.04)'};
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
          padding: 1.25rem 1.45rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : '#e6edf5'};
          flex-wrap: wrap;
        }
        .pv-vacation-toolbar {
          background: ${isDarkMode ? 'transparent' : '#eef3f9'};
          border-bottom: 0;
          padding: 0 0 1.45rem;
        }
        .pv-vacation-heading {
          display: none;
        }
        .pv-vacation-toolbar .pv-sort {
          display: none;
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
          gap: 0.65rem;
          min-width: 280px;
          border: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : '#d7e1ec'};
          background: ${isDarkMode ? 'rgba(15, 23, 42, 0.5)' : '#ffffff'};
          color: var(--text-secondary);
          border-radius: 0.55rem;
          padding: 0.8rem 0.95rem;
          box-shadow: ${isDarkMode ? 'none' : '0 3px 8px rgba(15, 23, 42, 0.04)'};
        }
        .pv-vacation-toolbar .pv-search {
          width: min(384px, 100%);
          min-width: 0;
        }
        .pv-search input {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text-primary);
          font-size: 0.92rem;
          font-weight: 800;
        }
        .pv-search input::placeholder {
          color: #9aa7b8;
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
          border-radius: 0.85rem;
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
          padding: 1rem 1.55rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : '#e7edf5'};
          white-space: nowrap;
        }
        .pv-data-table td {
          color: var(--text-primary);
          font-size: 0.88rem;
          font-weight: 750;
          padding: 1.05rem 1.55rem;
          border-bottom: 1px solid ${isDarkMode ? 'rgba(255,255,255,0.06)' : '#eef3f8'};
          white-space: nowrap;
          vertical-align: middle;
        }
        .pv-data-table tbody tr {
          background: ${isDarkMode ? 'rgba(15, 23, 42, 0.22)' : '#ffffff'};
        }
        .pv-data-table tbody tr:hover {
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.42)' : '#f8fbff'};
        }
        .pv-employee-col {
          width: 40%;
        }
        .pv-center-col {
          text-align: center !important;
          width: 10%;
        }
        .pv-money-col {
          text-align: right !important;
          width: 16%;
          color: #1f2f46 !important;
          letter-spacing: 0.02em;
        }
        .pv-date-col {
          width: 14%;
          color: #64748b !important;
        }
        .pv-actions-col,
        .pv-actions-cell {
          width: 150px;
          text-align: right !important;
        }
        .pv-employee-cell {
          display: flex;
          align-items: center;
          gap: 0.85rem;
          white-space: normal !important;
        }
        .pv-employee-cell strong {
          display: block;
          color: #344258;
          font-size: 0.9rem;
          font-weight: 900;
          line-height: 1.15;
        }
        .pv-employee-cell small {
          display: block;
          margin-top: 0.18rem;
          color: #8aa0bb;
          font-size: 0.72rem;
          font-weight: 800;
        }
        .pv-avatar {
          width: 32px;
          height: 32px;
          flex: 0 0 32px;
          border-radius: 999px;
          background: #dbeafe;
          color: #27456f;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.72rem;
          font-weight: 900;
        }
        .pv-days-chip {
          min-width: 38px;
          min-height: 24px;
          padding: 0.25rem 0.65rem;
          border-radius: 999px;
          background: #dbeafe;
          border: 1px solid #bdd7ff;
          color: #23466f;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.78rem;
          font-weight: 900;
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
          background: transparent;
          color: var(--text-primary);
          border-radius: 0.75rem;
          font-weight: 800;
          padding: 0.65rem 0.85rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }
        .pv-register-button {
          min-height: 44px;
          border: 0;
          border-radius: 0.55rem;
          background: #17396f;
          color: #ffffff;
          padding: 0 1.35rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.55rem;
          font-size: 0.95rem;
          font-weight: 900;
          box-shadow: 0 8px 18px rgba(23, 57, 111, 0.22);
          transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
        }
        .pv-register-button:hover {
          background: #1d4f95;
          transform: translateY(-1px);
          box-shadow: 0 10px 22px rgba(23, 57, 111, 0.28);
        }
        .pv-row-actions {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
        }
        .pv-row-actions button {
          width: 38px;
          height: 38px;
          border: 0;
          border-radius: 0.55rem;
          padding: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #ffffff;
          box-shadow: 0 7px 14px rgba(15, 23, 42, 0.12);
          transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
        }
        .pv-row-actions button.print {
          background: #2563eb;
        }
        .pv-row-actions button.edit {
          background: #f59e0b;
        }
        .pv-row-actions button.danger {
          background: #dc2626;
        }
        .pv-row-actions button:hover {
          color: #ffffff;
          transform: translateY(-1px);
          filter: saturate(1.08);
          box-shadow: 0 10px 18px rgba(15, 23, 42, 0.18);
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
        .pv-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 80;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          background: rgba(15, 23, 42, 0.36);
          backdrop-filter: blur(6px);
        }
        .pv-vacation-modal {
          width: min(512px, 100%);
          max-height: calc(100vh - 2rem);
          overflow: auto;
          border-radius: 1rem;
          background: #ffffff;
          color: #0f1f37;
          box-shadow: 0 24px 70px rgba(15, 23, 42, 0.24);
        }
        .pv-modal-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 1rem;
          padding: 1.55rem 2rem;
          border-bottom: 1px solid #edf2f7;
        }
        .pv-modal-head h2 {
          margin: 0;
          color: #10223c;
          font-size: 1.35rem;
          font-weight: 900;
        }
        .pv-modal-head p {
          margin: 0.35rem 0 0;
          color: #94a3b8;
          font-weight: 750;
        }
        .pv-modal-close {
          width: 42px;
          height: 42px;
          border: 0;
          border-radius: 999px;
          background: #f5f8fc;
          color: #94a3b8;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .pv-modal-body {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.1rem 1.25rem;
          padding: 1.75rem 2rem 1.2rem;
        }
        .pv-field {
          display: flex;
          flex-direction: column;
          gap: 0.55rem;
        }
        .pv-field span {
          color: #64748b;
          font-size: 0.72rem;
          font-weight: 900;
          letter-spacing: 0.02em;
          text-transform: uppercase;
        }
        .pv-field input,
        .pv-field select,
        .pv-field textarea {
          width: 100%;
          border: 1px solid #dbe5f0;
          border-radius: 0.8rem;
          background: #f8fbff;
          color: #334155;
          font-size: 1rem;
          font-weight: 800;
          outline: 0;
          padding: 0.95rem 1rem;
        }
        .pv-field textarea {
          min-height: 98px;
          resize: vertical;
        }
        .pv-full {
          grid-column: 1 / -1;
        }
        .pv-type-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.75rem;
        }
        .pv-type-option {
          min-height: 58px;
          border: 1px solid #dbe5f0;
          border-radius: 0.8rem;
          background: #ffffff;
          color: #64748b;
          font-weight: 900;
          cursor: pointer;
        }
        .pv-type-option.active {
          border-color: #22c55e;
          background: #dcfce7;
          color: #16a34a;
        }
        .pv-modal-actions {
          display: grid;
          grid-template-columns: 1fr 68px 2fr;
          gap: 0.75rem;
          padding: 1.45rem 2rem 2rem;
        }
        .print-actions {
          display: flex !important;
          justify-content: center;
          align-items: center;
          gap: 0.85rem;
          padding: 1.35rem 0 2rem !important;
        }
        .print-actions .pv-cancel,
        .print-actions .pv-print {
          width: 180px;
          min-height: 48px;
          border-radius: 0.65rem;
        }
        .print-actions .pv-print {
          gap: 0.5rem;
          box-shadow: 0 8px 18px rgba(37, 99, 235, 0.22);
        }
        .pv-cancel,
        .pv-print,
        .pv-save {
          min-height: 58px;
          border-radius: 0.75rem;
          font-size: 1rem;
          font-weight: 900;
          cursor: pointer;
        }
        .pv-cancel {
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #475569;
        }
        .pv-print {
          border: 0;
          background: #2563eb;
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .pv-save {
          border: 0;
          background: #16366c;
          color: #ffffff;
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
