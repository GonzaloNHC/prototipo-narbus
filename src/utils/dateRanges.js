export const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseDateInput = (value) => {
  const [year, month, day] = String(value).split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const getLastWeekDateRange = () => {
  let storedInicio = null;
  let storedFin = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      storedInicio = localStorage.getItem('global_fecha_inicio');
      storedFin = localStorage.getItem('global_fecha_fin');
    }
  } catch (e) {
    console.error('Error reading from localStorage', e);
  }

  if (storedInicio && storedFin) {
    return {
      start: storedInicio,
      end: storedFin,
      inicio: storedInicio,
      fin: storedFin,
    };
  }

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 7);

  return {
    start: formatDateInput(start),
    end: formatDateInput(end),
    inicio: formatDateInput(start),
    fin: formatDateInput(end),
  };
};

export const getLastMonthDateRange = () => {
  let storedInicio = null;
  let storedFin = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      storedInicio = localStorage.getItem('global_fecha_inicio');
      storedFin = localStorage.getItem('global_fecha_fin');
    }
  } catch (e) {
    console.error('Error reading from localStorage', e);
  }

  if (storedInicio && storedFin) {
    return {
      start: storedInicio,
      end: storedFin,
      inicio: storedInicio,
      fin: storedFin,
    };
  }

  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - 1);

  return {
    start: formatDateInput(start),
    end: formatDateInput(end),
    inicio: formatDateInput(start),
    fin: formatDateInput(end),
  };
};

export const getPreviousDateRange = (startDate, endDate) => {
  const start = parseDateInput(startDate);
  const end = parseDateInput(endDate);
  const days = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;

  const previousEnd = new Date(start);
  previousEnd.setDate(previousEnd.getDate() - 1);

  const previousStart = new Date(previousEnd);
  previousStart.setDate(previousStart.getDate() - (days - 1));

  return {
    start: formatDateInput(previousStart),
    end: formatDateInput(previousEnd),
    inicio: formatDateInput(previousStart),
    fin: formatDateInput(previousEnd),
  };
};
