import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, Loader2, RefreshCw, Upload, FileSpreadsheet, CheckCircle2, XCircle, Info, Wrench, GitCompare } from 'lucide-react'
import { getTallerDashboard, uploadTallerExcel, getTallerComparativaFlota } from '../services/tallerService'
import PageTitle from '../../../components/ui/PageTitle'

const MODERN_COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#6366f1', // Indigo
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#14b8a6', // Teal
  '#f43f5e', // Rose
]

const ROW_COLORS = {
  'Servicios': '#3b82f6',
  'Repuestos': '#8b5cf6',
  'Neumáticos': '#06b6d4',
  'Parabrisas Y Vidrios': '#6366f1',
  'Eléctrico': '#ec4899',
  'Lubricante': '#f59e0b',
  'Carrocería': '#14b8a6',
  'Insumos': '#10b981',
}

const fmtMoney = (value) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(Number(value || 0))

const fmtMoneyShort = (value) => {
  if (value >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`
  }
  if (value >= 1000) {
    return `$${(value / 1000).toFixed(0)}k`
  }
  return `$${value}`
}

const fmtCompact = (val) => {
  if (!val || val === 0) return '-'
  return fmtMoneyShort(val)
}

const truncateText = (text, length = 18) => {
  if (!text) return ''
  return text.length > length ? text.substring(0, length) + '...' : text
}

const truncateUpper = (text, length = 28) => {
  if (!text) return ''
  const value = String(text).toUpperCase()
  return value.length > length ? `${value.substring(0, length - 3)}...` : value
}

// Helper to sanitize database UTF-8 encoding corruption (e.g. CarrocerÃ­a -> Carrocería)
const cleanText = (str) => {
  if (!str) return ''
  let s = String(str)
  
  // Specific word replacements
  s = s.replace(/Carrocer[ÃA][\u00ad\xad]?a/gi, 'Carrocería')
  s = s.replace(/Neum[ÃA][\u00ad\xad]?ticos/gi, 'Neumáticos')
  s = s.replace(/El[ÃA][\u00ad\xad]?trico/gi, 'Eléctrico')
  s = s.replace(/Clasificaci[ÃA][\u00ad\xad]?n/gi, 'Clasificación')
  
  // Generic character replacements
  s = s.replace(/Ã\u00ad/g, 'í')
  s = s.replace(/Ã\xad/g, 'í')
  s = s.replace(/Ã­/g, 'í')
  s = s.replace(/Ã¡/g, 'á')
  s = s.replace(/Ã©/g, 'é')
  s = s.replace(/Ã³/g, 'ó')
  s = s.replace(/Ãº/g, 'ú')
  s = s.replace(/Ã\u20AC/g, 'À')
  s = s.replace(/Ã±/g, 'ñ')
  
  return s
}

// Clean keys and merge monthly category data
const mergeCleanedCategoryData = (obj) => {
  if (!obj) return {}
  const cleaned = {}
  Object.keys(obj).forEach((key) => {
    const cleanKey = cleanText(key)
    if (!cleaned[cleanKey]) {
      cleaned[cleanKey] = []
    }
    // Merge data arrays
    cleaned[cleanKey] = [...cleaned[cleanKey], ...(obj[key] || [])]
  })
  return cleaned
}

// Clean keys, item descriptions, and combine values for identical items in breakdown data
const mergeCleanedBreakdownData = (obj) => {
  if (!obj) return {}
  const cleaned = {}
  Object.keys(obj).forEach((key) => {
    const cleanKey = cleanText(key)
    if (!cleaned[cleanKey]) {
      cleaned[cleanKey] = []
    }
    const cleanItems = (obj[key] || []).map((item) => ({
      ...item,
      descripcion: cleanText(item.descripcion)
    }))
    cleaned[cleanKey] = [...cleaned[cleanKey], ...cleanItems]
  })
  
  // Deduplicate and aggregate identical descriptions
  Object.keys(cleaned).forEach((cat) => {
    const itemMap = {}
    cleaned[cat].forEach((item) => {
      const desc = item.descripcion
      const gasto = Number(item.gasto || 0)
      if (!itemMap[desc]) {
        itemMap[desc] = 0
      }
      itemMap[desc] += gasto
    })
    cleaned[cat] = Object.keys(itemMap).map((desc) => ({
      descripcion: desc,
      gasto: itemMap[desc]
    })).sort((a, b) => b.gasto - a.gasto)
  })
  return cleaned
}

const defaultRange = () => {
  return {
    inicio: '2025-01-01',
    fin: '2025-12-31',
  }
}

const SlicerBox = ({ title, value, onChange, options, type = 'select' }) => (
  <div
    style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: '0.625rem',
      padding: '0.5rem 0.75rem',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      minHeight: '62px',
    }}
  >
    <p
      style={{
        color: 'var(--text-secondary)',
        fontSize: '0.68rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        margin: 0,
        marginBottom: '0.25rem',
        lineHeight: 1,
      }}
    >
      {title}
    </p>
    {type === 'select' ? (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          background: 'var(--bg-primary)',
          border: '1px solid var(--border-color)',
          borderRadius: '0.375rem',
          color: 'var(--text-primary)',
          fontSize: '0.8rem',
          fontWeight: 600,
          outline: 'none',
          padding: '0.2rem 0.4rem',
          height: '28px',
          width: '100%',
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} style={{ background: 'var(--card-bg)', color: 'var(--text-primary)' }}>
            {opt.label}
          </option>
        ))}
      </select>
    ) : (
      <div className="flex gap-1 h-[28px]">
        {options.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              style={{
                flex: 1,
                borderRadius: '0.375rem',
                border: isSelected ? '1px solid var(--brand-secondary)' : '1px solid var(--border-color)',
                fontSize: '0.75rem',
                fontWeight: 700,
                background: isSelected ? 'var(--brand-secondary)' : 'var(--bg-primary)',
                color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                transition: 'all 0.2s',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    )}
  </div>
)

const Visual = ({ title, children, className = '' }) => (
  <section
    style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: '0.75rem',
      padding: '1.25rem',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.03), 0 2px 4px -1px rgba(0, 0, 0, 0.02)',
    }}
    className={className}
  >
    {title && (
      <h3
        style={{
          color: 'var(--text-primary)',
          fontSize: '0.85rem',
          fontWeight: 700,
          marginBottom: '0.75rem',
        }}
        className="shrink-0"
      >
        {title}
      </h3>
    )}
    <div className="flex-1 min-h-0 w-full relative">{children}</div>
  </section>
)

const Chart = ({ title, data, color = '#3b82f6', xKey = 'periodo', horizontal = false }) => {
  const isMulticolor = color === 'multicolor'

  return (
    <Visual title={title}>
      <div className="h-full px-1 pb-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 8, bottom: 0, left: horizontal ? 18 : -22 }}>
            <CartesianGrid stroke="var(--border-color)" strokeDasharray="3 3" vertical={!horizontal} horizontal={horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} tickFormatter={fmtMoneyShort} />
                <YAxis dataKey={xKey} type="category" width={92} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 8 }} tickFormatter={(val) => truncateText(val, 16)} />
              </>
            ) : (
              <>
                <XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} tickFormatter={fmtMoneyShort} />
              </>
            )}
            <Tooltip
              formatter={(value) => fmtMoney(value)}
              contentStyle={{
                background: 'var(--card-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '10px',
                color: 'var(--text-primary)',
                fontSize: '11px',
                boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
              }}
              itemStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
              labelStyle={{ color: 'var(--text-secondary)', fontWeight: 500 }}
            />
            <Bar dataKey="gasto" fill={isMulticolor ? MODERN_COLORS[0] : color} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}>
              {isMulticolor && Array.isArray(data) && data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={MODERN_COLORS[index % MODERN_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Visual>
  )
}

const CityChart = ({ data }) => (
  <Visual title="Ciudad">
    <div className="h-full px-1 pb-1">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
          <CartesianGrid stroke="var(--border-color)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="periodo" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} tickFormatter={fmtMoneyShort} />
          <Tooltip
            formatter={(value) => fmtMoney(value)}
            contentStyle={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              color: 'var(--text-primary)',
              fontSize: '11px',
              boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
            }}
            itemStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
            labelStyle={{ color: 'var(--text-secondary)', fontWeight: 500 }}
          />
          <Legend
            verticalAlign="top"
            height={16}
            iconSize={8}
            iconType="rect"
            wrapperStyle={{ fontSize: '10px', color: 'var(--text-primary)' }}
          />
          <Bar dataKey="SANTIAGO" fill="#3b82f6" name="Santiago" radius={[4, 4, 0, 0]} />
          <Bar dataKey="TEMUCO" fill="#f59e0b" name="Temuco" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </Visual>
)

const BreakdownTable = ({ data, color = '#3b82f6' }) => {
  const rows = (data || []).slice(0, 15)
  const maxValue = Math.max(...rows.map((item) => Number(item.gasto || 0)), 1)
  const totalGasto = rows.reduce((sum, item) => sum + Number(item.gasto || 0), 0)

  return (
    <Visual title="Mayor Gasto por Item">
      <div
        style={{
          height: '210px',
          overflowY: 'auto',
          border: '1px solid var(--border-color)',
          borderRadius: '0.5rem',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
          <thead>
            <tr style={{ background: 'var(--bg-secondary)' }}>
              <th
                style={{
                  padding: '0.5rem',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: 'var(--text-secondary)',
                  borderBottom: '1px solid var(--border-color)',
                  borderRight: '1px solid var(--border-color)',
                  textAlign: 'center',
                  width: '35px',
                  background: 'var(--bg-secondary)',
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                }}
              >
                #
              </th>
              <th
                style={{
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: 'var(--text-secondary)',
                  borderBottom: '1px solid var(--border-color)',
                  borderRight: '1px solid var(--border-color)',
                  textAlign: 'left',
                  background: 'var(--bg-secondary)',
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                }}
              >
                Descripción del Ítem
              </th>
              <th
                style={{
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: 'var(--text-secondary)',
                  borderBottom: '1px solid var(--border-color)',
                  borderRight: '1px solid var(--border-color)',
                  textAlign: 'right',
                  width: '105px',
                  background: 'var(--bg-secondary)',
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                }}
              >
                Gasto
              </th>
              <th
                style={{
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  color: 'var(--text-secondary)',
                  borderBottom: '1px solid var(--border-color)',
                  textAlign: 'left',
                  width: '120px',
                  background: 'var(--bg-secondary)',
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                }}
              >
                Participación
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                  Sin registros en este periodo
                </td>
              </tr>
            ) : (
              rows.map((item, index) => {
                const value = Number(item.gasto || 0)
                const percent = Math.max((value / maxValue) * 100, 0)
                const totalPercent = totalGasto > 0 ? ((value / totalGasto) * 100).toFixed(1) : '0'
                const isEven = index % 2 === 0

                return (
                  <tr
                    key={`${item.descripcion}-${index}`}
                    style={{
                      background: isEven ? 'var(--card-bg)' : 'var(--bg-primary)',
                      transition: 'background 0.2s',
                    }}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                  >
                    <td
                      style={{
                        padding: '0.45rem 0.5rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: 'var(--text-secondary)',
                        textAlign: 'center',
                        borderBottom: '1px solid var(--border-color)',
                        borderRight: '1px solid var(--border-color)',
                      }}
                    >
                      {index + 1}
                    </td>
                    <td
                      style={{
                        padding: '0.45rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        borderBottom: '1px solid var(--border-color)',
                        borderRight: '1px solid var(--border-color)',
                        textTransform: 'uppercase',
                      }}
                      className="truncate max-w-[220px]"
                      title={item.descripcion}
                    >
                      {item.descripcion}
                    </td>
                    <td
                      style={{
                        padding: '0.45rem 0.75rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        textAlign: 'right',
                        borderBottom: '1px solid var(--border-color)',
                        borderRight: '1px solid var(--border-color)',
                      }}
                    >
                      {fmtMoney(value)}
                    </td>
                    <td
                      style={{
                        padding: '0.45rem 0.75rem',
                        fontSize: '0.75rem',
                        borderBottom: '1px solid var(--border-color)',
                        verticalAlign: 'middle',
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div style={{ flex: 1, height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${percent}%`, height: '100%', background: color, borderRadius: '4px' }} />
                        </div>
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-secondary)', minWidth: '32px', textAlign: 'right' }}>
                          {totalPercent}%
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </Visual>
  )
}

