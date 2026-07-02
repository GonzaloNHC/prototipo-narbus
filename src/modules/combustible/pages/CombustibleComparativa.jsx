import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area, ReferenceLine,
  ScatterChart, Scatter, ZAxis, Cell, Brush
} from 'recharts';
import { Search, Fuel, Route, Loader2, RefreshCcw, ZoomIn, ZoomOut, Maximize2, Activity } from 'lucide-react';
import { getBusReport, getGeneralReport } from '../services/combustibleService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';
import PageTitle from '../../../components/ui/PageTitle';
// Component for Comparative Fuel Analysis



const UnitComparisonColumn = ({ unitId, stats, logs, color }) => {
  return (
    <div className="flex flex-col">
      <div className="unit-section-header mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black shadow-lg" style={{ backgroundColor: color }}>
            {unitId.slice(-3)}
          </div>
          <div>
            <h3 className="font-extrabold text-[var(--text-primary)] text-xl leading-tight uppercase tracking-tight">Unidad {unitId}</h3>
            <p className="text-[10px] text-[var(--text-secondary)] uppercase font-bold tracking-widest opacity-60">Rendimiento por Ruta</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-[var(--card-bg)] p-2.5 rounded-2xl border border-[var(--border-color)] shadow-sm flex flex-col">
          <span className="text-[8px] font-black text-[var(--text-secondary)] uppercase tracking-wider mb-1">Global K/L</span>
          <span className="text-sm font-black text-blue-500 leading-none">{stats.rend}</span>
        </div>
        <div className="bg-[var(--card-bg)] p-2.5 rounded-2xl border border-[var(--border-color)] shadow-sm flex flex-col">
          <span className="text-[8px] font-black text-[var(--text-secondary)] uppercase tracking-wider mb-1">Lts Totales</span>
          <span className="text-sm font-black text-[var(--text-primary)] leading-none">{stats.lts}</span>
        </div>
        <div className="bg-[var(--card-bg)] p-2.5 rounded-2xl border border-[var(--border-color)] shadow-sm flex flex-col">
          <span className="text-[8px] font-black text-[var(--text-secondary)] uppercase tracking-wider mb-1">Km Totales</span>
          <span className="text-sm font-black text-[var(--text-primary)] leading-none">{stats.km}</span>
        </div>
      </div>

      <div className="bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[800px] p-2">


        {/* Historial Detallado de Cargas (Bitácora) */}
        {logs && logs.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-4 px-2">
              <Fuel className="w-4 h-4 text-blue-400" />
              <h4 className="text-[10px] font-black uppercase tracking-widest text-[var(--text-secondary)]">
                Bitácora de Cargas (Auditada)
              </h4>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--card-bg)] border-b border-[var(--border-color)]">
                    <th className="p-3 text-[9px] font-black uppercase text-[var(--text-secondary)]">Fecha / Evento</th>
                    <th className="p-3 text-[9px] font-black uppercase text-[var(--text-secondary)]">Origen - Destino / Responsable</th>
                    <th className="p-3 text-[9px] font-black uppercase text-right text-[var(--text-secondary)]">Litros</th>
                    <th className="p-3 text-[9px] font-black uppercase text-right text-[var(--text-secondary)]">Km Recorridos</th>
                    <th className="p-3 text-[9px] font-black uppercase text-right text-[var(--text-secondary)]">Odómetro</th>
                    <th className="p-3 text-[9px] font-black uppercase text-right text-[var(--text-secondary)]">Rend.</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, lIdx) => (
                    <React.Fragment key={lIdx}>
                      {/* FILA DE CARGA (TRANSACCIÓN) */}
                      <tr className="hover-row bg-blue-500/[0.03] border-b border-blue-500/10 transition-colors">
                        <td className="p-3">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black text-blue-400">{log.fecha}</span>
                            <span className="text-[7px] font-bold text-blue-500/50 uppercase tracking-tighter">Carga Auditada</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <Fuel size={10} className="text-blue-500/50" />
                            <span className="text-[9px] font-black text-[var(--text-primary)] uppercase">
                              ID CARGA: {log.id_carga || 'S/N'}
                            </span>
                          </div>
                          <div className="text-[7px] text-[var(--text-secondary)] font-bold uppercase ml-4 truncate opacity-40">
                            {log.rutas_realizadas}
                          </div>
                        </td>
                        <td className="p-3 text-[10px] font-black text-right text-blue-500">
                          {log.litros.toLocaleString('es-CL')} L
                        </td>
                        <td className="p-3 text-[10px] font-bold text-right text-[var(--text-secondary)]">
                          {log.km.toLocaleString('es-CL')} Km
                        </td>
                        <td className="p-3 text-[10px] font-medium text-right text-gray-500">
                          {log.odometro ? log.odometro.toLocaleString('es-CL') : '—'} Km
                        </td>
                        <td className={`p-3 text-[10px] font-black text-right ${log.rendimiento && log.rendimiento >= (log.ideal || 3.0) ? 'text-emerald-500' : 'text-red-400'}`}>
                          <div className="flex flex-col items-end">
                            <span>{log.rendimiento ? log.rendimiento.toFixed(2) : '---'}</span>
                            <span className="text-[7px] opacity-40">K/L</span>
                          </div>
                        </td>
                      </tr>

                      {/* FILAS DE VIAJES (OPERACIÓN) */}
                      {(log.viajes || []).map((viaje, vIdx) => (
                        <tr key={`${lIdx}-${vIdx}`} className="hover-row border-b border-white/[0.02] transition-colors">
                          <td className="py-2 px-3 pl-8">
                            <span className="text-[8px] font-medium text-[var(--text-secondary)]">
                              {viaje.fecha_hora_salida ? new Date(viaje.fecha_hora_salida).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' }) : '--/--'}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              <span className="text-blue-500/30 font-black text-[8px]">↳</span>
                              <div className="flex flex-col">
                                <span className="text-[9px] font-bold text-[var(--text-secondary)] uppercase">{viaje.ruta}</span>
                                <span className="text-[7px] font-medium text-[var(--text-secondary)] opacity-50 uppercase truncate max-w-[150px]">
                                  {viaje.conductor1 || '---'}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-2 px-3 text-right">
                            <span className="text-[8px] text-[var(--text-secondary)] opacity-30 italic">Prorrateo...</span>
                          </td>
                          <td className="py-2 px-3 text-[9px] font-medium text-right text-[var(--text-secondary)]">
                            {viaje.distancia_ruta?.toLocaleString('es-CL')} Km
                          </td>
                          <td className="py-2 px-3"></td>
                          <td className="py-2 px-3"></td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const CombustibleComparativa = () => {
  const [unitA, setUnitA] = useState('');
  const [unitB, setUnitB] = useState('');
  const [busList, setBusList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dataA, setDataA] = useState(null);
  const [dataB, setDataB] = useState(null);
  const [availableClasificaciones, setAvailableClasificaciones] = useState([]);
  const [selectedClasificacion, setSelectedClasificacion] = useState('');
  const [availableRoutes, setAvailableRoutes] = useState([]);
  const [selectedRuta, setSelectedRuta] = useState('');
  const [rawGeneral, setRawGeneral] = useState([]);



  const { start, end } = getLastWeekDateRange();
  const [startDate, setStartDate] = useState(start);
  const [endDate, setEndDate] = useState(end);

  useEffect(() => {
    const loadInitialData = async () => {
      if (!startDate || !endDate) return;

      try {
        setLoading(true);
        const response = await getGeneralReport(startDate, endDate);
        const raw = Array.isArray(response) ? response : [];
        setRawGeneral(raw);

        // Extraer clasificaciones únicas del reporte general (mirando dentro de viajes si es necesario)
        const clases = [...new Set(raw.map(d => {
          const mainCls = d.clasificacion_ruta || d.clasificacion || '';
          if (mainCls) return mainCls.trim().toUpperCase();
          
          // Si es null, buscar en el primer viaje
          const firstTripCls = d.viajes && d.viajes.length > 0 ? d.viajes[0].clasificacion : '';
          return (firstTripCls || '').trim().toUpperCase();
        }))]
          .filter(Boolean)
          .map(c => c.charAt(0).toUpperCase() + c.slice(1).toLowerCase())
          .sort();

        setAvailableClasificaciones(clases);
      } catch (err) {
        console.error("Error cargando filtros:", err);
      } finally {
        setLoading(false);
      }
    };
    loadInitialData();
  }, [startDate, endDate]);

  useEffect(() => {
    if (startDate && endDate) {
      try {
        localStorage.setItem('global_fecha_inicio', startDate);
        localStorage.setItem('global_fecha_fin', endDate);
      } catch (e) {
        console.error('Error saving dates to localStorage', e);
      }
    }
  }, [startDate, endDate]);

  // Actualizar rutas cuando cambia la clasificación usando datos generales (con búsqueda profunda)
  useEffect(() => {
    if (selectedClasificacion) {
      const routesSet = new Set();
      
      rawGeneral.forEach(d => {
        // Primero verificamos si este registro pertenece a la clasificación seleccionada
        let currentCls = d.clasificacion_ruta || d.clasificacion || '';
        if (!currentCls && d.viajes && d.viajes.length > 0) {
          currentCls = d.viajes[0].clasificacion || '';
        }
        
        const normCls = currentCls.trim() ? (currentCls.trim().charAt(0).toUpperCase() + currentCls.trim().slice(1).toLowerCase()) : '';
        
        if (normCls === selectedClasificacion) {
          // 1. Extraer de la lista de viajes (más preciso)
          if (d.viajes && d.viajes.length > 0) {
            d.viajes.forEach(v => {
              if (v.ruta) routesSet.add(v.ruta.trim().toUpperCase());
            });
          }
          
          // 2. Extraer de rutas_realizadas (como respaldo)
          if (d.rutas_realizadas) {
            d.rutas_realizadas.split(',').forEach(r => {
              if (r.trim()) routesSet.add(r.trim().toUpperCase());
            });
          }
        }
      });

      const sortedRoutes = Array.from(routesSet)
        .filter(Boolean)
        .map(r => r.charAt(0).toUpperCase() + r.slice(1).toLowerCase())
        .sort();

      setAvailableRoutes(sortedRoutes);
    } else {
      setAvailableRoutes([]);
    }
    setSelectedRuta('');
  }, [selectedClasificacion, rawGeneral]);

  // Actualizar lista de buses disponibles (Filtro en cascada inteligente)
  useEffect(() => {
    let filteredBuses = rawGeneral;

    // 1. Filtrar por Clasificación (Búsqueda profunda)
    if (selectedClasificacion) {
      filteredBuses = filteredBuses.filter(d => {
        let currentCls = d.clasificacion_ruta || d.clasificacion || '';
        if (!currentCls && d.viajes && d.viajes.length > 0) {
          currentCls = d.viajes[0].clasificacion || '';
        }
        const normCls = currentCls.trim() ? (currentCls.trim().charAt(0).toUpperCase() + currentCls.trim().slice(1).toLowerCase()) : '';
        return normCls === selectedClasificacion;
      });

      // 2. Filtrar por Ruta (Búsqueda profunda dentro de los viajes del bus)
      if (selectedRuta) {
        filteredBuses = filteredBuses.filter(d => {
          // Revisar en la lista de viajes
          const hasInViajes = d.viajes?.some(v => v.ruta?.trim().toUpperCase() === selectedRuta.toUpperCase());
          if (hasInViajes) return true;

          // Revisar en el string de rutas_realizadas
          const hasInString = d.rutas_realizadas?.split(',').some(r => r.trim().toUpperCase() === selectedRuta.toUpperCase());
          return hasInString;
        });
      }
    }

    const buses = [...new Set(filteredBuses.map(d => d.n_bus?.toString().trim()))]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    setBusList(buses);
  }, [selectedClasificacion, selectedRuta, rawGeneral]);

  const sanitizeBusData = (response, busNum) => {
    if (!response) return null;

    // Buscar la clasificación del bus en el reporte general para inyectarla si falta
    const matchGeneral = rawGeneral.find(g => g.n_bus?.toString() === busNum?.toString());
    const fallbackCls = matchGeneral?.clasificacion_ruta || matchGeneral?.clasificacion || '';
    const normFallback = fallbackCls.trim() ? (fallbackCls.trim().charAt(0).toUpperCase() + fallbackCls.trim().slice(1).toLowerCase()) : '';

    return {
      ...response,
      rendimiento_promedio: parseFloat(response.rendimiento_promedio) || 0,
      total_litros: parseFloat(response.total_litros) || 0,
      total_km: parseFloat(response.total_km) || 0,
      detalles: (response.detalles || []).map(d => {
        const firstTrip = d.viajes && d.viajes.length > 0 ? d.viajes[0] : null;
        const rendVal = d.rendimiento_real || d.rendimiento;
        const parsedRend = parseFloat(rendVal);

        // Priorizar clasificación del registro, sino buscar en viajes, sino usar fallback
        let rawCls = d.clasificacion_ruta || d.clasificacion || '';
        if (!rawCls && d.viajes && d.viajes.length > 0) {
          rawCls = d.viajes[0].clasificacion || '';
        }
        if (!rawCls) rawCls = fallbackCls;

        const normCls = rawCls.trim() ? (rawCls.trim().charAt(0).toUpperCase() + rawCls.trim().slice(1).toLowerCase()) : normFallback;

        return {
          ...d,
          fecha: d.fecha_hora_carga ? new Date(d.fecha_hora_carga).toLocaleDateString('es-CL') : 'S/F',
          rendimiento: isNaN(parsedRend) ? null : parsedRend,
          litros: parseFloat(d.litros_cargados) || 0,
          km: parseFloat(d.km_recorridos) || 0,
          odometro: parseFloat(d.odometro) || 0,
          conductor1: firstTrip?.conductor1?.trim() || '---',
          conductor2: firstTrip?.conductor2?.trim() || '---',
          auxiliar: firstTrip?.auxiliar1?.trim() || '---',
          normClasificacion: normCls
        }
      })
    };
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();

    // Validar que tengamos todos los datos antes de disparar la búsqueda
    if (!unitA || !unitB || !startDate || !endDate) {
      return;
    }

    setLoading(true);

    try {
      const [responseA, responseB] = await Promise.all([
        getBusReport(unitA, startDate, endDate).catch(err => {
          if (err.response?.status === 404) return { n_bus: unitA, detalles: [], total_litros: 0, total_km: 0, rendimiento_promedio: 0 };
          throw err;
        }),
        getBusReport(unitB, startDate, endDate).catch(err => {
          if (err.response?.status === 404) return { n_bus: unitB, detalles: [], total_litros: 0, total_km: 0, rendimiento_promedio: 0 };
          throw err;
        })
      ]);

      setDataA(sanitizeBusData(responseA, unitA));
      setDataB(sanitizeBusData(responseB, unitB));
    } catch (err) {
      console.error("Error crítico en la comparativa de buses", err);
    } finally {
      setLoading(false);
    }
  };

  // La búsqueda ahora es manual a través del botón "Radar Exec"


  // Filtrado dinámico de los detalles según los selectores (Búsqueda Flexible)
  const filteredDetailsA = (dataA?.detalles || []).filter(d => {
    // 1. Validar Clasificación
    if (selectedClasificacion && d.normClasificacion !== selectedClasificacion) return false;
    
    // 2. Validar Ruta (Búsqueda por inclusión)
    if (selectedRuta) {
      const matchInString = d.rutas_realizadas?.split(',').some(r => r.trim().toUpperCase() === selectedRuta.toUpperCase());
      const matchInViajes = d.viajes?.some(v => v.ruta?.trim().toUpperCase() === selectedRuta.toUpperCase());
      if (!matchInString && !matchInViajes) return false;
    }
    
    return true;
  });

  const filteredDetailsB = (dataB?.detalles || []).filter(d => {
    // 1. Validar Clasificación
    if (selectedClasificacion && d.normClasificacion !== selectedClasificacion) return false;
    
    // 2. Validar Ruta (Búsqueda por inclusión)
    if (selectedRuta) {
      const matchInString = d.rutas_realizadas?.split(',').some(r => r.trim().toUpperCase() === selectedRuta.toUpperCase());
      const matchInViajes = d.viajes?.some(v => v.ruta?.trim().toUpperCase() === selectedRuta.toUpperCase());
      if (!matchInString && !matchInViajes) return false;
    }
    
    return true;
  });





  // No usamos GlobalIdeal ya que eliminaremos las referencias "Ideales"
  const globalIdeal = 0;

  const cumulativeData = (() => {
    const eventsA = (dataA?.detalles || []).map(d => ({ ...d, bus: 'A' }));
    const eventsB = (dataB?.detalles || []).map(d => ({ ...d, bus: 'B' }));
    const allEvents = [...eventsA, ...eventsB].sort((a, b) => new Date(a.fecha_hora_carga) - new Date(b.fecha_hora_carga));

    let sumLitA = 0, sumKmA = 0;
    let sumLitB = 0, sumKmB = 0;

    return allEvents.map(ev => {
      const litrosVal = parseFloat(ev.litros_cargados || ev.litros || 0);
      const kmVal = parseFloat(ev.km_recorridos || ev.km || 0);

      if (ev.bus === 'A') {
        sumLitA += litrosVal;
        sumKmA += kmVal;
      } else {
        sumLitB += litrosVal;
        sumKmB += kmVal;
      }
      return {
        timestamp: ev.fecha_hora_carga,
        label: new Date(ev.fecha_hora_carga).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' }),
        litA: sumLitA,
        kmA: sumKmA,
        litB: sumLitB,
        kmB: sumKmB,
        busEvent: ev.bus
      };
    });
  })();

  const cumulativeComparisonData = (() => {
    const logsA = [...filteredDetailsA].reverse();
    const logsB = [...filteredDetailsB].reverse();

    let sumLitA = 0, sumKmA = 0;
    const dataA_path = logsA.map(ev => {
      const lit = parseFloat(ev.litros) || 0;
      const rend = parseFloat(ev.rendimiento) || 0;
      sumLitA += lit;
      sumKmA += (lit * rend);
      return {
        x: sumLitA,
        y: sumKmA,
        bus: `Bus ${unitA}`,
        date: ev.fecha,
        litIndividual: lit,
        kmIndividual: ev.km,
        rend: rend
      };
    });

    let sumLitB = 0, sumKmB = 0;
    const dataB_path = logsB.map(ev => {
      const lit = parseFloat(ev.litros) || 0;
      const rend = parseFloat(ev.rendimiento) || 0;
      sumLitB += lit;
      sumKmB += (lit * rend);
      return {
        x: sumLitB,
        y: sumKmB,
        bus: `Bus ${unitB}`,
        date: ev.fecha,
        litIndividual: lit,
        kmIndividual: ev.km,
        rend: rend
      };
    });

    const maxLit = Math.max(sumLitA, sumLitB, 100);
    const idealPath = [
      { x: 0, y: 0 },
      { x: maxLit, y: maxLit * globalIdeal }
    ];

    // Conos de Referencia (Vectores Fijos)
    const referenceLines = [2.5, 3.0, 3.5].map(rend => ({
      name: `${rend.toFixed(1)} K/L`,
      points: [{ x: 0, y: 0 }, { x: maxLit, y: maxLit * rend }]
    }));

    return { dataA_path, dataB_path, idealPath, referenceLines };
  })();



  const sequentialComparisonData = (() => {
    // Usamos las versiones ya saneadas (numéricas) y las invertimos para el orden cronológico
    const logsA = [...filteredDetailsA].reverse();
    const logsB = [...filteredDetailsB].reverse();
    const maxLen = Math.max(logsA.length, logsB.length);

    const data = [];
    for (let i = 0; i < maxLen; i++) {
      data.push({
        index: i + 1,
        cargaLabel: `Carga ${i + 1}`,
        rendA: logsA[i]?.rendimiento || null,
        rendB: logsB[i]?.rendimiento || null,
      });
    }
    return data;
  })();

  return (
    <div className="combustible-container">
      <div className="dashboard-header flex justify-between items-center mb-8">
        <PageTitle icon={Route} title="Comparativa Técnica de Flota" subtitle="Contraste dinámico entre dos unidades operativas" color="#3b82f6" />
      </div>

      {/* Tactical Filter Control Center - Diseño de Alta Fidelidad */}
      <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-8 rounded-[40px] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.05)] mb-12 relative overflow-hidden group/panel">
        <div className="absolute top-0 left-0 w-3 h-full bg-gradient-to-b from-blue-600 to-indigo-600 shadow-[0_0_25px_rgba(37,99,235,0.2)]"></div>
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl group-hover/panel:bg-blue-500/10 transition-colors duration-700"></div>

        <form onSubmit={handleSearch} className="grid grid-cols-1 lg:grid-cols-[repeat(12,1fr)_auto] gap-6 items-end relative z-10">

          {/* Rango de Auditoría Técnica */}
          <div className="lg:col-span-4 space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500 flex items-center gap-2 px-1">
              <Activity className="w-3.5 h-3.5" /> Auditoría Temporal
            </label>
            <div className="flex items-center justify-center gap-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] p-1.5 rounded-2xl shadow-sm w-full">
              <div 
                className="flex-1 flex items-center justify-center gap-2 p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input[type="date"]');
                  if (input) { try { input.showPicker(); } catch (err) {} }
                }}
              >
                <input
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent border-none text-[12px] text-[var(--text-primary)] outline-none cursor-pointer font-bold w-full text-center"
                />
              </div>
              <span className="text-blue-500/30 font-black text-lg">→</span>
              <div 
                className="flex-1 flex items-center justify-center gap-2 p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
                onClick={(e) => {
                  const input = e.currentTarget.querySelector('input[type="date"]');
                  if (input) { try { input.showPicker(); } catch (err) {} }
                }}
              >
                <input
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent border-none text-[12px] text-[var(--text-primary)] outline-none cursor-pointer font-bold w-full text-center"
                />
              </div>
            </div>
          </div>

          {/* Segmentación Operativa (Clasificación/Ruta) */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-secondary)] block px-1">Clasificación</label>
              <select
                value={selectedClasificacion}
                onChange={(e) => setSelectedClasificacion(e.target.value)}
                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] p-3.5 rounded-2xl text-[11px] text-[var(--text-primary)] outline-none focus:border-blue-500/50 transition-all cursor-pointer font-bold shadow-sm hover:bg-black/5 uppercase"
              >
                <option value="" className="bg-[var(--card-bg)] text-[var(--text-primary)]">TODAS</option>
                {availableClasificaciones.map(c => <option key={c} value={c} className="bg-[var(--card-bg)] text-[var(--text-primary)]">{c}</option>)}
              </select>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--text-secondary)] block px-1">Ruta Especifica</label>
              <select
                value={selectedRuta}
                onChange={(e) => setSelectedRuta(e.target.value)}
                disabled={!selectedClasificacion}
                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] p-3.5 rounded-2xl text-[11px] text-[var(--text-primary)] outline-none focus:border-blue-500/50 transition-all cursor-pointer font-bold shadow-sm disabled:opacity-20 hover:bg-black/5 uppercase"
              >
                <option value="" className="bg-[var(--card-bg)] text-[var(--text-primary)]">TODAS LAS RUTAS</option>
                {availableRoutes.map(r => <option key={r} value={r} className="bg-[var(--card-bg)] text-[var(--text-primary)]">{r}</option>)}
              </select>
            </div>
          </div>

          {/* Comparativa Directa (Unidades) */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500 flex items-center gap-2 px-1">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div> Unidad A
              </label>
              <select
                value={unitA}
                onChange={(e) => setUnitA(e.target.value)}
                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] p-3.5 rounded-2xl text-[11px] text-[var(--text-primary)] outline-none focus:border-blue-500 transition-all cursor-pointer font-bold shadow-sm hover:bg-black/5 uppercase"
              >
                <option value="" className="bg-[var(--card-bg)] text-[var(--text-primary)]">BUS A...</option>
                {busList.map(bus => <option key={bus} value={bus} className="bg-[var(--card-bg)] text-[var(--text-primary)]">BUS {bus}</option>)}
              </select>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-600 flex items-center gap-2 px-1">
                <div className="w-1.5 h-1.5 rounded-full bg-teal-400"></div> Unidad B
              </label>
              <select
                value={unitB}
                onChange={(e) => setUnitB(e.target.value)}
                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] p-3.5 rounded-2xl text-[11px] text-[var(--text-primary)] outline-none focus:border-teal-500 transition-all cursor-pointer font-bold shadow-sm hover:bg-black/5 uppercase"
              >
                <option value="" className="bg-[var(--card-bg)] text-[var(--text-primary)]">BUS B...</option>
                {busList.map(bus => <option key={bus} value={bus} className="bg-[var(--card-bg)] text-[var(--text-primary)]">BUS {bus}</option>)}
              </select>
            </div>
          </div>

          {/* Radar Exec button */}
          <div className="flex-shrink-0">
            <button
               type="submit"
               disabled={loading || !unitA || !unitB}
               className="w-14 h-14 flex items-center justify-center bg-gradient-to-br from-[#005ea4] to-[#3b82f6] hover:scale-105 text-white rounded-2xl transition-all shadow-[0_10px_20px_-5px_rgba(0,94,164,0.3)] hover:shadow-[0_15px_30px_-5px_rgba(0,94,164,0.5)] disabled:opacity-30 group/btn active:scale-95"
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <Search className="w-6 h-6 group-hover/btn:scale-110 transition-transform duration-500" />
              )}
            </button>
          </div>
        </form>
      </div>

      {!dataA && !dataB && !loading && (
        <div className="flex flex-col items-center justify-center p-20 bg-[var(--card-bg)] border border-dashed border-[var(--border-color)] rounded-[32px] opacity-60">
          <Search className="w-16 h-16 text-blue-500 mb-6 animate-pulse" />
          <h2 className="text-2xl font-black text-[var(--text-primary)] uppercase tracking-tighter">Preparado para Auditoría</h2>
          <p className="text-[var(--text-secondary)] text-center max-w-md mt-2 font-bold uppercase text-[10px] tracking-[0.2em]">
            Selecciona dos unidades y presiona el botón Radar para iniciar la comparativa técnica.
          </p>
        </div>
      )}

      {(dataA || dataB) && (
        <>

          {/* Gráfico de Auditoría Técnica (Vectores de Desempeño) */}
          <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-8 rounded-3xl shadow-xl mb-8 relative group">
            <div className="flex justify-between items-center mb-10 text-pretty">
              <div>
                <h3 className="text-xl font-black text-[var(--text-primary)] uppercase tracking-tight flex items-center gap-2">
                  <Route className="text-blue-500" />
                  Vectores de Desempeño Técnico
                </h3>
                <p className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-[0.2em] opacity-60">
                  Trayectoria de eficiencia (Km vs Litros). Utiliza la barra inferior para hacer zoom.
                </p>
              </div>
              <div className="flex gap-4 items-center">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 rounded-lg border border-blue-500/20">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span className="text-[9px] font-black text-blue-600 uppercase">Bus {unitA}</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-pink-500/10 rounded-lg border border-pink-500/20">
                  <div className="w-2 h-2 rounded-full bg-pink-500"></div>
                  <span className="text-[9px] font-black text-pink-600 uppercase">Bus {unitB}</span>
                </div>
              </div>
            </div>

            <div className="relative w-full" style={{ height: '600px' }}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <ScatterChart
                  margin={{ top: 20, right: 30, left: 10, bottom: 40 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" opacity={0.1} />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name="Litros"
                    unit=" L"
                    domain={['auto', 'auto']}
                    axisLine={false}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                    label={{ value: 'Litros Consumidos (Poder de Fuego)', position: 'bottom', offset: 20, fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 900 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name="Kilómetros"
                    unit=" Km"
                    domain={['auto', 'auto']}
                    axisLine={false}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                    label={{ value: 'Kilómetros Recorridos (Trabajo Realizado)', angle: -90, position: 'left', fill: 'var(--text-secondary)', fontSize: 10, fontWeight: 900 }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        if (!data.date) return null;
                        return (
                          <div className="bg-[var(--card-bg)] border border-[var(--border-color)] p-5 rounded-2xl shadow-2xl backdrop-blur-md min-w-[280px]">
                            <div className="flex items-center gap-2 mb-4 border-b border-[var(--border-color)] pb-3">
                              <Fuel className="w-5 h-5 text-blue-500" />
                              <span className="text-sm font-black uppercase text-[var(--text-primary)] tracking-tighter">{data.bus} | Auditoría Técnica</span>
                            </div>
                            <div className="space-y-3">
                              <div className="flex justify-between gap-10">
                                <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-tight">Fecha de Carga:</span>
                                <span className="text-sm text-[var(--text-primary)] font-black">{data.date}</span>
                              </div>
                              <div className="flex justify-between gap-10">
                                <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-tight">Consumo del Tramo:</span>
                                <span className="text-sm text-blue-500 font-black">{data.litIndividual?.toLocaleString()} L</span>
                              </div>
                              <div className="flex justify-between gap-10">
                                <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-tight">Kilómetros Tramo:</span>
                                <span className="text-sm text-[var(--text-primary)] font-black">{data.kmIndividual?.toLocaleString()} Km</span>
                              </div>
                              <div className="flex justify-between gap-10 pt-2 border-t border-[var(--border-color)]">
                                <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-tight">Rendimiento Real:</span>
                                <span className="text-sm font-black text-blue-500">
                                  {data.rend?.toFixed(2)} Km/L
                                </span>
                              </div>
                              <div className="flex justify-between gap-10">
                                <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-tight">Estado Acumulado:</span>
                                <span className="text-xs text-[var(--text-primary)] font-bold">{data.y?.toLocaleString()} Km / {data.x?.toLocaleString()} L</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend verticalAlign="top" height={36} />

                  {/* Conos de eficiencia de fondo (Vectores Guía) */}
                  {cumulativeComparisonData.referenceLines.map((line, idx) => (
                    <Scatter
                      key={idx}
                      name={line.name}
                      data={line.points}
                      fill="var(--text-secondary)"
                      opacity={0.15}
                      line={{ stroke: 'var(--text-secondary)', strokeWidth: 1, strokeDasharray: '3 3' }}
                      shape={() => null}
                      legendType="none"
                    />
                  ))}

                  {/* Recta de Referencia Promedio del Periodo */}
                  <Scatter
                    name="Promedio Flota Seleccionada"
                    data={cumulativeComparisonData.idealPath}
                    fill="var(--text-secondary)"
                    line={{ stroke: 'var(--text-secondary)', strokeWidth: 1, strokeDasharray: '10 5' }}
                    shape={() => null}
                    opacity={0.3}
                  />

                  {/* Unidad A (Vector de Desempeño) */}
                  <Scatter
                    name={`Unidad ${unitA}`}
                    data={cumulativeComparisonData.dataA_path}
                    fill="#2563eb"
                    line={{ stroke: '#2563eb', strokeWidth: 4 }}
                    shape="circle"
                  />

                  {/* Unidad B (Vector de Desempeño) */}
                  <Scatter
                    name={`Unidad ${unitB}`}
                    data={cumulativeComparisonData.dataB_path}
                    fill="#d946ef"
                    line={{ stroke: '#d946ef', strokeWidth: 4 }}
                    shape="diamond"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* SECCIÓN DE TABLAS (ARRIBA Y LADO A LADO) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8 items-start">
            <UnitComparisonColumn
              unitId={unitA}
              stats={{
                rend: dataA?.rendimiento_promedio?.toFixed(2) || '0.00',
                lts: dataA?.total_litros?.toLocaleString() || '0',
                km: dataA?.total_km?.toLocaleString() || '0'
              }}
              logs={filteredDetailsA}
              color="#005ea4"
            />
            <UnitComparisonColumn
              unitId={unitB}
              stats={{
                rend: dataB?.rendimiento_promedio?.toFixed(2) || '0.00',
                lts: dataB?.total_litros?.toLocaleString() || '0',
                km: dataB?.total_km?.toLocaleString() || '0'
              }}
              logs={filteredDetailsB}
              color="#2dd4bf"
            />
          </div>

          {/* SECCIÓN DE GRÁFICOS (ESTILO DASHBOARD PREMIUM) */}
          <div className="space-y-8 mt-8">
            {/* Gráfico de Tendencia de Eficiencia (Estilo Dashboard) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Bus A: Real vs Ideal */}
              <div className="chart-overlap-card bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-2xl shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h4 className="text-sm font-black text-[var(--text-primary)] tracking-tight">Bus {unitA}: Tendencia de Rendimiento</h4>
                    <p className="text-[9px] text-[var(--text-secondary)] font-bold uppercase tracking-widest">Evolución Real</p>
                  </div>
                  <div className="flex gap-4 text-[8px] font-black uppercase">
                    <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div> Real (KM/L)</span>
                  </div>
                </div>
                <div style={{ height: '260px' }}>
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={[...filteredDetailsA].reverse()}>
                      <defs>
                        <linearGradient id="colorRealA" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.2} />
                      <XAxis
                        dataKey="fecha_hora_carga"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: 'var(--text-secondary)', fontSize: 8 }}
                        tickFormatter={(v) => v ? new Date(v).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' }) : ''}
                      />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} domain={[(dataMin) => Math.max(0, Math.floor(dataMin - 1)), (dataMax) => Math.ceil(dataMax + 1)]} />
                      <Tooltip
                        labelFormatter={(v) => `Fecha: ${new Date(v).toLocaleString('es-CL')}`}
                        contentStyle={{ backgroundColor: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', fontSize: '10px' }}
                      />
                      {/* Solo tendencia REAL */}
                      <Area
                        type="monotone"
                        dataKey="rendimiento"
                        stroke="#2563eb"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorRealA)"
                        name="Real (KM/L)"
                        connectNulls={true}
                        dot={{ r: 4, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Bus B: Real vs Ideal */}
              <div className="chart-overlap-card bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-2xl shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h4 className="text-sm font-black text-[var(--text-primary)] tracking-tight">Bus {unitB}: Tendencia de Rendimiento</h4>
                    <p className="text-[9px] text-[var(--text-secondary)] font-bold uppercase tracking-widest">Evolución Real</p>
                  </div>
                  <div className="flex gap-4 text-[8px] font-black uppercase">
                    <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div> Real (KM/L)</span>
                  </div>
                </div>
                <div style={{ height: '260px' }}>
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={[...filteredDetailsB].reverse()}>
                      <defs>
                        <linearGradient id="colorRealB" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.2} />
                      <XAxis
                        dataKey="fecha_hora_carga"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: 'var(--text-secondary)', fontSize: 8 }}
                        tickFormatter={(v) => v ? new Date(v).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' }) : ''}
                      />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} domain={[(dataMin) => Math.max(0, Math.floor(dataMin - 1)), (dataMax) => Math.ceil(dataMax + 1)]} />
                      <Tooltip
                        labelFormatter={(v) => `Fecha: ${new Date(v).toLocaleString('es-CL')}`}
                        contentStyle={{ backgroundColor: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', fontSize: '10px' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="rendimiento"
                        stroke="#d946ef"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorRealB)"
                        name="Real (KM/L)"
                        connectNulls={true}
                        dot={{ r: 4, fill: '#d946ef', stroke: '#fff', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Acumulado Litros */}
              <div className="chart-overlap-card bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-2xl shadow-sm relative overflow-hidden">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h4 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-widest">Consumo Acumulado (Litros)</h4>
                    <p className="text-[9px] text-[var(--text-secondary)] font-bold">Progresión Total de Carga</p>
                  </div>
                  <div className="flex gap-4 text-[8px] font-black uppercase">
                    <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div> Bus {unitA}</span>
                    <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-teal-500"></div> Bus {unitB}</span>
                  </div>
                </div>
                <div style={{ height: '260px' }}>
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={[...cumulativeData].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))}>
                      <defs>
                        <linearGradient id="accLitA" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="accLitB" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.1} />
                          <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.2} />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} />
                      <Tooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)' }} />
                      <Area type="stepAfter" dataKey="litA" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#accLitA)" name={`Bus ${unitA}`} />
                      <Area type="stepAfter" dataKey="litB" stroke="#14b8a6" strokeWidth={3} fillOpacity={1} fill="url(#accLitB)" name={`Bus ${unitB}`} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Acumulado Kilómetros */}
              <div className="chart-overlap-card bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-2xl shadow-sm relative overflow-hidden">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h4 className="text-sm font-black text-[var(--text-primary)] uppercase tracking-widest">Kilometraje Acumulado (Km)</h4>
                    <p className="text-[9px] text-[var(--text-secondary)] font-bold">Progresión Total de Recorrido</p>
                  </div>
                  <div className="flex gap-4 text-[8px] font-black uppercase">
                    <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div> Bus {unitA}</span>
                    <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-teal-500"></div> Bus {unitB}</span>
                  </div>
                </div>
                <div style={{ height: '260px' }}>
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={[...cumulativeData].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))}>
                      <defs>
                        <linearGradient id="accKmA" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="accKmB" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.1} />
                          <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.2} />
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} />
                      <Tooltip contentStyle={{ backgroundColor: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)' }} />
                      <Area type="stepAfter" dataKey="kmA" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#accKmA)" name={`Bus ${unitA}`} />
                      <Area type="stepAfter" dataKey="kmB" stroke="#14b8a6" strokeWidth={3} fillOpacity={1} fill="url(#accKmB)" name={`Bus ${unitB}`} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </>)}
    </div>
  );
};


export default CombustibleComparativa;
