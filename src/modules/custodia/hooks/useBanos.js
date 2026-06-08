import { useState, useEffect, useCallback } from 'react';
import { getBanosByDate } from '../services/banoService';
import { formatDateInput, getLastWeekDateRange } from '../../../utils/dateRanges';

const USER_MAP = {
  11: 'SEBROA',
  13: 'JNAHUELHUEN',
  5: 'YMONSALVES',
  3: 'IMELIN',
  26: 'SARIZA',
  8: 'RGOMEZ',
  2: 'JALIAGA'
};

export const useBanos = () => {
  const { inicio, fin } = getLastWeekDateRange();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [banos, setBanos] = useState([]);
  
  const [filters, setFilters] = useState({
    fecha_inicio: inicio,
    fecha_fin: fin
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Calcular el periodo anterior para poder comparar (doblar el rango)
      const start = new Date(filters.fecha_inicio + 'T00:00:00');
      const end = new Date(filters.fecha_fin + 'T00:00:00');
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      
      const prevStart = new Date(start);
      prevStart.setDate(prevStart.getDate() - diffDays);
      
      // Consultamos desde el inicio del periodo anterior hasta el fin seleccionado
      const data = await getBanosByDate(formatDateInput(prevStart), filters.fecha_fin);
      
      // Enriquecer y normalizar los datos al recibirlos para maximizar el rendimiento del renderizado
      const enrichedData = (data || []).map(e => {
        let dayOfWeek = null;
        if (e.fecha) {
          const parts = e.fecha.split('-');
          if (parts.length === 3) {
            const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
            dayOfWeek = d.getDay();
          }
        }
        
        let hourInt = null;
        if (e.hora) {
          hourInt = parseInt(e.hora.split(':')[0], 10);
        }
        
        let resolvedUser = e.usuario_nombre;
        if (!resolvedUser && e.id_boletero && USER_MAP[e.id_boletero]) {
          resolvedUser = USER_MAP[e.id_boletero];
        }
        if (!resolvedUser) {
          resolvedUser = 'Desconocido';
        }

        return {
          ...e,
          usuario_nombre: resolvedUser,
          _dayOfWeek: dayOfWeek,
          _hourInt: hourInt
        };
      });

      setBanos(enrichedData);
    } catch (err) {
      setError('Error al cargar datos de baños');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (filters.fecha_inicio && filters.fecha_fin) {
      try {
        localStorage.setItem('global_fecha_inicio', filters.fecha_inicio);
        localStorage.setItem('global_fecha_fin', filters.fecha_fin);
      } catch (e) {
        console.error('Error saving dates to localStorage', e);
      }
    }
  }, [filters.fecha_inicio, filters.fecha_fin]);

  const updateFilters = (newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  return {
    loading,
    error,
    banos,
    filters,
    updateFilters,
    refreshData: fetchData
  };
};