const CategoryRow = ({ title, color, monthlyData, breakdownData }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-auto lg:h-[280px]">
    <Chart title={`${title} - Gasto Mensual`} data={monthlyData} color={color} />
    <BreakdownTable data={breakdownData} color={color} />
  </div>
)

function TallerDashboard({ activeTab: propActiveTab }) {
  const navigate = useNavigate()
  const initialRange = useMemo(() => defaultRange(), [])
  const [year, setYear] = useState('2025')
  const [fechaInicio, setFechaInicio] = useState(initialRange.inicio)
  const [fechaFin, setFechaFin] = useState(initialRange.fin)
  const [ciudad, setCiudad] = useState('')
  const [clasificacion, setClasificacion] = useState('')
  const [mantencionesFilter, setMantencionesFilter] = useState('todas') // 'todas' | 'sin'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [catalogs, setCatalogs] = useState({ clasificaciones: [], ciudades: [] })

  // Estados de importación de Excel
  const [activeTab, setActiveTab] = useState(propActiveTab || 'dashboard') // 'dashboard' | 'import'

  // Estados para la pestaña de Comparativa de Flota
  const [comparativaYear, setComparativaYear] = useState('2026')
  const [comparativaDia, setComparativaDia] = useState(null) // null significa "Todos"
  const [comparativaClasificacion, setComparativaClasificacion] = useState('')
  const [comparativaData, setComparativaData] = useState(null)
  const [comparativaLoading, setComparativaLoading] = useState(false)
  const [comparativaError, setComparativaError] = useState('')
  const [comparativaCatalogs, setComparativaCatalogs] = useState({ clasificaciones: [] })

  useEffect(() => {
    if (propActiveTab) {
      setActiveTab(propActiveTab)
    }
  }, [propActiveTab])
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [uploadError, setUploadError] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0])
      setUploadError('')
      setUploadResult(null)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0]
      const ext = file.name.split('.').pop().toLowerCase()
      if (ext === 'xlsx' || ext === 'xls') {
        setSelectedFile(file)
        setUploadError('')
        setUploadResult(null)
      } else {
        setUploadError('Por favor selecciona un archivo Excel (.xlsx o .xls)')
      }
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    setUploading(true)
    setUploadError('')
    setUploadResult(null)
    try {
      const result = await uploadTallerExcel(selectedFile)
      setUploadResult(result)
      // Recargar datos
      loadData()
    } catch (err) {
      console.error(err)
      const msg = err.response?.data?.detail || 'Ocurrió un error al subir el archivo Excel. Verifica que el formato sea correcto.'
      setUploadError(msg)
    } finally {
      setUploading(false)
    }
  }

  const handleClearFile = () => {
    setSelectedFile(null)
    setUploadResult(null)
    setUploadError('')
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await getTallerDashboard({
        fechaInicio,
        fechaFin,
        ciudad,
        clasificacion,
        sinMantencion: mantencionesFilter === 'sin',
        limit: 300,
      })

      // Clean response data from UTF-8 encoding corruption
      const rawRanking = response.ranking || []
      const cleanRankingMap = {}
      rawRanking.forEach((item) => {
        const cls = cleanText(item.clasificacion)
        const gasto = Number(item.gasto || 0)
        if (!cleanRankingMap[cls]) {
          cleanRankingMap[cls] = 0
        }
        cleanRankingMap[cls] += gasto
      })
      const cleanedRanking = Object.keys(cleanRankingMap).map((cls) => ({
        clasificacion: cls,
        gasto: cleanRankingMap[cls]
      })).sort((a, b) => b.gasto - a.gasto)

      const cleanedData = {
        ...response,
        by_month: response.by_month || [],
        by_month_city: response.by_month_city || [],
        ranking: cleanedRanking,
        category_monthly: mergeCleanedCategoryData(response.category_monthly),
        category_breakdown: mergeCleanedBreakdownData(response.category_breakdown),
      }

      setData(cleanedData)

      if (response.catalogs) {
        const cleanClasif = (response.catalogs.clasificaciones || []).map((c) => ({
          clasificacion: cleanText(c.clasificacion)
        }))
        // Deduplicate catalogs
        const seen = new Set()
        const dedupedClasif = []
        cleanClasif.forEach((c) => {
          if (!seen.has(c.clasificacion)) {
            seen.add(c.clasificacion)
            dedupedClasif.push(c)
          }
        })
        setCatalogs({
          ...response.catalogs,
          clasificaciones: dedupedClasif
        })
      }
    } catch (err) {
      console.error(err)
      setError('No se pudo cargar Taller. Revisa que el backend tenga /api/v1/taller/dashboard activo.')
    } finally {
      setLoading(false)
    }
  }, [fechaInicio, fechaFin, ciudad, clasificacion, mantencionesFilter])

  useEffect(() => {
    loadData()
  }, [loadData])

  const loadComparativaData = useCallback(async () => {
    setComparativaLoading(true)
    setComparativaError('')
    try {
      const response = await getTallerComparativaFlota({
        year: Number(comparativaYear),
        dia: comparativaDia ? Number(comparativaDia) : null,
        clasificacion: comparativaClasificacion || null,
      })

      // Clean classifications list from encoding issues
      const cleanClasificaciones = (response.catalogs?.clasificaciones || []).map(c => cleanText(c))
      // Deduplicate classifications
      const dedupedClasif = Array.from(new Set(cleanClasificaciones)).filter(Boolean)

      setComparativaData({
        months: response.months || [],
        classifications: response.classifications || {}
      })
      setComparativaCatalogs({
        clasificaciones: dedupedClasif
      })
    } catch (err) {
      console.error(err)
      setComparativaError('No se pudo cargar la comparativa de flota. Revisa que el backend tenga /api/v1/taller/comparativa-flota activo.')
    } finally {
      setComparativaLoading(false)
    }
  }, [comparativaYear, comparativaDia, comparativaClasificacion])

  useEffect(() => {
    if (activeTab === 'comparativa') {
      loadComparativaData()
    }
  }, [activeTab, loadComparativaData])

  const byMonth = useMemo(() => data?.by_month || [], [data])
  const byMonthCity = useMemo(() => data?.by_month_city || [], [data])
  const ranking = useMemo(() => data?.ranking || [], [data])
  const categoryMonthly = useMemo(() => data?.category_monthly || {}, [data])
  const categoryBreakdown = useMemo(() => data?.category_breakdown || {}, [data])

  const processedCityData = useMemo(() => {
    const map = {}
    byMonthCity.forEach((item) => {
      const p = item.periodo
      const cName = item.ciudad ? item.ciudad.toUpperCase() : 'SIN CIUDAD'
      if (!map[p]) {
        map[p] = { periodo: p }
      }
      map[p][cName] = item.gasto
    })
    return Object.values(map).sort((a, b) => a.periodo.localeCompare(b.periodo))
  }, [byMonthCity])

  const processedRanking = useMemo(() => ranking, [ranking])

  const handleYearChange = (selectedYear) => {
    setYear(selectedYear)
    setFechaInicio(`${selectedYear}-01-01`)
    setFechaFin(`${selectedYear}-12-31`)
  }

  const updatedAt = new Date().toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })

  return (
    <div
      style={{
        background: 'var(--bg-primary)',
        minHeight: '100%',
        padding: '2rem',
        fontFamily: "'Inter', sans-serif",
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative Blobs for elegance */}
      <div style={{ position: 'absolute', top: -100, right: -100, width: 400, height: 400, background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)', zIndex: 0 }}></div>
      <div style={{ position: 'absolute', bottom: -150, left: -50, width: 500, height: 500, background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)', zIndex: 0 }}></div>

      <div style={{ position: 'relative', zIndex: 1 }} className="flex flex-col gap-6">
        
        {/* ── HEADER ── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.25rem' }}>
          {activeTab === 'dashboard' ? (
            <PageTitle icon={Wrench} title="Dashboard de Taller" subtitle="Control de mantenimiento y gastos de taller" color="#3b82f6" />
          ) : activeTab === 'comparativa' ? (
            <PageTitle icon={GitCompare} title="Comparativa de Flota" subtitle="Comparativa mensual de gastos de taller por flota" color="#ec4899" />
          ) : (
            <PageTitle icon={FileSpreadsheet} title="Importar Datos de Taller" subtitle="Sincronizar repuestos y compras desde Excel" color="#10b981" />
          )}

          {(activeTab === 'dashboard' || activeTab === 'comparativa') && (
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {(activeTab === 'dashboard' ? loading : comparativaLoading) && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  <Loader2 size={14} className="animate-spin" />
                  Cargando...
                </span>
              )}
              {(activeTab === 'dashboard' ? error : comparativaError) && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 600, color: '#f43f5e' }}>
                  <AlertTriangle size={14} />
                  {activeTab === 'dashboard' ? error : comparativaError}
                </span>
              )}
              <button
                type="button"
                onClick={activeTab === 'dashboard' ? loadData : loadComparativaData}
                style={{
                  background: 'var(--brand-secondary)',
                  border: 'none',
                  color: '#fff',
                  padding: '0.55rem 1.25rem',
                  borderRadius: '0.625rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 10px rgba(59, 130, 246, 0.2)',
                }}
              >
                <RefreshCw size={14} className={(activeTab === 'dashboard' ? loading : comparativaLoading) ? 'animate-spin' : ''} />
                Actualizar Datos
              </button>
            </div>
          )}
        </div>

        {activeTab === 'dashboard' ? (
          <div className="flex flex-col gap-6 animate-in">
            {/* Slicers Row */}
            <div
              style={{
                background: 'var(--card-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '1rem',
                padding: '1.25rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.03), 0 2px 4px -1px rgba(0, 0, 0, 0.02)',
              }}
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 items-center"
            >
              <SlicerBox
                title="Año"
                value={year}
                onChange={handleYearChange}
                options={[
                  { value: '2026', label: '2026' },
                  { value: '2025', label: '2025' },
                  { value: '2024', label: '2024' },
                ]}
              />

              <SlicerBox
                title="Clasificación"
                value={clasificacion}
                onChange={setClasificacion}
                options={[
                  { value: '', label: 'Todas' },
                  ...(catalogs.clasificaciones?.map((c) => ({
                    value: c.clasificacion,
                    label: c.clasificacion,
                  })) || []),
                ]}
              />

              <SlicerBox
                title="Mantenciones"
                value={mantencionesFilter}
                onChange={setMantencionesFilter}
                type="buttons"
                options={[
                  { value: 'todas', label: 'Con Mant.' },
                  { value: 'sin', label: 'Sin Mant.' },
                ]}
              />

              <SlicerBox
                title="Ciudad"
                value={ciudad}
                onChange={setCiudad}
                type="buttons"
                options={[
                  { value: '', label: 'Todas' },
                  { value: 'SANTIAGO', label: 'Stgo' },
                  { value: 'TEMUCO', label: 'Temuco' },
                ]}
              />

              <div className="flex flex-col justify-center h-full px-2">
                <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.05em', lineHeight: 1 }}>Filtros Activos</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                  {ciudad || 'T. CIUDAD'} - {clasificacion || 'T. CLASIF'}
                </span>
              </div>

              <div className="flex flex-col justify-center h-full px-2 lg:text-right">
                <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.05em', lineHeight: 1 }}>Actualizado a</span>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {updatedAt}
                </span>
              </div>
            </div>

            {/* Row 1: Mantenimientos Propios & Ciudad */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-auto lg:h-[280px]">
              <Chart title="Mantenimientos Propios - Gasto General" data={byMonth} color="multicolor" />
              <CityChart data={processedCityData} />
            </div>

            {/* Row 2: Ranking */}
            <div className="h-[300px]">
              <Chart title="Gastos Totales por Categoría" data={processedRanking} xKey="clasificacion" color="#10b981" />
            </div>

            {/* Category Rows */}
            <div className="space-y-6">
              {Object.keys(ROW_COLORS).map((catName) => (
                <CategoryRow
                  key={catName}
                  title={catName}
                  color={ROW_COLORS[catName]}
                  monthlyData={categoryMonthly[catName] || []}
                  breakdownData={categoryBreakdown[catName] || []}
                />
              ))}
            </div>
          </div>
        ) : activeTab === 'comparativa' ? (
          <div className="flex flex-col gap-6 animate-in">
            {/* Filters Row */}
            <div
              style={{
                background: 'var(--card-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '1rem',
                padding: '1.25rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.03), 0 2px 4px -1px rgba(0, 0, 0, 0.02)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                {/* Year Selectors */}
                <div className="flex flex-col gap-2">
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)' }}>Año</span>
                  <div className="flex items-center gap-2">
                    {['2024', '2025', '2026'].map((y) => (
                      <button
                        key={y}
                        onClick={() => setComparativaYear(y)}
                        style={{
                          padding: '0.4rem 1rem',
                          borderRadius: '0.5rem',
                          border: '1px solid var(--border-color)',
                          background: comparativaYear === y ? 'var(--brand-secondary)' : 'var(--bg-secondary)',
                          color: comparativaYear === y ? '#fff' : 'var(--text-primary)',
                          fontWeight: 800,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Info Text */}
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.05em', display: 'block' }}>
                    Filtros de Comparativa Activos
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem', display: 'block' }}>
                    Año {comparativaYear} {comparativaDia ? `- Día ${comparativaDia}` : ''} {comparativaClasificacion ? `- ${comparativaClasificacion}` : ''}
                  </span>
                </div>
              </div>

              {/* Day selection slider */}
              <div className="flex flex-col gap-2 border-t border-dashed var(--border-color) pt-3">
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)' }}>Filtrar por Día del Mes</span>
                <div 
                  style={{ 
                    display: 'flex', 
                    gap: '0.35rem', 
                    overflowX: 'auto', 
                    paddingBottom: '0.5rem',
                  }}
                  className="scrollbar-thin"
                >
                  <button
                    onClick={() => setComparativaDia(null)}
                    style={{
                      padding: '0.35rem 0.85rem',
                      borderRadius: '20px',
                      border: '1px solid var(--border-color)',
                      background: comparativaDia === null ? 'var(--brand-secondary)' : 'var(--bg-secondary)',
                      color: comparativaDia === null ? '#fff' : 'var(--text-primary)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s',
                    }}
                  >
                    Todos
                  </button>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <button
                      key={d}
                      onClick={() => setComparativaDia(d)}
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        border: '1px solid var(--border-color)',
                        background: comparativaDia === d ? 'var(--brand-secondary)' : 'var(--bg-secondary)',
                        color: comparativaDia === d ? '#fff' : 'var(--text-primary)',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        transition: 'all 0.2s',
                      }}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Main Content Grid */}
            {comparativaLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '1rem', background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '1rem' }}>
                <Loader2 size={36} className="animate-spin text-blue-500" />
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Obteniendo datos de comparativa de flota...</span>
              </div>
            ) : !comparativaData ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '1rem', border: '2px dashed var(--border-color)', borderRadius: '1rem', padding: '2rem', background: 'var(--card-bg)' }}>
                <AlertTriangle size={36} style={{ color: 'var(--text-secondary)' }} />
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>No se encontraron datos comparativos para el año {comparativaYear}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {[
                  {
                    key: 'SANTIAGO',
                    title: 'Santiago',
                    color: '#3b82f6',
                  },
                  {
                    key: 'RURAL',
                    title: 'Rural',
                    color: '#10b981',
                  },
                  {
                    key: 'INTERNACIONAL',
                    title: 'Internacional',
                    color: '#f59e0b',
                  }
                ].map((col) => {
                  const colData = comparativaData.classifications?.[col.key] || { chart_data: [], groups: [] }
                  return (
                    <div 
                      key={col.key}
                      style={{
                        background: 'var(--card-bg)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '1.25rem',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.02), 0 2px 4px -1px rgba(0, 0, 0, 0.01)',
                      }}
                    >
                      {/* Banner Cabecera */}
                      <div 
                        style={{
                          background: 'var(--bg-secondary)',
                          borderLeft: `4px solid ${col.color}`,
                          borderRadius: '0.5rem',
                          padding: '0.75rem 1rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {col.title}
                        </span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: col.color, background: `${col.color}15`, padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                          Flota
                        </span>
                      </div>

                      {/* Gráfico Mensual */}
                      <div style={{ background: 'var(--bg-primary)', padding: '0.5rem', borderRadius: '0.75rem', border: '1px solid var(--border-color)' }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', paddingLeft: '0.5rem', marginBottom: '0.25rem' }}>
                          GASTO MENSUAL ({comparativaYear})
                        </div>
                        {colData.chart_data?.length > 0 ? (
                          <div style={{ height: '120px', width: '100%' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={colData.chart_data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                                <XAxis 
                                  dataKey="periodo" 
                                  tickFormatter={(val) => val.substring(0, 3).toUpperCase()} 
                                  tick={{ fill: 'var(--text-secondary)', fontSize: 9, fontWeight: 700 }}
                                  axisLine={false}
                                  tickLine={false}
                                />
                                <Tooltip
                                  formatter={(value) => [fmtMoney(value), 'Gasto']}
                                  contentStyle={{
                                    background: 'var(--card-bg)',
                                    borderColor: 'var(--border-color)',
                                    borderRadius: '0.5rem',
                                    fontSize: '11px',
                                    color: 'var(--text-primary)',
                                  }}
                                />
                                <Bar dataKey="gasto" fill={col.color} radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        ) : (
                          <div style={{ height: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            Sin datos de gastos
                          </div>
                        )}
                      </div>

                      {/* Lista de Grupos */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', maxHeight: '650px', paddingRight: '0.25rem' }} className="scrollbar-thin">
                        {colData.groups?.length > 0 ? (
                          colData.groups.map((group) => (
                            <div 
                              key={group.name}
                              style={{
                                border: '1px solid var(--border-color)',
                                borderRadius: '0.75rem',
                                background: 'var(--bg-primary)',
                                overflow: 'hidden',
                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.01)',
                                flexShrink: 0,
                              }}
                            >
                              {/* Cabecera del Grupo (SCANIA 2025, etc.) */}
                              <div 
                                style={{
                                  background: 'var(--bg-secondary)',
                                  padding: '0.5rem 0.75rem',
                                  borderBottom: '1px solid var(--border-color)',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                }}
                              >
                                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                  {group.name}
                                </span>
                                <span style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                  {group.buses?.length} {group.buses?.length === 1 ? 'bus' : 'buses'}
                                </span>
                              </div>

                              {/* Tabla del Grupo */}
                              <div style={{ padding: '0.5rem', overflowX: 'auto' }}>
                                <table className="comparativa-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.7rem' }}>
                                  <thead>
                                    <tr style={{ background: 'var(--bg-secondary)' }}>
                                      <th style={{ border: '1px solid var(--border-color)', padding: '4px 6px', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 800 }}>U.</th>
                                      {comparativaData.months?.map((m) => (
                                        <th key={m} style={{ border: '1px solid var(--border-color)', padding: '4px 6px', textAlign: 'right', color: 'var(--text-secondary)', fontWeight: 800 }}>
                                          {m.substring(0, 3).toUpperCase()}
                                        </th>
                                      ))}
                                      <th style={{ border: '1px solid var(--border-color)', padding: '4px 6px', textAlign: 'right', color: 'var(--text-secondary)', fontWeight: 800 }}>TOTAL</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {group.buses?.map((bus) => (
                                      <tr key={bus.n_bus} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ border: '1px solid var(--border-color)', padding: '4px 6px', fontWeight: 800, color: 'var(--text-primary)' }}>
                                          {bus.n_bus}
                                        </td>
                                        {comparativaData.months?.map((m) => (
                                          <td key={m} style={{ border: '1px solid var(--border-color)', padding: '4px 6px', textAlign: 'right', color: 'var(--text-primary)' }}>
                                            {fmtCompact(bus.monthly[m])}
                                          </td>
                                        ))}
                                        <td style={{ border: '1px solid var(--border-color)', padding: '4px 6px', textAlign: 'right', fontWeight: 800, color: col.color }}>
                                          {fmtCompact(bus.total)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div style={{ padding: '2rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: '0.75rem' }}>
                            No hay buses asignados a esta flota
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Dropdown flotante en la esquina inferior derecha para clasificacion1 (Compras) */}
            <div 
              style={{
                position: 'fixed',
                bottom: '2rem',
                right: '2rem',
                background: 'var(--card-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '0.6rem 1rem',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.15)',
                zIndex: 100,
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)' }}>Filtrar Compras:</span>
              <select
                value={comparativaClasificacion}
                onChange={(e) => setComparativaClasificacion(e.target.value)}
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '0.5rem',
                  color: 'var(--text-primary)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  padding: '0.35rem 1.5rem 0.35rem 0.75rem',
                  cursor: 'pointer',
                }}
              >
                <option value="">Todas</option>
                {comparativaCatalogs.clasificaciones?.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '1.25rem',
              padding: '2.25rem',
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)',
              maxWidth: '800px',
              width: '100%',
              margin: '0 auto',
            }}
            className="animate-slide-up"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ width: 38, height: 38, borderRadius: '0.625rem', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileSpreadsheet className="text-[#10b981]" size={20} />
              </div>
              <div>
                <h3 style={{ color: 'var(--text-primary)', fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Sincronizar Datos de Taller</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', margin: '0.15rem 0 0' }}>
                  Sube tu archivo de Excel de taller para sincronizar y actualizar las tablas de <strong>Objetos</strong> y <strong>Compras (Consumos)</strong>.
                </p>
              </div>
            </div>

            {!uploadResult && !uploading && (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{
                  border: '2px dashed var(--border-color)',
                  borderRadius: '1rem',
                  padding: '3rem 2rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: isDragOver ? 'rgba(59, 130, 246, 0.04)' : 'var(--bg-primary)',
                  borderColor: isDragOver ? 'var(--brand-secondary)' : 'var(--border-color)',
                  transition: 'all 0.2s ease',
                }}
                onClick={() => document.getElementById('excel-file-input').click()}
              >
                <input
                  id="excel-file-input"
                  type="file"
                  accept=".xlsx, .xls"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(59, 130, 246, 0.08)', color: 'var(--brand-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                  <Upload size={22} />
                </div>
                <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  {selectedFile ? selectedFile.name : 'Arrastra tu archivo de Excel aquí o haz clic para buscar'}
                </p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.4rem', marginBottom: 0 }}>
                  Soporta archivos .xlsx y .xls (Debe contener las hojas 'Objetos' y 'Compras')
                </p>
                {selectedFile && (
                  <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--brand-secondary)', marginTop: '0.5rem', marginBottom: 0 }}>
                    Tamaño: {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                )}
              </div>
            )}

            {uploading && (
              <div
                style={{
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                  borderRadius: '1rem',
                  background: 'rgba(59, 130, 246, 0.03)',
                  padding: '3rem 2rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                }}
              >
                <Loader2 size={36} className="animate-spin text-blue-500 mb-4" />
                <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Sincronizando información...</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem', maxWidth: '400px', margin: '0.5rem auto 0' }}>
                  Procesando registros de Objetos y Compras. Esto puede tardar unos segundos dependiendo del tamaño de las hojas.
                </p>
              </div>
            )}

            {uploadResult && (
              <div className="space-y-4 animate-in">
                <div style={{ border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '0.75rem', background: 'rgba(16, 185, 129, 0.03)', padding: '1rem' }}>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="text-green-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>¡Sincronización Completada!</h3>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.2rem', margin: 0 }}>
                        El archivo se procesó correctamente y los cambios han sido guardados en la base de datos.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Estadísticas de Importación */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Objeto Stats */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: '0.75rem', padding: '1rem', background: 'var(--bg-primary)' }}>
                    <h4 style={{ fontSize: '0.75rem', fontWeight: 850, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Hoja: Objetos
                    </h4>
                    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1px solid var(--border-color)', borderRadius: '0.375rem', overflow: 'hidden' }}>
                      <tbody>
                        <tr style={{ background: 'var(--card-bg)' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', borderRight: '1px solid var(--border-color)' }}>
                            Filas procesadas:
                          </td>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', textAlign: 'right', width: '80px' }}>
                            {uploadResult.objetos?.processed}
                          </td>
                        </tr>
                        <tr style={{ background: 'var(--bg-secondary)' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', borderRight: '1px solid var(--border-color)' }}>
                            Nuevos creados:
                          </td>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: '#10b981', borderBottom: '1px solid var(--border-color)', textAlign: 'right' }}>
                            +{uploadResult.objetos?.created}
                          </td>
                        </tr>
                        <tr style={{ background: 'var(--card-bg)' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', borderRight: '1px solid var(--border-color)' }}>
                            Actualizados:
                          </td>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--brand-secondary)', textAlign: 'right' }}>
                            {uploadResult.objetos?.updated}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Compras Stats */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: '0.75rem', padding: '1rem', background: 'var(--bg-primary)' }}>
                    <h4 style={{ fontSize: '0.75rem', fontWeight: 850, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Hoja: Compras
                    </h4>
                    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1px solid var(--border-color)', borderRadius: '0.375rem', overflow: 'hidden' }}>
                      <tbody>
                        <tr style={{ background: 'var(--card-bg)' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', borderRight: '1px solid var(--border-color)' }}>
                            Filas procesadas:
                          </td>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', textAlign: 'right', width: '80px' }}>
                            {uploadResult.compras?.processed}
                          </td>
                        </tr>
                        <tr style={{ background: 'var(--bg-secondary)' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', borderRight: '1px solid var(--border-color)' }}>
                            Nuevos creados:
                          </td>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: '#10b981', borderBottom: '1px solid var(--border-color)', textAlign: 'right' }}>
                            +{uploadResult.compras?.created}
                          </td>
                        </tr>
                        <tr style={{ background: 'var(--card-bg)' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: uploadResult.compras?.skipped > 0 ? '1px solid var(--border-color)' : 'none', borderRight: '1px solid var(--border-color)' }}>
                            Actualizados:
                          </td>
                          <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--brand-secondary)', borderBottom: uploadResult.compras?.skipped > 0 ? '1px solid var(--border-color)' : 'none', textAlign: 'right' }}>
                            {uploadResult.compras?.updated}
                          </td>
                        </tr>
                        {uploadResult.compras?.skipped > 0 && (
                          <tr style={{ background: 'var(--bg-secondary)' }}>
                            <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', borderRight: '1px solid var(--border-color)' }}>
                              Omitidos (Error id_objeto):
                            </td>
                            <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', fontWeight: 700, color: '#f43f5e', textAlign: 'right' }}>
                              {uploadResult.compras?.skipped}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Errores/Advertencias */}
                {uploadResult.errors && uploadResult.errors.length > 0 && (
                  <div style={{ border: '1px solid rgba(245, 158, 11, 0.2)', borderRadius: '0.75rem', background: 'rgba(245, 158, 11, 0.02)', padding: '1rem' }}>
                    <h4 style={{ fontSize: '0.75rem', fontWeight: 800, color: '#d97706', display: 'flex', alignItems: 'center', gap: '0.35rem', margin: '0 0 0.5rem' }}>
                      <Info size={14} />
                      Advertencias de filas omitidas ({uploadResult.errors.length})
                    </h4>
                    <div
                      style={{
                        maxHeight: '160px',
                        overflowY: 'auto',
                        border: '1px solid var(--border-color)',
                        borderRadius: '0.5rem',
                        padding: '0.5rem',
                        background: 'var(--bg-primary)',
                        fontSize: '11px',
                        fontFamily: 'monospace',
                        color: '#d97706',
                      }}
                      className="space-y-1"
                    >
                      {uploadResult.errors.map((err, idx) => (
                        <div key={idx}>{err}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {uploadError && (
              <div style={{ marginTop: '1rem', border: '1px solid rgba(244, 63, 94, 0.2)', borderRadius: '0.75rem', background: 'rgba(244, 63, 94, 0.03)', padding: '1rem', display: 'flex', gap: '0.75rem' }}>
                <XCircle className="text-red-500 shrink-0 mt-0.5" size={18} />
                <div>
                  <h3 style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Error en la importación</h3>
                  <p style={{ fontSize: '0.72rem', color: '#f43f5e', marginTop: '0.2rem', margin: 0 }}>{uploadError}</p>
                </div>
              </div>
            )}

            {/* Acciones */}
            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              {selectedFile && !uploading && (
                <button
                  type="button"
                  onClick={handleClearFile}
                  style={{
                    height: '36px',
                    padding: '0 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {uploadResult ? 'Cargar otro archivo' : 'Cancelar'}
                </button>
              )}

              {selectedFile && !uploading && !uploadResult && (
                <button
                  type="button"
                  onClick={handleUpload}
                  style={{
                    height: '36px',
                    padding: '0 1rem',
                    borderRadius: '0.5rem',
                    border: 'none',
                    background: 'var(--brand-secondary)',
                    color: '#fff',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 10px rgba(59, 130, 246, 0.2)',
                  }}
                >
                  <Upload size={14} />
                  Iniciar Importación
                </button>
              )}

              {uploadResult && (
                <button
                  type="button"
                  onClick={() => {
                    handleClearFile()
                    navigate('/taller')
                  }}
                  style={{
                    height: '36px',
                    padding: '0 1rem',
                    borderRadius: '0.5rem',
                    border: 'none',
                    background: 'var(--brand-secondary)',
                    color: '#fff',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 10px rgba(59, 130, 246, 0.2)',
                  }}
                >
                  Volver al Dashboard
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default TallerDashboard
