import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, Search, Star, MessageCircle, Save, Check,
  User, Calendar, Info, Clock, Route, Compass, Award, ShieldAlert,
  PhoneOff, XCircle, UserCheck
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import { searchTicket, createEncuesta, getEncuestaById, updateEncuesta } from '../services/feedbackService';
import PageTitle from '../../../components/ui/PageTitle';

const SectionCard = ({ title, icon: Icon, children, isDarkMode }) => (
  <div 
    className="premium-card animate-slide-up" 
    style={{ 
      padding: '2.25rem', 
      marginBottom: '2rem',
      borderRadius: '1.25rem',
      background: isDarkMode ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid rgba(226, 232, 240, 0.8)',
      boxShadow: isDarkMode ? '0 12px 32px rgba(0, 0, 0, 0.3)' : '0 12px 32px rgba(15, 23, 42, 0.03)'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
      <div style={{ 
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '42px',
        height: '42px',
        borderRadius: '0.85rem',
        background: isDarkMode ? 'rgba(59, 130, 246, 0.12)' : 'rgba(59, 130, 246, 0.07)',
        color: isDarkMode ? '#60a5fa' : '#005ea4',
        border: isDarkMode ? '1px solid rgba(59, 130, 246, 0.2)' : '1px solid rgba(59, 130, 246, 0.1)'
      }}>
        <Icon size={20} />
      </div>
      <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 900, letterSpacing: '-0.02em' }}>{title}</h3>
    </div>
    {children}
  </div>
);

