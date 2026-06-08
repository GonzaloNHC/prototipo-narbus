import { useState, useEffect, useCallback } from 'react';
import { getEncomiendasByDate } from '../services/custodiaService';
import { getLastWeekDateRange } from '../../../utils/dateRanges';

export const useCustodia = () => {
  const { inicio, fin } = getLastWeekDateRange();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [encomiendas, setEncomiendas] = useState([]);
  
  const [filters, setFilters] = useState({
    fecha_inicio: inicio,
    fecha_fin: fin
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEncomiendasByDate(filters.fecha_inicio, filters.fecha_fin);
      setEncomiendas(data || []);
    } catch (err) {
      setError('Error al cargar datos de custodia');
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
    encomiendas,
    filters,
    updateFilters,
    refreshData: fetchData
  };
};
