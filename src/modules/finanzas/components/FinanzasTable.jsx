import React, { useState, useEffect, useMemo } from 'react';
import { Edit2, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

const FinanzasTable = ({ data, columns, loading, onEdit, paginate = true, defaultPageSize = 15 }) => {
  const { isDarkMode } = useTheme();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sortConfig, setSortConfig] = useState({ key: 'fecha', direction: 'descending' });

  useEffect(() => {
    setCurrentPage(1);
  }, [data]);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(val);
  };

  const renderValue = (row, col) => {
    const val = row[col.key];
    if (col.type === 'currency') return formatCurrency(val);
    if (col.type === 'date') {
      if (!val) return '-';
      const cleanVal = String(val).split('T')[0].split(' ')[0];
      const parts = cleanVal.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      return val;
    }
    return val || '-';
  };

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = useMemo(() => {
    let sortableItems = [...data];
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        // Normalize nulls/undefined to sort consistently
        if (aValue === null || aValue === undefined) aValue = '';
        if (bValue === null || bValue === undefined) bValue = '';

        const col = columns.find(c => c.key === sortConfig.key);
        if (col) {
          if (col.type === 'currency') {
            aValue = parseFloat(aValue) || 0;
            bValue = parseFloat(bValue) || 0;
          } else if (col.type === 'date') {
            aValue = aValue ? new Date(aValue) : new Date(0);
            bValue = bValue ? new Date(bValue) : new Date(0);
          } else {
            aValue = String(aValue).toLowerCase();
            bValue = String(bValue).toLowerCase();
          }
        } else {
          aValue = String(aValue).toLowerCase();
          bValue = String(bValue).toLowerCase();
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [data, sortConfig, columns]);

  if (loading) {
    return (
      <div className="premium-card" style={{ padding: '2rem' }}>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} style={{ 
            height: 40, 
            width: '100%', 
            background: 'var(--border-color)', 
            borderRadius: 8, 
            marginBottom: '1rem', 
            animation: 'pulse-soft 2s infinite ease-in-out' 
          }} />
        ))}
      </div>
    );
  }

  const totalItems = sortedData.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const showPagination = paginate && totalItems > 10;

  const paginatedData = showPagination 
    ? sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize) 
    : sortedData;

  return (
    <div className="premium-card" style={{ padding: 0, overflow: 'hidden' }}>
      {showPagination && (
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '1.25rem 1.5rem', 
          borderBottom: '1px solid var(--border-color)',
          background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#fcfcfd',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Mostrar</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); }}
                style={{ 
                  background: isDarkMode ? 'rgba(15, 23, 42, 0.6)' : '#fff',
                  border: '1px solid var(--border-color)',
                  borderRadius: '0.5rem',
                  padding: '0.35rem 2rem 0.35rem 0.75rem',
                  color: 'var(--text-primary)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='${isDarkMode ? '%2394a3b8' : '%2364748b'}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.5rem center',
                  backgroundSize: '1em',
                }}
              >
                {[10, 15, 25, 50, 100].map(l => <option key={l} value={l} style={{ background: isDarkMode ? '#0f172a' : '#fff' }}>{l} filas</option>)}
              </select>
            </div>
            <div style={{ height: 18, width: 1, background: 'var(--border-color)' }}></div>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Total: <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{totalItems}</span> registros
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              style={{
                background: currentPage === 1 ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff'),
                border: '1px solid var(--border-color)',
                color: currentPage === 1 ? (isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1') : 'var(--text-primary)',
                width: 32, height: 32, borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                outline: 'none'
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
              <span style={{
                fontSize: '0.85rem',
                fontWeight: 800,
                background: '#3b82f6',
                color: 'white',
                width: 32, height: 32, borderRadius: '0.5rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(59, 130, 246, 0.2)'
              }}>{currentPage}</span>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', margin: '0 0.4rem' }}>de {totalPages || 1}</span>
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage >= totalPages}
              style={{
                background: currentPage >= totalPages ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff'),
                border: '1px solid var(--border-color)',
                color: currentPage >= totalPages ? (isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1') : 'var(--text-primary)',
                width: 32, height: 32, borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                outline: 'none'
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc' }}>
              {columns.map(col => {
                const isSorted = sortConfig.key === col.key;
                const isAsc = sortConfig.direction === 'ascending';
                return (
                  <th 
                    key={col.key} 
                    onClick={() => requestSort(col.key)}
                    style={{ 
                      padding: '1.25rem 1.5rem', 
                      textAlign: 'left', 
                      color: isSorted ? 'var(--text-primary)' : 'var(--text-secondary)', 
                      fontSize: '0.75rem', 
                      fontWeight: 800, 
                      textTransform: 'uppercase', 
                      letterSpacing: '0.05em',
                      borderBottom: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      userSelect: 'none',
                      transition: 'color 0.2s',
                    }}
                    className="hover:text-blue-500"
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span>{col.label}</span>
                      <span style={{ display: 'inline-flex', opacity: isSorted ? 1 : 0.35 }}>
                        {isSorted ? (
                          isAsc ? <ArrowUp size={12} style={{ color: '#3b82f6' }} /> : <ArrowDown size={12} style={{ color: '#3b82f6' }} />
                        ) : (
                          <ArrowUpDown size={12} />
                        )}
                      </span>
                    </div>
                  </th>
                );
              })}
              {onEdit && (
                <th style={{ 
                  padding: '1.25rem 1.5rem', 
                  textAlign: 'right', 
                  color: 'var(--text-secondary)', 
                  fontSize: '0.75rem', 
                  fontWeight: 800, 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.05em',
                  borderBottom: '1px solid var(--border-color)'
                }}>
                  Acciones
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length > 0 ? paginatedData.map((row, idx) => (
              <tr key={idx} style={{ 
                borderBottom: '1px solid var(--border-color)',
                transition: 'background 0.2s',
                cursor: 'default'
              }} className="table-row-hover">
                {columns.map(col => (
                  <td key={col.key} style={{ 
                    padding: '1.25rem 1.5rem', 
                    color: 'var(--text-primary)', 
                    fontSize: '0.85rem', 
                    fontWeight: 500 
                  }}>
                    {renderValue(row, col)}
                  </td>
                ))}
                {onEdit && (
                  <td style={{ padding: '1.25rem 1.5rem', textAlign: 'right' }}>
                    <button 
                      onClick={() => onEdit(row)}
                      style={{ 
                        background: 'none', 
                        border: 'none', 
                        color: '#3b82f6', 
                        cursor: 'pointer',
                        padding: '0.5rem',
                        borderRadius: '0.5rem',
                        transition: 'all 0.2s'
                      }}
                      className="hover:bg-blue-500/10"
                    >
                      <Edit2 size={16} />
                    </button>
                  </td>
                )}
              </tr>
            )) : (
              <tr>
                <td colSpan={onEdit ? columns.length + 1 : columns.length} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No se encontraron registros
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showPagination && (
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '1.25rem 1.5rem', 
          borderTop: '1px solid var(--border-color)',
          background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#fcfcfd',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600, margin: 0 }}>
            Mostrando <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{((currentPage - 1) * pageSize) + 1}</span> a <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{Math.min(currentPage * pageSize, totalItems)}</span> de <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{totalItems}</span> registros
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                background: currentPage === 1 ? 'transparent' : (isDarkMode ? 'rgba(255,255,255,0.05)' : '#f1f5f9'),
                color: currentPage === 1 ? (isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1') : 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                fontWeight: 700,
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                fontSize: '0.8rem',
                transition: 'all 0.2s',
                outline: 'none'
              }}
            >
              Anterior
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage >= totalPages}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                background: currentPage >= totalPages ? 'transparent' : '#3b82f6',
                color: currentPage >= totalPages ? (isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1') : 'white',
                border: 'none',
                fontWeight: 700,
                cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                fontSize: '0.8rem',
                boxShadow: currentPage >= totalPages ? 'none' : '0 4px 10px rgba(59, 130, 246, 0.2)',
                transition: 'all 0.2s',
                outline: 'none'
              }}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinanzasTable;