const InputGroup = ({ label, icon: Icon, children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
      {Icon && <Icon size={13} style={{ opacity: 0.8 }} />}
      {label}
    </label>
    {children}
  </div>
);

const StarRating = ({ label, value, onChange, isDarkMode }) => {
  const [hoverValue, setHoverValue] = useState(null);
  
  const getRatingValue = (e, star) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    return x < width / 2 ? star - 0.5 : star;
  };

  const handleMouseMove = (e, star) => {
    const val = getRatingValue(e, star);
    setHoverValue(val);
  };

  const handleClick = (e, star) => {
    const val = getRatingValue(e, star);
    onChange(val);
  };

  const currentVal = hoverValue !== null ? hoverValue : value;

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      padding: '1.25rem 1.5rem', 
      background: isDarkMode ? 'rgba(15, 23, 42, 0.3)' : '#f8fafc',
      borderRadius: '0.85rem',
      border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.04)' : '1px solid #f1f5f9'
    }}>
      <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{label}</span>
      <div style={{ display: 'flex', gap: '0.35rem' }}>
        {[1, 2, 3, 4, 5].map((star) => {
          const isFull = currentVal >= star;
          const isHalf = currentVal === star - 0.5;

          return (
            <button
              key={star}
              type="button"
              onMouseMove={(e) => handleMouseMove(e, star)}
              onClick={(e) => handleClick(e, star)}
              onMouseLeave={() => setHoverValue(null)}
              style={{ 
                background: 'none', 
                border: 'none', 
                cursor: 'pointer',
                padding: '0.2rem',
                position: 'relative',
                transition: 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
                transform: currentVal >= star - 0.5 ? 'scale(1.2)' : 'scale(1)'
              }}
            >
              {isFull ? (
                <Star size={24} color="#fbbf24" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 4px rgba(251, 191, 36, 0.3))' }} />
              ) : (
                <>
                  <Star size={24} color={isDarkMode ? 'rgba(255,255,255,0.15)' : '#cbd5e1'} fill="none" />
                  {isHalf && (
                    <div style={{ 
                      position: 'absolute', 
                      top: '0.2rem', 
                      left: '0.2rem', 
                      width: '12px', 
                      overflow: 'hidden', 
                      pointerEvents: 'none' 
                    }}>
                      <Star size={24} color="#fbbf24" fill="#fbbf24" style={{ filter: 'drop-shadow(0 0 4px rgba(251, 191, 36, 0.3))' }} />
                    </div>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const EncuestaManual = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;
  const { isDarkMode } = useTheme();

  const getFormattedDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getQuestionnaireStatus = () => {
    if (formData.estado !== 'COMPLETADA') {
      if (formData.estado === 'RELLAMAR') {
        return formData.fecha_rellamada ? { text: 'COMPLETADA', color: '#10b981' } : { text: 'INCOMPLETO', color: '#f59e0b' };
      }
      return { text: 'NO REQUERIDO', color: isDarkMode ? '#94a3b8' : '#64748b' };
    }
    
    const hasRatings = formData.calificacion_limpieza > 0 &&
                       formData.calificacion_climatizacion > 0 &&
                       formData.calificacion_conduccion > 0 &&
                       formData.calificacion_atencion > 0 &&
                       formData.calificacion_calidad_general > 0;
    const hasRequiredFields = !!formData.origen_viaje && 
                              !!formData.historial_pasajero && 
                              !!formData.transporte_anterior;
    
    if (hasRatings && hasRequiredFields) {
      return { text: 'COMPLETADA', color: '#10b981' };
    }
    return { text: 'INCOMPLETO', color: '#f59e0b' };
  };
  
  const getStatusCardStyle = (statusName, activeColor, activeBg, activeShadow) => {
    const isActive = formData.estado === statusName;
    return {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.65rem',
      padding: '1.25rem 1rem',
      borderRadius: '1rem',
      border: isActive ? `2px solid ${activeColor}` : (isDarkMode ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0'),
      background: isActive 
        ? activeBg 
        : (isDarkMode ? 'rgba(15, 23, 42, 0.25)' : '#ffffff'),
      color: isActive ? activeColor : 'var(--text-primary)',
      fontWeight: 700,
      fontSize: '0.85rem',
      cursor: 'pointer',
      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
      transform: isActive ? 'scale(1.02)' : 'scale(1)',
      boxShadow: isActive ? activeShadow : 'none',
      opacity: isActive ? 1 : 0.75
    };
  };
  
  const [idPasaje, setIdPasaje] = useState('');
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ticketInfo, setTicketInfo] = useState(null);

  useEffect(() => {
    if (isEditMode) {
      loadEncuestaForEdit();
    }
  }, [id]);

  const loadEncuestaForEdit = async () => {
    setSearching(true);
    try {
      const surveyData = await getEncuestaById(id);
      setIdPasaje(surveyData.id_pasaje || '');
      setFormData({
        origen_viaje: surveyData.origen_viaje || '',
        historial_pasajero: surveyData.historial_pasajero || '',
        experiencia_comentario: surveyData.experiencia_comentario || '',
        transporte_anterior: surveyData.transporte_anterior || '',
        transporte_anterior_comentario: surveyData.transporte_anterior_comentario || '',
        evaluacion_horario_salida: surveyData.evaluacion_horario_salida || '',
        sugerencia_horario_salida: surveyData.sugerencia_horario_salida || '',
        evaluacion_horario_llegada: surveyData.evaluacion_horario_llegada || '',
        sugerencia_horario_llegada: surveyData.sugerencia_horario_llegada || '',
        calificacion_limpieza: surveyData.calificacion_limpieza || 0,
        calificacion_climatizacion: surveyData.calificacion_climatizacion || 0,
        calificacion_conduccion: surveyData.calificacion_conduccion || 0,
        calificacion_atencion: surveyData.calificacion_atencion || 0,
        calificacion_calidad_general: surveyData.calificacion_calidad_general || 0,
        bus: surveyData.bus || '',
        conductor1: surveyData.conductor1 || '',
        conductor2: surveyData.conductor2 || '',
        auxiliar: surveyData.auxiliar || '',
        nombre_pasajero: surveyData.nombre_pasajero || '',
        telefono_pasajero: surveyData.telefono_pasajero || '',
        estado: surveyData.estado || 'COMPLETADA',
        fecha_rellamada: surveyData.fecha_rellamada ? surveyData.fecha_rellamada.substring(0, 16) : ''
      });

      // Vincular pasaje
      if (surveyData.id_pasaje) {
        try {
          const tData = await searchTicket(surveyData.id_pasaje);
          setTicketInfo(tData);
        } catch (tErr) {
          console.error('Error fetching ticket data in edit mode:', tErr);
        }
      }
    } catch (err) {
      console.error('Error loading survey for edit:', err);
      alert('No se pudo cargar la encuesta solicitada.');
      navigate('/feedback/encuestas');
    } finally {
      setSearching(false);
    }
  };

  const [formData, setFormData] = useState({
    origen_viaje: '',
    historial_pasajero: '',
    experiencia_comentario: '',
    transporte_anterior: '',
    transporte_anterior_comentario: '',
    evaluacion_horario_salida: '',
    sugerencia_horario_salida: '',
    evaluacion_horario_llegada: '',
    sugerencia_horario_llegada: '',
    calificacion_limpieza: 0,
    calificacion_climatizacion: 0,
    calificacion_conduccion: 0,
    calificacion_atencion: 0,
    calificacion_calidad_general: 0,
    bus: '',
    conductor1: '',
    conductor2: '',
    auxiliar: '',
    nombre_pasajero: '',
    telefono_pasajero: '',
    estado: 'COMPLETADA',
    fecha_rellamada: ''
  });

  const setQuickDate = (hoursAhead, specificHour = null) => {
    const now = new Date();
    let targetDate = new Date(now.getTime() + hoursAhead * 60 * 60 * 1000);
    
    if (specificHour !== null) {
      targetDate.setHours(specificHour, 0, 0, 0);
    }
    
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const hours = String(targetDate.getHours()).padStart(2, '0');
    const minutes = String(targetDate.getMinutes()).padStart(2, '0');
    const formatted = `${year}-${month}-${day}T${hours}:${minutes}`;
    
    setFormData(prev => ({
      ...prev,
      fecha_rellamada: formatted
    }));
  };

  const handleSearch = async () => {
    if (!idPasaje.trim()) return;
    setSearching(true);
    setTicketInfo(null);
    try {
      const data = await searchTicket(idPasaje);
      
      if (data.ya_encuestado && !isEditMode) {
        let estadoStr = data.encuesta_estado === 'COMPLETADA' ? 'Completada' :
                        data.encuesta_estado === 'RELLAMAR' ? 'Llamar más Tarde' :
                        data.encuesta_estado === 'NO_DESEA' ? 'No desea participar' :
                        'No Contesta';
        alert(`Este pasaje ya cuenta con una encuesta registrada (Estado: ${estadoStr}). Si desea modificarla, puede hacerlo desde la vista de Edición en el Historial.`);
        setSearching(false);
        return;
      }

      setTicketInfo(data);
      
      let autoOrigen = '';
      const org = (data.origen || '').toUpperCase();
      const dest = (data.destino || '').toUpperCase();
      
      if (org.includes('TEMUCO') && dest.includes('CONDES')) {
        autoOrigen = 'TEMUCO_A_LAS_CONDES';
      } else if (org.includes('VALDIVIA') && dest.includes('CONDES')) {
        autoOrigen = 'VALDIVIA_A_LAS_CONDES';
      } else if (org.includes('CONDES') && dest.includes('VALDIVIA')) {
        autoOrigen = 'LAS_CONDES_A_VALDIVIA';
      } else if (org.includes('CONDES') && dest.includes('TEMUCO')) {
        autoOrigen = 'LAS_CONDES_A_TEMUCO';
      }

      setFormData(prev => ({
        ...prev,
        origen_viaje: autoOrigen || prev.origen_viaje,
        bus: data.bus || '',
        conductor1: data.conductor1 || '',
        conductor2: data.conductor2 || '',
        auxiliar: data.auxiliar || '',
        nombre_pasajero: data.nombre_pasajero || '',
        telefono_pasajero: data.telefono || ''
      }));
      
      alert('Pasaje localizado. Datos del viaje precargados correctamente.');
    } catch (err) {
      console.error(err);
      alert('No se encontró ningún pasaje con ese ID en el sistema.');
    } finally {
      setSearching(false);
    }
  };

  const handleRatingChange = (category, rating) => {
    setFormData(prev => ({ ...prev, [category]: rating }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!ticketInfo) {
      alert('Debe buscar y verificar primero un pasaje válido para ingresar la encuesta.');
      return;
    }
    
    // Si la llamada fue completada, realizamos todas las validaciones tradicionales
    if (formData.estado === 'COMPLETADA') {
      if (!formData.origen_viaje) {
        alert('Por favor, seleccione el Origen del Viaje.');
        return;
      }
      if (!formData.historial_pasajero) {
        alert('Por favor, seleccione el Historial del Pasajero (Primer viaje / Viajero frecuente).');
        return;
      }
      if (!formData.transporte_anterior) {
        alert('Por favor, seleccione el Transporte Anterior Habitual del pasajero.');
        return;
      }
      if (!formData.evaluacion_horario_salida) {
        alert('Por favor, evalúe el Horario de Salida.');
        return;
      }
      if (!formData.evaluacion_horario_llegada) {
        alert('Por favor, evalúe el Horario de Llegada.');
        return;
      }
      
      const ratings = [
        formData.calificacion_limpieza,
        formData.calificacion_climatizacion,
        formData.calificacion_conduccion,
        formData.calificacion_atencion,
        formData.calificacion_calidad_general
      ];
      if (ratings.some(r => r === 0)) {
        alert('Por favor, califique todos los aspectos de la experiencia a bordo (Limpieza, Climatización, Conducción, Atención y Calidad General).');
        return;
      }
    } else if (formData.estado === 'RELLAMAR') {
      if (!formData.fecha_rellamada) {
        alert('Por favor, seleccione la fecha y hora programada para volver a llamar al pasajero.');
        return;
      }
    }

    setSaving(true);
    try {
      let payload = {};
      
      if (formData.estado === 'COMPLETADA') {
        payload = {
          ...formData,
          id_pasaje: String(ticketInfo.id_pasaje),
          fecha_rellamada: null
        };
      } else {
        // Para NO_CONTESTA o RELLAMAR, enviamos nulo en las calificaciones y preguntas
        payload = {
          id_pasaje: String(ticketInfo.id_pasaje),
          nombre_pasajero: formData.nombre_pasajero || null,
          telefono_pasajero: formData.telefono_pasajero || null,
          bus: formData.bus || null,
          conductor1: formData.conductor1 || null,
          conductor2: formData.conductor2 || null,
          auxiliar: formData.auxiliar || null,
          estado: formData.estado,
          fecha_rellamada: formData.estado === 'RELLAMAR' ? formData.fecha_rellamada : null,
          origen_viaje: null,
          historial_pasajero: null,
          experiencia_comentario: null,
          transporte_anterior: null,
          transporte_anterior_comentario: null,
          evaluacion_horario_salida: null,
          sugerencia_horario_salida: null,
          evaluacion_horario_llegada: null,
          sugerencia_horario_llegada: null,
          calificacion_limpieza: null,
          calificacion_climatizacion: null,
          calificacion_conduccion: null,
          calificacion_atencion: null,
          calificacion_calidad_general: null
        };
      }

      if (isEditMode) {
        await updateEncuesta(id, payload);
        alert('¡Encuesta actualizada exitosamente!');
      } else {
        await createEncuesta(payload);
        alert('¡Encuesta registrada exitosamente en el sistema!');
      }
      
      // Redirigir al listado principal
      navigate('/feedback/encuestas');
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.detail || 'Ocurrió un error al guardar la encuesta. Intente nuevamente.';
      alert(errMsg);
    } finally {
      setSaving(false);
    }
  };

  const INPUT_STYLE = {
    width: '100%',
    padding: '0.8rem 1.1rem',
    background: isDarkMode ? 'rgba(15, 23, 42, 0.45)' : '#ffffff',
    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #cbd5e1',
    borderRadius: '0.85rem',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    fontWeight: 500,
    outline: 'none',
    boxShadow: isDarkMode ? 'inset 0 2px 4px rgba(0, 0, 0, 0.2)' : 'inset 0 1px 2px rgba(0, 0, 0, 0.05)',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <button 
            onClick={() => navigate('/feedback/encuestas')}
            style={{ 
              padding: '0.65rem',
              borderRadius: '0.85rem',
              background: isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#ffffff',
              border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #cbd5e1',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 10px rgba(0,0,0,0.03)',
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDarkMode ? 'rgba(255,255,255,0.08)' : '#f1f5f9';
              e.currentTarget.style.transform = 'translateX(-3px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#ffffff';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <PageTitle
            icon={MessageCircle}
            title={isEditMode ? `Editar Encuesta #${id}` : 'Registrar Nueva Encuesta'}
            subtitle={isEditMode ? 'Corrija las respuestas de la encuesta de opinión asociada a este pasaje.' : 'Ingrese las respuestas de la encuesta de opinión y asócielas al pasaje.'}
            color="#3b82f6"
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2.5rem' }}>
        
        {/* Formulario Principal */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          
          {/* SECCIÓN: Estado de la Llamada */}
          <SectionCard title="Estado del Contacto / Llamada" icon={Clock} isDarkMode={isDarkMode}>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Seleccione el resultado de la llamada de encuesta para el pasaje verificado.
            </p>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', 
              gap: '1rem', 
              marginBottom: formData.estado === 'RELLAMAR' ? '1.5rem' : 0 
            }}>
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, estado: 'COMPLETADA' }))}
                style={getStatusCardStyle(
                  'COMPLETADA', 
                  '#10b981', 
                  isDarkMode ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.06)', 
                  '0 4px 16px rgba(16, 185, 129, 0.25)'
                )}
                onMouseEnter={(e) => {
                  if (formData.estado !== 'COMPLETADA') {
                    e.currentTarget.style.opacity = '1';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#10b981';
                  }
                }}
                onMouseLeave={(e) => {
                  if (formData.estado !== 'COMPLETADA') {
                    e.currentTarget.style.opacity = '0.75';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0';
                  }
                }}
              >
                <Check size={20} />
                Encuesta Completada
              </button>

              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, estado: 'NO_CONTESTA' }))}
                style={getStatusCardStyle(
                  'NO_CONTESTA', 
                  isDarkMode ? '#94a3b8' : '#64748b', 
                  isDarkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.06)', 
                  isDarkMode ? '0 4px 16px rgba(148, 163, 184, 0.2)' : '0 4px 16px rgba(100, 116, 139, 0.15)'
                )}
                onMouseEnter={(e) => {
                  if (formData.estado !== 'NO_CONTESTA') {
                    e.currentTarget.style.opacity = '1';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = isDarkMode ? '#94a3b8' : '#64748b';
                  }
                }}
                onMouseLeave={(e) => {
                  if (formData.estado !== 'NO_CONTESTA') {
                    e.currentTarget.style.opacity = '0.75';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0';
                  }
                }}
              >
                <PhoneOff size={20} />
                No Contesta
              </button>

              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, estado: 'NO_DESEA' }))}
                style={getStatusCardStyle(
                  'NO_DESEA', 
                  '#f43f5e', 
                  isDarkMode ? 'rgba(244, 63, 94, 0.12)' : 'rgba(244, 63, 94, 0.06)', 
                  '0 4px 16px rgba(244, 63, 94, 0.25)'
                )}
                onMouseEnter={(e) => {
                  if (formData.estado !== 'NO_DESEA') {
                    e.currentTarget.style.opacity = '1';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#f43f5e';
                  }
                }}
                onMouseLeave={(e) => {
                  if (formData.estado !== 'NO_DESEA') {
                    e.currentTarget.style.opacity = '0.75';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0';
                  }
                }}
              >
                <XCircle size={20} />
                No desea participar
              </button>

              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, estado: 'YA_CONTACTADO' }))}
                style={getStatusCardStyle(
                  'YA_CONTACTADO', 
                  '#6366f1', 
                  isDarkMode ? 'rgba(99, 102, 241, 0.12)' : 'rgba(99, 102, 241, 0.06)', 
                  '0 4px 16px rgba(99, 102, 241, 0.25)'
                )}
                onMouseEnter={(e) => {
                  if (formData.estado !== 'YA_CONTACTADO') {
                    e.currentTarget.style.opacity = '1';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#6366f1';
                  }
                }}
                onMouseLeave={(e) => {
                  if (formData.estado !== 'YA_CONTACTADO') {
                    e.currentTarget.style.opacity = '0.75';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0';
                  }
                }}
              >
                <UserCheck size={20} />
                Cliente ya Contactado
              </button>

              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, estado: 'RELLAMAR' }))}
                style={getStatusCardStyle(
                  'RELLAMAR', 
                  '#f59e0b', 
                  isDarkMode ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.06)', 
                  '0 4px 16px rgba(245, 158, 11, 0.25)'
                )}
                onMouseEnter={(e) => {
                  if (formData.estado !== 'RELLAMAR') {
                    e.currentTarget.style.opacity = '1';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#f59e0b';
                  }
                }}
                onMouseLeave={(e) => {
                  if (formData.estado !== 'RELLAMAR') {
                    e.currentTarget.style.opacity = '0.75';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0';
                  }
                }}
              >
                <Calendar size={20} />
                Llamar más Tarde
              </button>
            </div>

            {formData.estado === 'RELLAMAR' && (
              <div className="animate-slide-up" style={{ 
                padding: '1.25rem', 
                background: isDarkMode ? 'rgba(245, 158, 11, 0.05)' : '#fffbeb', 
                borderRadius: '0.75rem', 
                border: '1px solid rgba(245, 158, 11, 0.2)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                marginTop: '1.25rem'
              }}>
                <InputGroup label="Fecha y Hora Agendada para Rellamar" icon={Clock}>
                  <input
                    type="datetime-local"
                    name="fecha_rellamada"
                    value={formData.fecha_rellamada}
                    onChange={handleChange}
                    style={INPUT_STYLE}
                    disabled={!ticketInfo}
                    onClick={(e) => { try { e.target.showPicker(); } catch (err) {} }}
                    onFocus={(e) => { try { e.target.showPicker(); } catch (err) {} }}
                  />
                </InputGroup>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem', marginBottom: '0.25rem' }}>
                  <button
                    type="button"
                    disabled={!ticketInfo}
                    onClick={() => setQuickDate(1)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff',
                      border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #d1d5db',
                      color: 'var(--text-primary)',
                      cursor: !ticketInfo ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                      opacity: !ticketInfo ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = '#f59e0b';
                        e.currentTarget.style.color = '#fff';
                        e.currentTarget.style.borderColor = '#f59e0b';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
                        e.currentTarget.style.color = 'var(--text-primary)';
                        e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#d1d5db';
                      }
                    }}
                  >
                    +1 Hora
                  </button>
                  <button
                    type="button"
                    disabled={!ticketInfo}
                    onClick={() => setQuickDate(3)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff',
                      border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #d1d5db',
                      color: 'var(--text-primary)',
                      cursor: !ticketInfo ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                      opacity: !ticketInfo ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = '#f59e0b';
                        e.currentTarget.style.color = '#fff';
                        e.currentTarget.style.borderColor = '#f59e0b';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
                        e.currentTarget.style.color = 'var(--text-primary)';
                        e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#d1d5db';
                      }
                    }}
                  >
                    +3 Horas
                  </button>
                  <button
                    type="button"
                    disabled={!ticketInfo}
                    onClick={() => setQuickDate(24, 9)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff',
                      border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #d1d5db',
                      color: 'var(--text-primary)',
                      cursor: !ticketInfo ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                      opacity: !ticketInfo ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = '#f59e0b';
                        e.currentTarget.style.color = '#fff';
                        e.currentTarget.style.borderColor = '#f59e0b';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
                        e.currentTarget.style.color = 'var(--text-primary)';
                        e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#d1d5db';
                      }
                    }}
                  >
                    Mañana 9:00
                  </button>
                  <button
                    type="button"
                    disabled={!ticketInfo}
                    onClick={() => setQuickDate(24, 16)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '0.5rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff',
                      border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #d1d5db',
                      color: 'var(--text-primary)',
                      cursor: !ticketInfo ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                      opacity: !ticketInfo ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = '#f59e0b';
                        e.currentTarget.style.color = '#fff';
                        e.currentTarget.style.borderColor = '#f59e0b';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (ticketInfo) {
                        e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
                        e.currentTarget.style.color = 'var(--text-primary)';
                        e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#d1d5db';
                      }
                    }}
                  >
                    Mañana 16:00
                  </button>
                </div>

                <p style={{ margin: 0, fontSize: '0.75rem', color: '#d97706', fontWeight: 600 }}>
                  * Se registrará este agendamiento para contactar nuevamente al pasajero. Las preguntas de la encuesta quedarán vacías de momento.
                </p>
              </div>
            )}
          </SectionCard>

          {/* SECCIÓN: Datos del Pasajero */}
          <SectionCard title="Datos del Pasajero" icon={User} isDarkMode={isDarkMode}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: '2rem' 
            }}>
              <InputGroup label="Nombre del Pasajero (Modificable)" icon={User}>
                <input 
                  type="text" 
                  name="nombre_pasajero" 
                  value={formData.nombre_pasajero} 
                  onChange={handleChange} 
                  style={INPUT_STYLE} 
                  placeholder={searching ? "Cargando..." : "Nombre completo..."} 
                  disabled={!ticketInfo || searching}
                />
              </InputGroup>
              <InputGroup label="Teléfono del Pasajero (Modificable)" icon={User}>
                <input 
                  type="text" 
                  name="telefono_pasajero" 
                  value={formData.telefono_pasajero} 
                  onChange={handleChange} 
                  style={INPUT_STYLE} 
                  placeholder={searching ? "Cargando..." : "Número telefónico..."} 
                  disabled={!ticketInfo || searching}
                />
              </InputGroup>
            </div>
          </SectionCard>

          {/* SECCIÓN: Datos de la Tripulación y Bus */}
          <SectionCard title="Datos del Servicio y Tripulación" icon={Award} isDarkMode={isDarkMode}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: '2rem'
            }}>
              <InputGroup label="Máquina / Bus (Modificable)" icon={Award}>
                <input 
                  type="text" 
                  name="bus" 
                  value={formData.bus} 
                  onChange={handleChange} 
                  style={INPUT_STYLE} 
                  placeholder={searching ? "Cargando..." : "Número de bus/máquina..."} 
                  disabled={!ticketInfo || searching}
                />
              </InputGroup>
              <InputGroup label="Chofer Principal / Conductor 1 (Modificable)" icon={User}>
                <input 
                  type="text" 
                  name="conductor1" 
                  value={formData.conductor1} 
                  onChange={handleChange} 
                  style={INPUT_STYLE} 
                  placeholder={searching ? "Cargando..." : "Nombre Conductor 1..."} 
                  disabled={!ticketInfo || searching}
                />
              </InputGroup>
              <InputGroup label="Chofer Relevo / Conductor 2 (Modificable)" icon={User}>
                <input 
                  type="text" 
                  name="conductor2" 
                  value={formData.conductor2} 
                  onChange={handleChange} 
                  style={INPUT_STYLE} 
                  placeholder={searching ? "Cargando..." : "Nombre Conductor 2..."} 
                  disabled={!ticketInfo || searching}
                />
              </InputGroup>
              <InputGroup label="Asistente / Auxiliar (Modificable)" icon={User}>
                <input 
                  type="text" 
                  name="auxiliar" 
                  value={formData.auxiliar} 
                  onChange={handleChange} 
                  style={INPUT_STYLE} 
                  placeholder={searching ? "Cargando..." : "Nombre Auxiliar/Asistente..."} 
                  disabled={!ticketInfo || searching}
                />
              </InputGroup>
            </div>
          </SectionCard>

          {formData.estado === 'COMPLETADA' ? (
            <>
              {/* SECCIÓN I: Origen y Hábitos */}
              <SectionCard title="I. Origen y Hábitos de Viaje" icon={Compass} isDarkMode={isDarkMode}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <InputGroup label="1. ¿Desde qué localidad inició su viaje el día de hoy?" icon={Route}>
                    <select 
                      name="origen_viaje" 
                      value={formData.origen_viaje} 
                      onChange={handleChange} 
                      style={INPUT_STYLE}
                      disabled={!ticketInfo}
                    >
                      <option value="">-- Seleccionar origen --</option>
                      <option value="TEMUCO_A_LAS_CONDES">Temuco a Las Condes</option>
                      <option value="VALDIVIA_A_LAS_CONDES">Valdivia a Las Condes</option>
                      <option value="LAS_CONDES_A_VALDIVIA">Las Condes a Valdivia</option>
                      <option value="LAS_CONDES_A_TEMUCO">Las Condes a Temuco</option>
                    </select>
                  </InputGroup>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                    {/* Bloque Historial de Viajero (Pregunta 2) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <InputGroup label="2. Historial de Viajero">
                        <select 
                          name="historial_pasajero" 
                          value={formData.historial_pasajero} 
                          onChange={handleChange} 
                          style={INPUT_STYLE}
                          disabled={!ticketInfo}
                        >
                          <option value="">-- Seleccionar --</option>
                          <option value="PRIMER_VIAJE">Es mi primer viaje con la empresa</option>
                          <option value="VIAJERO_FRECUENTE">Ya he viajado antes con Nar Bus</option>
                        </select>
                      </InputGroup>

                      <InputGroup label="Comentario sobre Experiencia (Pregunta 2)" icon={MessageCircle}>
                        <textarea 
                          name="experiencia_comentario" 
                          value={formData.experiencia_comentario} 
                          onChange={handleChange} 
                          style={{ ...INPUT_STYLE, minHeight: '100px', resize: 'vertical' }} 
                          placeholder="¿Qué le pareció esta experiencia o cómo ha sido su historia con la empresa?..."
                          disabled={!ticketInfo}
                        />
                      </InputGroup>
                    </div>

                    {/* Bloque Transporte Anterior Habitual (Pregunta 3) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <InputGroup label="3. Transporte Anterior Habitual">
                        <select 
                          name="transporte_anterior" 
                          value={formData.transporte_anterior} 
                          onChange={handleChange} 
                          style={INPUT_STYLE}
                          disabled={!ticketInfo}
                        >
                          <option value="">-- Seleccionar --</option>
                          <option value="OTRA_EMPRESA">Otra empresa de buses</option>
                          <option value="OTRO_TERMINAL">Otro terminal de buses</option>
                        </select>
                      </InputGroup>

                      <InputGroup label="Comentario de Transporte Anterior (Pregunta 3)" icon={Info}>
                        <textarea 
                          name="transporte_anterior_comentario" 
                          value={formData.transporte_anterior_comentario} 
                          onChange={handleChange} 
                          style={{ ...INPUT_STYLE, minHeight: '100px', resize: 'vertical' }} 
                          placeholder="Detalles sobre otras empresas o terminales que utilizaba..."
                          disabled={!ticketInfo}
                        />
                      </InputGroup>
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* SECCIÓN II: Evaluación de Horarios */}
              <SectionCard title="II. Evaluación de Horarios" icon={Clock} isDarkMode={isDarkMode}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <InputGroup label="4. Horario de SALIDA">
                      <select 
                        name="evaluacion_horario_salida" 
                        value={formData.evaluacion_horario_salida} 
                        onChange={handleChange} 
                        style={INPUT_STYLE}
                        disabled={!ticketInfo}
                      >
                        <option value="">-- Seleccionar --</option>
                        <option value="ME_ACOMODA_TOTALMENTE">Me acomoda totalmente</option>
                        <option value="ME_RESULTA_INDIFERENTE">Me resulta indiferente</option>
                        <option value="NO_ME_ACOMODA">No me acomoda</option>
                      </select>
                    </InputGroup>

                    <InputGroup label="5. Horario de LLEGADA">
                      <select 
                        name="evaluacion_horario_llegada" 
                        value={formData.evaluacion_horario_llegada} 
                        onChange={handleChange} 
                        style={INPUT_STYLE}
                        disabled={!ticketInfo}
                      >
                        <option value="">-- Seleccionar --</option>
                        <option value="ME_ACOMODA_TOTALMENTE">Me acomoda totalmente</option>
                        <option value="ME_RESULTA_INDIFERENTE">Me resulta indiferente</option>
                        <option value="NO_ME_ACOMODA">No me acomoda</option>
                      </select>
                    </InputGroup>
                  </div>

                  {formData.evaluacion_horario_salida === 'NO_ME_ACOMODA' && (
                    <div className="animate-slide-up" style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '0.75rem', border: '1px solid rgba(239, 68, 68, 0.15)' }}>
                      <InputGroup label="Sugerencia Horario de Salida" icon={Clock}>
                        <input 
                          type="text" 
                          name="sugerencia_horario_salida" 
                          value={formData.sugerencia_horario_salida} 
                          onChange={handleChange} 
                          style={INPUT_STYLE} 
                          placeholder="Ej: Salir a las 22:30 Hrs o más tarde..." 
                        />
                      </InputGroup>
                    </div>
                  )}

                  {formData.evaluacion_horario_llegada === 'NO_ME_ACOMODA' && (
                    <div className="animate-slide-up" style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '0.75rem', border: '1px solid rgba(239, 68, 68, 0.15)' }}>
                      <InputGroup label="Sugerencia Horario de Llegada" icon={Clock}>
                        <input 
                          type="text" 
                          name="sugerencia_horario_llegada" 
                          value={formData.sugerencia_horario_llegada} 
                          onChange={handleChange} 
                          style={INPUT_STYLE} 
                          placeholder="Ej: Llegar a destino antes de las 07:00 Hrs..." 
                        />
                      </InputGroup>
                    </div>
                  )}
                </div>
              </SectionCard>

              {/* SECCIÓN III: Experiencia a Bordo */}
              <SectionCard title="III. Evaluación de la Experiencia a Bordo" icon={Award} isDarkMode={isDarkMode}>
                <p style={{ margin: '0 0 1.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  Califique cada aspecto de 1 a 5, donde **1 es Muy Deficiente** y **5 es Excelente**.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <StarRating 
                    label="Limpieza y Sanitización (Bus y Baños)" 
                    value={formData.calificacion_limpieza} 
                    onChange={(rating) => handleRatingChange('calificacion_limpieza', rating)} 
                    isDarkMode={isDarkMode} 
                  />
                  <StarRating 
                    label="Climatización / Calefacción (Temperatura)" 
                    value={formData.calificacion_climatizacion} 
                    onChange={(rating) => handleRatingChange('calificacion_climatizacion', rating)} 
                    isDarkMode={isDarkMode} 
                  />
                  <StarRating 
                    label="Conducción (Sensación de seguridad, velocidad y suavidad)" 
                    value={formData.calificacion_conduccion} 
                    onChange={(rating) => handleRatingChange('calificacion_conduccion', rating)} 
                    isDarkMode={isDarkMode} 
                  />
                  <StarRating 
                    label="Atención de la Tripulación (Conductores y Asistente)" 
                    value={formData.calificacion_atencion} 
                    onChange={(rating) => handleRatingChange('calificacion_atencion', rating)} 
                    isDarkMode={isDarkMode} 
                  />
                  <StarRating 
                    label="Calidad General del Servicio (Evaluación Global)" 
                    value={formData.calificacion_calidad_general} 
                    onChange={(rating) => handleRatingChange('calificacion_calidad_general', rating)} 
                    isDarkMode={isDarkMode} 
                  />
                </div>
              </SectionCard>
            </>
          ) : (
            <div className="premium-card animate-slide-up" style={{ 
              padding: '2.5rem', 
              textAlign: 'center', 
              border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e5e7eb',
              background: isDarkMode ? 'rgba(255, 255, 255, 0.01)' : '#f9fafb',
              marginBottom: '2rem',
              borderRadius: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem'
            }}>
              <div style={{ 
                color: formData.estado === 'NO_CONTESTA' ? '#6b7280' : (formData.estado === 'NO_DESEA' ? '#ef4444' : (formData.estado === 'YA_CONTACTADO' ? '#6366f1' : '#f59e0b')),
                background: formData.estado === 'NO_CONTESTA' ? 'rgba(107, 114, 128, 0.1)' : (formData.estado === 'NO_DESEA' ? 'rgba(239, 68, 68, 0.1)' : (formData.estado === 'YA_CONTACTADO' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(245, 158, 11, 0.1)')),
                padding: '1.25rem',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {formData.estado === 'NO_CONTESTA' ? <PhoneOff size={36} /> : (formData.estado === 'NO_DESEA' ? <XCircle size={36} /> : (formData.estado === 'YA_CONTACTADO' ? <UserCheck size={36} /> : <Calendar size={36} />))}
              </div>
              <div>
                <h3 style={{ color: 'var(--text-primary)', margin: '0 0 0.5rem', fontWeight: 800, fontSize: '1.2rem' }}>
                  {formData.estado === 'NO_CONTESTA' ? 'Llamada No Contestada' : (formData.estado === 'NO_DESEA' ? 'Pasajero Rechaza Participar' : (formData.estado === 'YA_CONTACTADO' ? 'Cliente Ya Contactado' : 'Contacto Agendado para más Tarde'))}
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: '480px', margin: '0 auto', lineHeight: 1.6 }}>
                  {formData.estado === 'NO_CONTESTA' 
                    ? 'El pasajero no respondió la llamada. Al guardar, se registrará el intento fallido sin calificaciones para resguardar la exactitud de los reportes.'
                    : formData.estado === 'NO_DESEA'
                    ? 'El pasajero atendió pero manifestó explícitamente que no desea participar en la encuesta. Se registrará el rechazo de forma definitiva para evitar llamadas futuras.'
                    : formData.estado === 'YA_CONTACTADO'
                    ? 'El pasajero ya fue contactado anteriormente. Se registrará este estado para evitar molestarlo con llamadas adicionales, manteniendo un registro de contacto en el sistema.'
                    : `Se ha programado una rellamada para este pasajero${formData.fecha_rellamada ? ' el día ' + new Date(formData.fecha_rellamada).toLocaleString() : ''}. Las preguntas de satisfacción se responderán una vez se concrete el contacto posterior.`}
                </p>
              </div>
            </div>
          )}
        </div>

        <div style={{ position: 'sticky', top: '2rem', alignSelf: 'start', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div 
            className="premium-card" 
            style={{ 
              padding: '1.75rem', 
              borderRadius: '1.25rem',
              background: isDarkMode ? 'rgba(15, 23, 42, 0.45)' : '#ffffff',
              border: isDarkMode ? '1px solid rgba(59, 130, 246, 0.25)' : '1px solid var(--brand-primary-light)',
              boxShadow: isDarkMode ? '0 8px 24px rgba(0, 0, 0, 0.2)' : '0 8px 24px rgba(15, 23, 42, 0.02)'
            }}
          >
            <h4 style={{ margin: '0 0 1.5rem', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Vincular Pasaje
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <InputGroup label="ID / Número de Pasaje" icon={Route}>
                <div style={{ position: 'relative' }}>
                  <input 
                    type="text" 
                    value={idPasaje} 
                    onChange={(e) => setIdPasaje(e.target.value)} 
                    style={{ ...INPUT_STYLE, paddingRight: '2.5rem', opacity: isEditMode ? 0.6 : 1 }} 
                    placeholder="Ej: 987654" 
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    disabled={isEditMode}
                  />
                  <div style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}>
                    {searching ? (
                      <div className="animate-spin" style={{ width: 16, height: 16, border: '2px solid var(--brand-primary)', borderTopColor: 'transparent', borderRadius: '50%' }}></div>
                    ) : (
                      <Clock size={16} color="var(--text-secondary)" />
                    )}
                  </div>
                </div>
              </InputGroup>
              <button 
                onClick={handleSearch}
                disabled={searching || !idPasaje.trim() || isEditMode}
                style={{ 
                  width: '100%', 
                  padding: '0.8rem 1.25rem', 
                  borderRadius: '0.85rem', 
                  background: 'var(--brand-primary)', 
                  color: 'white', 
                  border: 'none', 
                  fontWeight: 700, 
                  fontSize: '0.85rem', 
                  cursor: (searching || !idPasaje.trim() || isEditMode) ? 'not-allowed' : 'pointer',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '0.5rem',
                  transition: 'all 0.25s ease', 
                  opacity: (searching || !idPasaje.trim() || isEditMode) ? 0.6 : 1,
                  boxShadow: (searching || !idPasaje.trim() || isEditMode) ? 'none' : '0 4px 12px var(--brand-primary-light)'
                }}
                onMouseEnter={(e) => {
                  if (!searching && idPasaje.trim() && !isEditMode) {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 16px var(--brand-primary-light)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!searching && idPasaje.trim() && !isEditMode) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 12px var(--brand-primary-light)';
                  }
                }}
              >
                <Search size={16} /> Localizar Viaje
              </button>
            </div>
          </div>

          {/* Información del Pasaje */}
          {ticketInfo ? (
            <div 
              className="premium-card animate-slide-up" 
              style={{ 
                padding: '1.75rem', 
                borderRadius: '1.25rem',
                background: isDarkMode ? 'rgba(16, 185, 129, 0.06)' : '#f0fdf4', 
                border: isDarkMode ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(16, 185, 129, 0.2)',
                boxShadow: '0 4px 16px rgba(16, 185, 129, 0.05)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{ color: '#10b981', display: 'flex', alignItems: 'center' }}><Check size={18} /></div>
                  <h4 style={{ margin: 0, color: '#10b981', fontSize: '0.82rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Pasaje Verificado
                  </h4>
                </div>
                {ticketInfo.historial_encuestas && ticketInfo.historial_encuestas.total > 0 && (
                  <span style={{ 
                    padding: '0.25rem 0.55rem', 
                    borderRadius: '0.5rem', 
                    fontSize: '0.68rem', 
                    fontWeight: 800, 
                    background: '#10b981', 
                    color: 'white', 
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    boxShadow: '0 2px 6px rgba(16, 185, 129, 0.2)'
                  }}>
                    Cliente Frecuente
                  </span>
                )}
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.5rem', borderBottom: isDarkMode ? '1px dashed rgba(255,255,255,0.06)' : '1px dashed #e2e8f0' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Pasajero:</span>
                  {(ticketInfo.nombre_pasajero && ticketInfo.nombre_pasajero !== 'N/A' && ticketInfo.nombre_pasajero.trim() !== '') ? (
                    <span style={{ fontWeight: 800 }}>{ticketInfo.nombre_pasajero}</span>
                  ) : (
                    <input 
                      type="text"
                      name="nombre_pasajero"
                      value={formData.nombre_pasajero}
                      onChange={handleChange}
                      placeholder="Agregar manualmente..."
                      style={{
                        padding: '0.35rem 0.60rem',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        background: isDarkMode ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.85)',
                        border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1',
                        borderRadius: '0.5rem',
                        color: 'var(--text-primary)',
                        textAlign: 'right',
                        width: '180px',
                        outline: 'none',
                        transition: 'all 0.2s'
                      }}
                    />
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.5rem', borderBottom: isDarkMode ? '1px dashed rgba(255,255,255,0.06)' : '1px dashed #e2e8f0' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Teléfono:</span>
                  {(ticketInfo.telefono && ticketInfo.telefono !== 'N/A' && ticketInfo.telefono.trim() !== '') ? (
                    <span style={{ fontWeight: 800 }}>{ticketInfo.telefono}</span>
                  ) : (
                    <input 
                      type="text"
                      name="telefono_pasajero"
                      value={formData.telefono_pasajero}
                      onChange={handleChange}
                      placeholder="Agregar manualmente..."
                      style={{
                        padding: '0.35rem 0.60rem',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        background: isDarkMode ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.85)',
                        border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1',
                        borderRadius: '0.5rem',
                        color: 'var(--text-primary)',
                        textAlign: 'right',
                        width: '180px',
                        outline: 'none',
                        transition: 'all 0.2s'
                      }}
                    />
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: isDarkMode ? '1px dashed rgba(255,255,255,0.06)' : '1px dashed #e2e8f0' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Máquina / Bus:</span>
                  <span style={{ fontWeight: 800 }}>{ticketInfo.bus || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: isDarkMode ? '1px dashed rgba(255,255,255,0.06)' : '1px dashed #e2e8f0' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Asiento:</span>
                  <span style={{ fontWeight: 800 }}>{ticketInfo.asiento || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: isDarkMode ? '1px dashed rgba(255,255,255,0.06)' : '1px dashed #e2e8f0' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Ruta:</span>
                  <span style={{ fontWeight: 800, fontSize: '0.75rem', textAlign: 'right', maxWidth: '180px' }}>{ticketInfo.ruta || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Fecha Viaje:</span>
                  <span style={{ fontWeight: 800 }}>{ticketInfo.fecha_salida || 'N/A'}</span>
                </div>
              </div>
            </div>
          ) : (
            <div 
              className="premium-card" 
              style={{ 
                padding: '1.5rem', 
                borderRadius: '1.25rem',
                background: isDarkMode ? 'rgba(239, 68, 68, 0.05)' : '#fef2f2', 
                border: '1px solid rgba(239, 68, 68, 0.15)', 
                display: 'flex', 
                alignItems: 'flex-start', 
                gap: '0.75rem' 
              }}
            >
              <div style={{ color: '#ef4444', marginTop: '0.15rem' }}><ShieldAlert size={18} /></div>
              <div>
                <h4 style={{ margin: '0 0 0.25rem', color: '#ef4444', fontSize: '0.82rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Requerido
                </h4>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Debe buscar un ID de pasaje válido de Narbus y verificar el viaje antes de guardar la encuesta.
                </p>
              </div>
            </div>
          )}

          {/* Alerta de Fatiga / Historial de Encuestas (Búsqueda por teléfono) */}
          {ticketInfo && ticketInfo.historial_encuestas && ticketInfo.historial_encuestas.total > 0 && (
            <div className="premium-card animate-slide-up" style={{ 
              padding: '1.75rem', 
              background: isDarkMode ? 'rgba(245, 158, 11, 0.06)' : '#fffbeb', 
              border: isDarkMode ? '1px solid rgba(245, 158, 11, 0.25)' : '1px solid rgba(245, 158, 11, 0.2)',
              borderRadius: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ color: '#d97706', display: 'flex' }}><ShieldAlert size={18} /></div>
                <h4 style={{ margin: 0, color: '#d97706', fontSize: '0.82rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Prevención de Fatiga
                </h4>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Este número de teléfono ya registra encuestas en el sistema. Evalúe con cuidado si es prudente realizar un nuevo contacto:
              </p>
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '0.45rem', 
                fontSize: '0.78rem', 
                color: 'var(--text-primary)', 
                background: isDarkMode ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.7)', 
                padding: '0.85rem', 
                borderRadius: '0.75rem',
                border: isDarkMode ? '1px solid rgba(255,255,255,0.02)' : '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Encuestas Totales:</span>
                  <span style={{ fontWeight: 800 }}>{ticketInfo.historial_encuestas.total}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: isDarkMode ? '1px solid rgba(255,255,255,0.06)' : '1px solid #e2e8f0', paddingTop: '0.45rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Últimos 30 días:</span>
                  <span style={{ fontWeight: 800, color: ticketInfo.historial_encuestas.ultimos_30_dias > 0 ? '#ef4444' : 'inherit' }}>{ticketInfo.historial_encuestas.ultimos_30_dias}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Últimos 60 días:</span>
                  <span style={{ fontWeight: 800 }}>{ticketInfo.historial_encuestas.ultimos_60_dias}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Últimos 90 días:</span>
                  <span style={{ fontWeight: 800 }}>{ticketInfo.historial_encuestas.ultimos_90_dias}</span>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.72rem', color: '#d97706', fontWeight: 600, textAlign: 'center', lineHeight: 1.3 }}>
                * La decisión final de contactar o no al cliente recae en el operador.
              </p>
            </div>
          )}

          {/* PANEL DE CONTROL */}
          <div 
            className="premium-card" 
            style={{ 
              padding: '1.75rem', 
              borderRadius: '1.25rem',
              background: isDarkMode ? 'rgba(15, 23, 42, 0.45)' : '#ffffff',
              boxShadow: isDarkMode ? '0 10px 30px rgba(0, 0, 0, 0.2)' : '0 10px 30px rgba(15, 23, 42, 0.02)',
              border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid rgba(226, 232, 240, 0.8)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.5rem'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 900, letterSpacing: '0.03em' }}>
                PANEL DE CONTROL
              </h3>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                PROGRESO DEL REGISTRO
              </span>
            </div>

            {/* Checklist Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* 1. Pasaje Vinculado */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: '0.85rem',
                background: isDarkMode ? 'rgba(15, 23, 42, 0.3)' : '#f8fafc',
                border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.04)' : '1px solid #f1f5f9'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Check 
                    size={16} 
                    style={{ 
                      color: ticketInfo ? '#10b981' : (isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1'),
                      strokeWidth: 3
                    }} 
                  />
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    1. Pasaje Vinculado
                  </span>
                </div>
                <span style={{ 
                  fontWeight: 900, 
                  fontSize: '0.75rem', 
                  color: ticketInfo ? '#10b981' : '#ef4444',
                  letterSpacing: '0.02em'
                }}>
                  {ticketInfo ? 'COMPLETADA' : 'PENDIENTE'}
                </span>
              </div>

              {/* 2. Estado Seleccionado */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: '0.85rem',
                background: isDarkMode ? 'rgba(15, 23, 42, 0.3)' : '#f8fafc',
                border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.04)' : '1px solid #f1f5f9'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Check 
                    size={16} 
                    style={{ 
                      color: '#10b981',
                      strokeWidth: 3
                    }} 
                  />
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    2. Estado Seleccionado
                  </span>
                </div>
                <span style={{ 
                  fontWeight: 900, 
                  fontSize: '0.75rem', 
                  color: formData.estado === 'COMPLETADA' ? '#10b981' : 
                         formData.estado === 'NO_CONTESTA' ? (isDarkMode ? '#94a3b8' : '#64748b') :
                         formData.estado === 'NO_DESEA' ? '#ef4444' :
                         formData.estado === 'YA_CONTACTADO' ? '#6366f1' : '#f59e0b',
                  letterSpacing: '0.02em'
                }}>
                  {formData.estado === 'COMPLETADA' ? 'COMPLETADA' : 
                   formData.estado === 'NO_CONTESTA' ? 'NO CONTESTA' :
                   formData.estado === 'NO_DESEA' ? 'NO DESEA' :
                   formData.estado === 'YA_CONTACTADO' ? 'CONTACTADO' : 'RELLAMAR'}
                </span>
              </div>

              {/* 3. Cuestionario */}
              {(() => {
                const quest = getQuestionnaireStatus();
                return (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.85rem 1rem',
                    borderRadius: '0.85rem',
                    background: isDarkMode ? 'rgba(15, 23, 42, 0.3)' : '#f8fafc',
                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.04)' : '1px solid #f1f5f9'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <Check 
                        size={16} 
                        style={{ 
                          color: quest.text === 'COMPLETADA' || quest.text === 'NO REQUERIDO' ? '#10b981' : (isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1'),
                          strokeWidth: 3
                        }} 
                      />
                      <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                        3. Cuestionario
                      </span>
                    </div>
                    <span style={{ 
                      fontWeight: 900, 
                      fontSize: '0.75rem', 
                      color: quest.color,
                      letterSpacing: '0.02em'
                    }}>
                      {quest.text}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* Metadata Box */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              padding: '1rem 1.25rem',
              borderRadius: '0.85rem',
              background: isDarkMode ? 'rgba(0, 0, 0, 0.2)' : '#f1f5f9',
              border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.02)' : '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Tipo Registro:</span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 800 }}>Manual / Backoffice</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Fecha Ingreso:</span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 800 }}>{getFormattedDate()}</span>
              </div>
            </div>

            {/* Save Button */}
            <button 
              onClick={handleSave}
              disabled={saving || !ticketInfo}
              style={{ 
                width: '100%', 
                padding: '0.9rem 1.5rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '0.65rem', 
                fontSize: '0.95rem',
                fontWeight: 800,
                background: (saving || !ticketInfo)
                  ? (isDarkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0')
                  : 'linear-gradient(135deg, #3b82f6 0%, #005ea4 100%)',
                color: (saving || !ticketInfo) ? 'var(--text-secondary)' : '#ffffff',
                border: 'none',
                borderRadius: '0.85rem',
                boxShadow: (saving || !ticketInfo) ? 'none' : '0 4px 14px rgba(59, 130, 246, 0.3)',
                cursor: (saving || !ticketInfo) ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                opacity: (saving || !ticketInfo) ? 0.6 : 1,
                transform: 'translateY(0)'
              }}
              onMouseEnter={(e) => {
                if (!saving && ticketInfo) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                if (!saving && ticketInfo) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(59, 130, 246, 0.3)';
                }
              }}
            >
              {saving ? (
                <div className="animate-spin" style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }}></div>
              ) : (
                <><Save size={20} /> {isEditMode ? 'Guardar Cambios' : 'Guardar Encuesta'}</>
              )}
            </button>
            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.45 }}>
              Al guardar, las opiniones se almacenarán en la base de datos y serás redirigido al listado general.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EncuestaManual;
