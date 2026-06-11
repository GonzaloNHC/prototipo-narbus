import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Star, MessageCircle, Clock, Compass, Award, 
  User, Check, Route, RefreshCw, ShieldAlert, FileText, ClipboardList, Edit2, Trash2,
  PhoneOff, XCircle, UserCheck
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import { getEncuestaById, searchTicket, deleteEncuesta, updateEncuesta } from '../services/feedbackService';
import PageTitle from '../../../components/ui/PageTitle';

const SectionCard = ({ title, icon: Icon, children, isDarkMode }) => (
  <div className="premium-card animate-slide-up" style={{ padding: '2rem', marginBottom: '2rem' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
      <div style={{ color: 'var(--brand-primary)' }}><Icon size={24} /></div>
      <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 900 }}>{title}</h3>
    </div>
    {children}
  </div>
);

// Fila informativa
const InfoRow = ({ label, value, isBold }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid var(--border-color)' }}>
    <span style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.9rem' }}>{label}</span>
    <span style={{ color: 'var(--text-primary)', fontWeight: isBold ? 800 : 500, fontSize: '0.9rem' }}>{value || 'N/A'}</span>
  </div>
);

// Estrellas fijas de lectura
const ReadOnlyStars = ({ label, rating, isDarkMode }) => {
  const currentVal = Number(rating) || 0;
  
  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'space-between', 
      alignItems: 'center', 
      padding: '1rem', 
      background: isDarkMode ? 'rgba(255,255,255,0.02)' : '#f9fafb',
      borderRadius: '0.75rem',
      border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid #f3f4f6'
    }}>
      <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{label}</span>
      <div style={{ display: 'flex', gap: '0.25rem' }}>
        {[1, 2, 3, 4, 5].map((star) => {
          const isFull = currentVal >= star;
          const isHalf = currentVal === star - 0.5;

          return (
            <div
              key={star}
              style={{ 
                position: 'relative',
                display: 'inline-block',
                width: '20px',
                height: '20px'
              }}
            >
              {isFull ? (
                <Star size={20} color="#fbbf24" fill="#fbbf24" />
              ) : (
                <>
                  <Star size={20} color="#9ca3af" fill="none" />
                  {isHalf && (
                    <div style={{ 
                      position: 'absolute', 
                      top: 0, 
                      left: 0, 
                      width: '10px', 
                      overflow: 'hidden', 
                      pointerEvents: 'none' 
                    }}>
                      <Star size={20} color="#fbbf24" fill="#fbbf24" />
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const EncuestaDetalle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  
  const [encuesta, setEncuesta] = useState(null);
  const [ticketInfo, setTicketInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleSyncTicketData = async () => {
    if (!encuesta || !encuesta.id_pasaje) return;
    setSyncing(true);
    try {
      // 1. Consultar el pasaje en tiempo real en la base de datos de boletos
      const freshTicketData = await searchTicket(encuesta.id_pasaje);
      setTicketInfo(freshTicketData);

      // 2. Limpiar y estructurar valores
      const cleanValue = (val) => {
        if (!val || val === 'N/A' || val.trim() === '') return '';
        return val.trim();
      };
      
      const updatedBus = cleanValue(freshTicketData.bus);
      const updatedConductor1 = cleanValue(freshTicketData.conductor1);
      const updatedConductor2 = cleanValue(freshTicketData.conductor2);
      const updatedAuxiliar = cleanValue(freshTicketData.auxiliar);

      // 3. Generar el payload con los campos de la encuesta existentes y los nuevos datos de viaje
      const payload = {
        estado: encuesta.estado,
        fecha_rellamada: encuesta.fecha_rellamada,
        origen_viaje: encuesta.origen_viaje,
        historial_pasajero: encuesta.historial_pasajero,
        experiencia_comentario: encuesta.experiencia_comentario,
        transporte_anterior: encuesta.transporte_anterior,
        transporte_anterior_comentario: encuesta.transporte_anterior_comentario,
        evaluacion_horario_salida: encuesta.evaluacion_horario_salida,
        sugerencia_horario_salida: encuesta.sugerencia_horario_salida,
        evaluacion_horario_llegada: encuesta.evaluacion_horario_llegada,
        sugerencia_horario_llegada: encuesta.sugerencia_horario_llegada,
        calificacion_limpieza: encuesta.calificacion_limpieza,
        calificacion_climatizacion: encuesta.calificacion_climatizacion,
        calificacion_conduccion: encuesta.calificacion_conduccion,
        calificacion_atencion: encuesta.calificacion_atencion,
        calificacion_calidad_general: encuesta.calificacion_calidad_general,
        
        nombre_pasajero: encuesta.nombre_pasajero || freshTicketData.nombre_pasajero || null,
        telefono_pasajero: encuesta.telefono_pasajero || freshTicketData.telefono || null,
        
        id_pasaje: String(encuesta.id_pasaje),
        bus: updatedBus || cleanValue(encuesta.bus) || null,
        conductor1: updatedConductor1 || cleanValue(encuesta.conductor1) || null,
        conductor2: updatedConductor2 || cleanValue(encuesta.conductor2) || null,
        auxiliar: updatedAuxiliar || cleanValue(encuesta.auxiliar) || null
      };

      // 4. Actualizar en la base de datos a través del servicio
      const updatedSurvey = await updateEncuesta(encuesta.id, payload);
      
      // 5. Actualizar el estado local para reflejar los cambios en pantalla
      setEncuesta(updatedSurvey);
      alert('¡Datos de tripulación y bus sincronizados y actualizados con éxito!');
    } catch (err) {
      console.error('Error syncing ticket data:', err);
      alert('Ocurrió un error al intentar sincronizar los datos de viaje. Verifique su conexión o intente nuevamente.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteClick = () => {
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteEncuesta(encuesta.id);
      alert('¡Encuesta eliminada permanentemente con éxito!');
      navigate('/feedback/encuestas');
    } catch (err) {
      console.error('Error deleting survey:', err);
      alert('Ocurrió un error al intentar eliminar la encuesta.');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    fetchDetailData();
  }, [id]);

  const fetchDetailData = async () => {
    setLoading(true);
    setError(false);
    try {
      // 1. Obtener la encuesta por su ID
      const surveyData = await getEncuestaById(id);
      setEncuesta(surveyData);

      // 2. Si tiene pasaje asociado, obtener detalles de viaje
      if (surveyData && surveyData.id_pasaje) {
        try {
          const ticketData = await searchTicket(surveyData.id_pasaje);
          setTicketInfo(ticketData);
        } catch (tErr) {
          console.warn('No se pudieron obtener detalles del viaje de raw:', tErr);
        }
      }
    } catch (err) {
      console.error('Error fetching detail data:', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '4rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '1rem', color: 'var(--text-secondary)' }}>
        <RefreshCw size={36} className="animate-spin" color="var(--brand-primary)" />
        <span style={{ fontWeight: 700 }}>Cargando expediente de la encuesta...</span>
      </div>
    );
  }

  if (error || !encuesta) {
    return (
      <div style={{ padding: '4rem', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
        <div style={{ color: '#ef4444', marginBottom: '1.5rem' }}><ShieldAlert size={48} /></div>
        <h2 style={{ fontWeight: 900, color: 'var(--text-primary)' }}>Expediente no encontrado</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '1rem 0 2rem' }}>
          Ocurrió un error al intentar consultar los detalles de la encuesta solicitada. Es posible que el registro ya no exista.
        </p>
        <button 
          onClick={() => navigate('/feedback/encuestas')}
          style={{ 
            padding: '0.75rem 1.5rem', 
            borderRadius: '0.75rem', 
            background: 'var(--brand-primary)', 
            color: 'white', 
            border: 'none', 
            fontWeight: 700 
          }}
        >
          Volver al Historial
        </button>
      </div>
    );
  }

  return (
    <>
      <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* Header Ficha */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <button 
            onClick={() => navigate('/feedback/encuestas')}
            className="icon-button"
            style={{ padding: '0.75rem' }}
          >
            <ArrowLeft size={20} />
          </button>
          <PageTitle icon={ClipboardList} title={`Expediente de Encuesta #${encuesta.id}`} subtitle="Ficha detallada con las respuestas y valoraciones ingresadas por el pasajero." color="#3b82f6" />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2.5rem' }}>
        
        {/* Desglose Central */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          
          {/* Badge de Estado del Contacto */}
          {encuesta.estado && (
            <div className="premium-card animate-slide-up" style={{ 
              padding: '1.25rem 2rem', 
              marginBottom: '2rem',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              background: encuesta.estado === 'COMPLETADA' 
                ? (isDarkMode ? 'rgba(16, 185, 129, 0.08)' : '#f0fdf4')
                : encuesta.estado === 'RELLAMAR'
                  ? (isDarkMode ? 'rgba(245, 158, 11, 0.08)' : '#fffbeb')
                  : encuesta.estado === 'NO_DESEA'
                    ? (isDarkMode ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2')
                    : encuesta.estado === 'YA_CONTACTADO'
                      ? (isDarkMode ? 'rgba(99, 102, 241, 0.08)' : '#f5f3ff')
                      : (isDarkMode ? 'rgba(107, 114, 128, 0.08)' : '#f9fafb'),
              border: encuesta.estado === 'COMPLETADA'
                ? '1px solid rgba(16, 185, 129, 0.2)'
                : encuesta.estado === 'RELLAMAR'
                  ? '1px solid rgba(245, 158, 11, 0.2)'
                  : encuesta.estado === 'NO_DESEA'
                    ? '1px solid rgba(239, 68, 68, 0.2)'
                    : encuesta.estado === 'YA_CONTACTADO'
                      ? '1px solid rgba(99, 102, 241, 0.2)'
                      : '1px solid rgba(107, 114, 128, 0.2)',
              borderRadius: '0.75rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ 
                  color: encuesta.estado === 'COMPLETADA' 
                    ? '#10b981' 
                    : encuesta.estado === 'RELLAMAR' 
                      ? '#f59e0b' 
                      : encuesta.estado === 'NO_DESEA'
                        ? '#ef4444'
                        : encuesta.estado === 'YA_CONTACTADO'
                          ? '#6366f1'
                          : '#6b7280'
                }}>
                  {encuesta.estado === 'COMPLETADA' 
                    ? <Check size={20} /> 
                    : encuesta.estado === 'RELLAMAR' 
                      ? <Clock size={20} /> 
                      : encuesta.estado === 'NO_DESEA'
                        ? <XCircle size={20} />
                        : encuesta.estado === 'YA_CONTACTADO'
                          ? <UserCheck size={20} />
                          : <PhoneOff size={20} />}
                </div>
                <div>
                  <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 800 }}>
                    Estado del Contacto: {
                      encuesta.estado === 'COMPLETADA' 
                        ? 'Encuesta Completada' 
                        : encuesta.estado === 'RELLAMAR' 
                          ? 'Llamar más Tarde' 
                          : encuesta.estado === 'NO_DESEA'
                            ? 'No desea participar'
                            : encuesta.estado === 'YA_CONTACTADO'
                              ? 'Ya Contactado'
                              : 'No Contesta'
                    }
                  </h4>
                  <p style={{ margin: '0.15rem 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    {encuesta.estado === 'COMPLETADA' 
                      ? 'El pasajero contestó y evaluó el servicio a bordo.'
                      : encuesta.estado === 'RELLAMAR'
                        ? `Se agendó rellamada para el ${encuesta.fecha_rellamada ? new Date(encuesta.fecha_rellamada).toLocaleString('es-CL') : 'momento indicado'}.`
                        : encuesta.estado === 'NO_DESEA'
                          ? 'El pasajero atendió la llamada pero rechazó participar.'
                          : encuesta.estado === 'YA_CONTACTADO'
                            ? 'El pasajero ya fue contactado anteriormente. Se registró este estado para evitar molestarlo con llamadas adicionales, manteniendo un registro de contacto en el sistema.'
                            : 'El pasajero no respondió la llamada.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {(encuesta.estado === 'COMPLETADA' || !encuesta.estado) ? (
            <>
              {/* I. Datos de Origen y Hábitos */}
              <SectionCard title="I. Hábitos y Trayectos de Viaje" icon={Compass} isDarkMode={isDarkMode}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <InfoRow 
                    label="Origen del Viaje declarado" 
                    value={(encuesta.origen_viaje || '').replace(/_/g, ' ')} 
                    isBold={true}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                    {/* Bloque Historial de Viajero (Pregunta 2) */}
                    <div style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      gap: '0.75rem', 
                      padding: '1.25rem', 
                      background: isDarkMode ? 'rgba(255,255,255,0.02)' : '#f9fafb', 
                      borderRadius: '0.75rem', 
                      border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f3f4f6' 
                    }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                        2. Historial de Viajero
                      </span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {encuesta.historial_pasajero === 'PRIMER_VIAJE' ? 'Es su primer viaje con la empresa' : 'Ya ha viajado antes con Nar Bus'}
                      </span>
                      {encuesta.experiencia_comentario && (
                        <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: isDarkMode ? '1px dashed rgba(255,255,255,0.1)' : '1px dashed #e5e7eb' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Comentario sobre Experiencia:</span>
                          <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                            {encuesta.experiencia_comentario}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Bloque Transporte Anterior Habitual (Pregunta 3) */}
                    <div style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      gap: '0.75rem', 
                      padding: '1.25rem', 
                      background: isDarkMode ? 'rgba(255,255,255,0.02)' : '#f9fafb', 
                      borderRadius: '0.75rem', 
                      border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f3f4f6' 
                    }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                        3. Transporte Anterior Habitual
                      </span>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {encuesta.transporte_anterior === 'OTRA_EMPRESA' ? 'Otra empresa de buses' : 'Otro terminal de buses'}
                      </span>
                      {encuesta.transporte_anterior_comentario && (
                        <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: isDarkMode ? '1px dashed rgba(255,255,255,0.1)' : '1px dashed #e5e7eb' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Comentario de Transporte Anterior:</span>
                          <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                            {encuesta.transporte_anterior_comentario}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </SectionCard>

              {/* II. Evaluación de Horarios */}
              <SectionCard title="II. Evaluación de Horarios" icon={Clock} isDarkMode={isDarkMode}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <InfoRow 
                    label="Respecto al Horario de Salida" 
                    value={(encuesta.evaluacion_horario_salida || '').replace(/_/g, ' ')} 
                    isBold={encuesta.evaluacion_horario_salida === 'NO_ME_ACOMODA'}
                  />
                  {encuesta.sugerencia_horario_salida && (
                    <div style={{ padding: '0.75rem 1rem', background: 'rgba(245, 158, 11, 0.05)', borderRadius: '0.5rem', margin: '0.5rem 0 1rem', borderLeft: '3px solid #f59e0b' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase' }}>Sugerencia de Horario (Salida)</span>
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-primary)' }}>{encuesta.sugerencia_horario_salida}</p>
                    </div>
                  )}

                  <InfoRow 
                    label="Respecto al Horario de Llegada" 
                    value={(encuesta.evaluacion_horario_llegada || '').replace(/_/g, ' ')} 
                    isBold={encuesta.evaluacion_horario_llegada === 'NO_ME_ACOMODA'}
                  />
                  {encuesta.sugerencia_horario_llegada && (
                    <div style={{ padding: '0.75rem 1rem', background: 'rgba(245, 158, 11, 0.05)', borderRadius: '0.5rem', margin: '0.5rem 0 0.5rem', borderLeft: '3px solid #f59e0b' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase' }}>Sugerencia de Horario (Llegada)</span>
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-primary)' }}>{encuesta.sugerencia_horario_llegada}</p>
                    </div>
                  )}
                </div>
              </SectionCard>

              {/* III. Calificaciones de la Experiencia a Bordo */}
              <SectionCard title="III. Calificaciones de la Experiencia a Bordo" icon={Award} isDarkMode={isDarkMode}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <ReadOnlyStars 
                    label="Limpieza y Sanitización (Bus y Baños)" 
                    rating={encuesta.calificacion_limpieza} 
                    isDarkMode={isDarkMode} 
                  />
                  <ReadOnlyStars 
                    label="Climatización / Calefacción (Temperatura)" 
                    rating={encuesta.calificacion_climatizacion} 
                    isDarkMode={isDarkMode} 
                  />
                  <ReadOnlyStars 
                    label="Conducción (Seguridad y Suavidad)" 
                    rating={encuesta.calificacion_conduccion} 
                    isDarkMode={isDarkMode} 
                  />
                  <ReadOnlyStars 
                    label="Atención de la Tripulación (Trato del Personal)" 
                    rating={encuesta.calificacion_atencion} 
                    isDarkMode={isDarkMode} 
                  />
                  <ReadOnlyStars 
                    label="Calidad General del Servicio (Evaluación Global)" 
                    rating={encuesta.calificacion_calidad_general} 
                    isDarkMode={isDarkMode} 
                  />
                </div>
              </SectionCard>
            </>
          ) : (
            <div className="premium-card animate-slide-up" style={{ 
              padding: '3rem 2rem', 
              textAlign: 'center', 
              border: isDarkMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e5e7eb',
              background: isDarkMode ? 'rgba(255, 255, 255, 0.01)' : '#f9fafb',
              borderRadius: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1.25rem',
              marginBottom: '2rem'
            }}>
              <div style={{ 
                color: encuesta.estado === 'NO_CONTESTA' ? '#6b7280' : (encuesta.estado === 'NO_DESEA' ? '#ef4444' : (encuesta.estado === 'YA_CONTACTADO' ? '#6366f1' : '#f59e0b')),
                background: encuesta.estado === 'NO_CONTESTA' ? 'rgba(107, 114, 128, 0.1)' : (encuesta.estado === 'NO_DESEA' ? 'rgba(239, 68, 68, 0.1)' : (encuesta.estado === 'YA_CONTACTADO' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(245, 158, 11, 0.1)')),
                padding: '1.5rem',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {encuesta.estado === 'NO_CONTESTA' ? <PhoneOff size={48} /> : encuesta.estado === 'NO_DESEA' ? <XCircle size={48} /> : encuesta.estado === 'YA_CONTACTADO' ? <UserCheck size={48} /> : <Clock size={48} />}
              </div>
              <div>
                <h3 style={{ color: 'var(--text-primary)', margin: '0 0 0.5rem', fontWeight: 900, fontSize: '1.3rem' }}>
                  {encuesta.estado === 'NO_CONTESTA' ? 'Contacto Fallido (No Contesta)' : encuesta.estado === 'NO_DESEA' ? 'Pasajero Rechaza Participar' : encuesta.estado === 'YA_CONTACTADO' ? 'Cliente Ya Contactado' : 'Contacto Programado para Rellamada'}
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '500px', margin: '0 auto', lineHeight: 1.6 }}>
                  {encuesta.estado === 'NO_CONTESTA' 
                    ? 'No se registran respuestas de satisfacción debido a que el contacto telefónico no pudo concretarse. El caso queda cerrado con fines estadísticos.'
                    : encuesta.estado === 'NO_DESEA'
                    ? 'El pasajero atendió la llamada pero manifestó explícitamente que no desea participar en la encuesta de satisfacción. El caso queda cerrado de forma definitiva.'
                    : encuesta.estado === 'YA_CONTACTADO'
                    ? 'El pasajero ya fue contactado anteriormente. Se registró este estado para evitar molestarlo con llamadas adicionales, manteniendo un registro de contacto en el sistema.'
                    : `Este caso de encuesta se encuentra pendiente. La llamada para recopilar las calificaciones se ha programado para el día ${encuesta.fecha_rellamada ? new Date(encuesta.fecha_rellamada).toLocaleString('es-CL') : 'indicado'}.`}
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Sidebar de Auditoría de Viaje */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Ficha del Pasaje de raw */}
          <div className="premium-card" style={{ padding: '1.5rem', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ color: 'var(--brand-primary)' }}><FileText size={18} /></div>
                <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase' }}>
                  Pasaje Vinculado
                </h4>
              </div>
              {encuesta.id_pasaje && (
                <button
                  onClick={handleSyncTicketData}
                  disabled={syncing}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--brand-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '0.25rem 0.5rem',
                    borderRadius: '0.55rem',
                    transition: 'all 0.2s',
                    opacity: syncing ? 0.6 : 1
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = isDarkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'none';
                  }}
                  title="Sincronizar y actualizar datos del viaje desde el sistema de pasajes"
                >
                  <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
                  Sincronizar
                </button>
              )}
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>ID / Número Boleto</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                #{encuesta.id_pasaje}
              </span>
            </div>

            {ticketInfo ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Pasajero:</span>
                  <span style={{ fontWeight: 700 }}>{encuesta.nombre_pasajero || ticketInfo.nombre_pasajero || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Teléfono:</span>
                  <span style={{ fontWeight: 700 }}>{encuesta.telefono_pasajero || ticketInfo.telefono || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Máquina / Bus:</span>
                  <span style={{ fontWeight: 700 }}>{encuesta.bus || ticketInfo.bus || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Asiento:</span>
                  <span style={{ fontWeight: 700 }}>{ticketInfo.asiento || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Ruta Viaje:</span>
                  <span style={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right', maxWidth: '170px' }}>{ticketInfo.ruta || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Chofer 1:</span>
                  <span style={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right' }}>{encuesta.conductor1 || ticketInfo.conductor1 || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Chofer 2:</span>
                  <span style={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right' }}>{encuesta.conductor2 || ticketInfo.conductor2 || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Asistente / Auxiliar:</span>
                  <span style={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right' }}>{encuesta.auxiliar || ticketInfo.auxiliar || 'N/A'}</span>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Pasajero:</span>
                  <span style={{ fontWeight: 700 }}>{encuesta.nombre_pasajero || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Teléfono:</span>
                  <span style={{ fontWeight: 700 }}>{encuesta.telefono_pasajero || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Máquina / Bus:</span>
                  <span style={{ fontWeight: 700 }}>{encuesta.bus || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Chofer 1:</span>
                  <span style={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right' }}>{encuesta.conductor1 || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px dashed var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Chofer 2:</span>
                  <span style={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right' }}>{encuesta.conductor2 || 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Asistente / Auxiliar:</span>
                  <span style={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right' }}>{encuesta.auxiliar || 'N/A'}</span>
                </div>
                <div style={{ padding: '0.75rem', marginTop: '0.5rem', background: isDarkMode ? 'rgba(255,255,255,0.01)' : '#f9fafb', borderRadius: '0.5rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  No se pudieron recuperar datos en tiempo real de raw.pasajes.
                </div>
              </div>
            )}
          </div>

          {/* Metadatos de Registro */}
          <div className="premium-card" style={{ padding: '1.5rem' }}>
            <h4 style={{ margin: '0 0 1.25rem', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase' }}>
              Metadatos del Caso
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Fecha Ingreso:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {new Date(encuesta.creado_en).toLocaleDateString('es-CL')}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Hora Ingreso:</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {new Date(encuesta.creado_en).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
              <button 
                onClick={() => navigate(`/feedback/encuestas/editar/${encuesta.id}`)}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  borderRadius: '0.75rem', 
                  background: isDarkMode ? 'rgba(245, 158, 11, 0.15)' : '#fef3c7',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: '#d97706', 
                  fontWeight: 700, 
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '0.5rem',
                  transition: 'all 0.2s',
                  marginTop: '1.5rem'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#d97706';
                  e.currentTarget.style.color = '#fff';
                  e.currentTarget.style.borderColor = '#d97706';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isDarkMode ? 'rgba(245, 158, 11, 0.15)' : '#fef3c7';
                  e.currentTarget.style.color = '#d97706';
                  e.currentTarget.style.borderColor = 'rgba(245, 158, 11, 0.3)';
                }}
              >
                <Edit2 size={16} /> Editar Encuesta
              </button>

              <button 
                onClick={handleDeleteClick}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  borderRadius: '0.75rem', 
                  background: isDarkMode ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#dc2626', 
                  fontWeight: 700, 
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '0.5rem',
                  transition: 'all 0.2s',
                  marginTop: '0.75rem'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#dc2626';
                  e.currentTarget.style.color = '#fff';
                  e.currentTarget.style.borderColor = '#dc2626';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isDarkMode ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2';
                  e.currentTarget.style.color = '#dc2626';
                  e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                }}
              >
                <Trash2 size={16} /> Eliminar Encuesta
              </button>

              <button 
                onClick={() => navigate('/feedback/encuestas')}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  borderRadius: '0.75rem', 
                  background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff',
                  border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid var(--border-color)',
                  color: 'var(--text-primary)', 
                  fontWeight: 700, 
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '0.5rem',
                  transition: 'all 0.2s',
                  marginTop: '0.75rem'
                }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--brand-primary)';
                e.currentTarget.style.color = 'white';
                e.currentTarget.style.borderColor = 'var(--brand-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff';
                e.currentTarget.style.color = 'var(--text-primary)';
                e.currentTarget.style.borderColor = isDarkMode ? 'rgba(255,255,255,0.1)' : 'var(--border-color)';
              }}
            >
              <ClipboardList size={16} /> Volver al Historial
            </button>
          </div>

        </div>

      </div>
    </div>

    {/* Modal Premium de Confirmación de Borrado */}
    {deleteModalOpen && (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        animation: 'fadeIn 0.2s ease-out'
      }}>
        <div className="premium-card animate-scale-up" style={{
          width: '450px',
          padding: '2.5rem',
          textAlign: 'center',
          background: isDarkMode ? 'var(--card-background-dark)' : '#ffffff',
          border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e5e7eb',
          borderRadius: '1.25rem',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: isDarkMode ? 'rgba(239, 68, 68, 0.1)' : '#fee2e2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ef4444',
            margin: '0 auto 1.5rem',
            border: '1px solid rgba(239, 68, 68, 0.2)'
          }}>
            <Trash2 size={32} />
          </div>
          
          <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.35rem', fontWeight: 900, color: 'var(--text-primary)' }}>
            ¿Eliminar Encuesta?
          </h3>
          <p style={{ margin: '0 0 2rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Esta acción eliminará de forma **permanente** esta encuesta de opinión de la base de datos Neon. Esta operación no se puede deshacer.
          </p>
          
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button
              onClick={() => {
                setDeleteModalOpen(false);
              }}
              disabled={deleting}
              style={{
                flex: 1,
                padding: '0.75rem',
                borderRadius: '0.75rem',
                background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f3f4f6',
                border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #d1d5db',
                color: 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#e5e7eb'}
              onMouseLeave={(e) => e.currentTarget.style.background = isDarkMode ? 'rgba(255, 255, 255, 0.05)' : '#f3f4f6'}
            >
              Cancelar
            </button>
            
            <button
              onClick={confirmDelete}
              disabled={deleting}
              style={{
                flex: 1,
                padding: '0.75rem',
                borderRadius: '0.75rem',
                background: '#ef4444',
                border: 'none',
                color: '#white',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: deleting ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#dc2626'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#ef4444'}
            >
              {deleting ? (
                <div className="animate-spin" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }}></div>
              ) : (
                'Eliminar Físicamente'
              )}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export default EncuestaDetalle;
