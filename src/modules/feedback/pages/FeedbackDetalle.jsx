import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, User, MapPin, Bus, Phone, Calendar, 
  Clock, Star, MessageSquare, CheckCircle, Save,
  ShieldCheck, AlertCircle, Info, Hash, UserCheck, ThumbsUp
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';

const FeedbackDetalle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState(null);
  const [observacion, setObservacion] = useState('');
  const [contactado, setContactado] = useState(false);
  const [clasificacionGestion, setClasificacionGestion] = useState('No asignado');
  const [reevaluacionSolicitada, setReevaluacionSolicitada] = useState(false);
  
  const [isEditingRatings, setIsEditingRatings] = useState(false);
  const [editedRatings, setEditedRatings] = useState({ puntualidad: 0, servicio: 0, calidad: 0, limpieza: 0 });
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [isReevaluating, setIsReevaluating] = useState(false);

  useEffect(() => {
    const fetchDetalle = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${API_URL}/api/v1/feedback/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setData(res.data);
        setObservacion(res.data.observaciones || '');
        setContactado(res.data.contactado || false);
        setClasificacionGestion(res.data.clasificacion_gestion || 'No asignado');
        setReevaluacionSolicitada(res.data.reevaluacion_solicitada || false);
        setEditedRatings({
          puntualidad: res.data.puntualidad || 0,
          servicio: res.data.servicio || 0,
          calidad: res.data.calidad || 0,
          limpieza: res.data.limpieza || 0
        });
      } catch (err) {
        console.error('Error fetching detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetalle();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/v1/feedback/${id}`, {
        contactado,
        observaciones: observacion,
        clasificacion_gestion: clasificacionGestion,
        reevaluacion_solicitada: reevaluacionSolicitada
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Update local state copy of data to show badge immediately
      setData(prev => ({
        ...prev,
        reevaluacion_solicitada: reevaluacionSolicitada
      }));
      
      alert('Gestión actualizada exitosamente');
    } catch (err) {
      console.error('Error saving:', err);
      alert('Error al guardar los cambios');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRatingsEdit = async () => {
    if (!evidenceFile) {
      alert('Debe seleccionar un archivo de evidencia obligatorio para poder guardar la edición.');
      return;
    }
    
    setIsReevaluating(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('puntualidad', editedRatings.puntualidad);
      formData.append('servicio', editedRatings.servicio);
      formData.append('calidad', editedRatings.calidad);
      formData.append('limpieza', editedRatings.limpieza);
      formData.append('file', evidenceFile);
      
      const res = await axios.post(`${API_URL}/api/v1/feedback/${id}/reevaluar`, formData, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setData(res.data);
      setIsEditingRatings(false);
      setEvidenceFile(null);
      alert('Calificación re-evaluada y guardada con éxito.');
    } catch (err) {
      console.error('Error saving re-evaluation:', err);
      alert(err.response?.data?.detail || 'Error al guardar la re-evaluación');
    } finally {
      setIsReevaluating(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-secondary)' }}>
      <div className="animate-pulse" style={{ textAlign: 'center' }}>
        <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--brand-primary)', margin: '0 auto 1rem' }}></div>
        <p style={{ fontWeight: 800, color: 'var(--text-secondary)' }}>Cargando expediente...</p>
      </div>
    </div>
  );

  if (!data) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '1rem' }}>
      <AlertCircle size={48} color="#f43f5e" />
      <h2 style={{ color: 'var(--text-primary)', fontWeight: 800 }}>Registro no encontrado</h2>
      <button onClick={() => navigate(-1)} style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>Regresar al listado</button>
    </div>
  );

  return (
    <div style={{ 
      padding: '2.5rem', 
      maxWidth: 1300, 
      margin: '0 auto', 
      minHeight: '100vh',
      background: isDarkMode ? 'radial-gradient(circle at top right, #111827 0%, #020617 100%)' : 'var(--bg-secondary)',
      transition: 'all 0.5s ease'
    }}>
      
      {/* Header / Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }} className="animate-in">
        <button 
          onClick={() => navigate(-1)}
          style={{ 
            display: 'flex', alignItems: 'center', gap: '0.75rem', 
            background: isDarkMode ? 'rgba(255,255,255,0.05)' : '#fff', 
            border: '1px solid var(--border-color)', 
            color: 'var(--text-primary)',
            padding: '0.6rem 1.25rem',
            borderRadius: '0.85rem',
            fontWeight: 700, 
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
          }}
        >
          <ArrowLeft size={18} /> Volver
        </button>
        
        <div style={{ textAlign: 'right' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, justifyContent: 'flex-end', marginBottom: '0.25rem' }}>
             <Hash size={14} /> ID EXPEDIENTE: {data.pasajes}
           </div>
           <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
             {data.re_evaluada && (
               <div style={{ 
                 display: 'inline-flex', 
                 alignItems: 'center', 
                 gap: '0.5rem', 
                 padding: '0.4rem 0.85rem', 
                 borderRadius: '2rem', 
                 background: 'rgba(59,130,246,0.1)',
                 color: '#3b82f6',
                 fontSize: '0.75rem',
                 fontWeight: 900,
                 textTransform: 'uppercase',
                 letterSpacing: '0.05em'
               }}>
                 <ShieldCheck size={14} /> Calificación Re-evaluada
               </div>
             )}
             {data.reevaluacion_solicitada && (
               <div style={{ 
                 display: 'inline-flex', 
                 alignItems: 'center', 
                 gap: '0.5rem', 
                 padding: '0.4rem 0.85rem', 
                 borderRadius: '2rem', 
                 background: 'rgba(168,85,247,0.1)',
                 color: '#a855f7',
                 fontSize: '0.75rem',
                 fontWeight: 900,
                 textTransform: 'uppercase',
                 letterSpacing: '0.05em'
               }}>
                 <AlertCircle size={14} /> Re-evaluación Solicitada
               </div>
             )}
             <div style={{ 
               display: 'inline-flex', 
               alignItems: 'center', 
               gap: '0.5rem', 
               padding: '0.4rem 0.85rem', 
               borderRadius: '2rem', 
               background: contactado ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
               color: contactado ? '#10b981' : '#f59e0b',
               fontSize: '0.75rem',
               fontWeight: 900,
               textTransform: 'uppercase',
               letterSpacing: '0.05em'
             }}>
               {contactado ? <ShieldCheck size={14} /> : <AlertCircle size={14} />}
               {contactado ? 'Gestionado' : 'Pendiente de Gestión'}
             </div>
           </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2.5rem' }}>
        
        {/* Left Column: Data & Experience */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Customer Profile Card */}
          <div className="premium-card animate-slide-up" style={{ padding: '2.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
              <div style={{ 
                width: 90, height: 90, borderRadius: '2rem', 
                background: 'var(--grad-blue)', 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 10px 25px rgba(59,130,246,0.3)',
                color: 'white'
              }}>
                <User size={45} strokeWidth={1.5} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 900, color: 'var(--brand-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>Pasajero / Cliente</p>
                <h2 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                  {data.nombre_cliente || 'Anónimo'}
                </h2>
                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.9rem' }}>
                      <Phone size={16} style={{ color: 'var(--brand-secondary)' }} /> {data.telefono || 'Sin teléfono'}
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.9rem' }}>
                      <Calendar size={16} style={{ color: 'var(--brand-secondary)' }} /> {data.fecha_salida}
                   </div>
                </div>
              </div>
            </div>
          </div>

          {/* Service Evaluation */}
          <div className="premium-card animate-slide-up" style={{ padding: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Star size={20} style={{ color: '#f59e0b' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>Evaluación Detallada</h3>
              </div>
              
              {!data.re_evaluada && (
                <button
                  onClick={() => {
                    setIsEditingRatings(!isEditingRatings);
                    setEvidenceFile(null);
                  }}
                  style={{
                    background: isEditingRatings ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59,130,246,0.1)',
                    color: isEditingRatings ? '#ef4444' : '#3b82f6',
                    border: 'none',
                    borderRadius: '0.5rem',
                    padding: '0.5rem 1rem',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {isEditingRatings ? 'Cancelar' : 'Editar Calificaciones'}
                </button>
              )}
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
               {[
                 { key: 'puntualidad', label: 'Puntualidad', val: data.puntualidad, color: '#8b5cf6', icon: Clock },
                 { key: 'servicio', label: 'Servicio', val: data.servicio, color: '#ec4899', icon: ThumbsUp },
                 { key: 'calidad', label: 'Calidad', val: data.calidad || 0, color: '#06b6d4', icon: Star },
                 { key: 'limpieza', label: 'Limpieza', val: data.limpieza || 0, color: '#f59e0b', icon: Brush }
               ].map((s, idx) => (
                 <div key={idx} style={{ 
                   background: isDarkMode ? 'rgba(255,255,255,0.02)' : '#f8fafc', 
                   padding: '1.5rem', 
                   borderRadius: '1.25rem', 
                   border: '1px solid var(--border-color)',
                   textAlign: 'center',
                   transition: 'transform 0.2s'
                 }} className="hover:scale-105">
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
                       <div style={{ width: 40, height: 40, borderRadius: '50%', background: `${s.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color }}>
                          <s.icon size={20} />
                       </div>
                    </div>
                    <div style={{ fontSize: '0.65rem', fontWeight: 900, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.1em' }}>{s.label}</div>
                    
                    {isEditingRatings ? (
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.25rem' }}>
                        <select
                          value={editedRatings[s.key]}
                          onChange={(e) => setEditedRatings({ ...editedRatings, [s.key]: Number(e.target.value) })}
                          style={{
                            padding: '0.4rem 0.85rem',
                            borderRadius: '0.5rem',
                            border: '1px solid var(--border-color)',
                            background: isDarkMode ? '#1e293b' : '#fff',
                            color: 'var(--text-primary)',
                            fontWeight: 800,
                            fontSize: '1.1rem',
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {[1, 2, 3, 4, 5].map(v => (
                            <option key={v} value={v}>{v}</option>
                          ))}
                        </select>
                        <Star size={18} fill="#f59e0b" stroke="none" />
                      </div>
                    ) : (
                      <div style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        {s.val} <Star size={18} fill="#f59e0b" stroke="none" />
                      </div>
                    )}
                 </div>
               ))}
            </div>

            {isEditingRatings && (
              <div style={{
                background: isDarkMode ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)',
                border: '1px dashed var(--border-color)',
                borderRadius: '1.5rem',
                padding: '2rem',
                marginBottom: '2.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem'
              }}>
                <div>
                  <h4 style={{ color: 'var(--text-primary)', fontSize: '1rem', fontWeight: 800, margin: 0 }}>Cargar Evidencia (Obligatorio)</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0.25rem 0 0' }}>Sube un documento o imagen que justifique la re-evaluación.</p>
                </div>
                
                <input
                  type="file"
                  onChange={(e) => setEvidenceFile(e.target.files[0])}
                  style={{
                    background: isDarkMode ? 'rgba(0,0,0,0.2)' : '#fff',
                    padding: '0.75rem 1rem',
                    borderRadius: '1rem',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    fontSize: '0.9rem'
                  }}
                  accept=".pdf,image/*"
                  required
                />
                
                <button
                  onClick={handleSaveRatingsEdit}
                  disabled={isReevaluating}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '1rem',
                    padding: '0.85rem 1.5rem',
                    fontWeight: 800,
                    cursor: isReevaluating ? 'wait' : 'pointer',
                    boxShadow: '0 4px 10px rgba(16,185,129,0.2)',
                    fontSize: '0.9rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <Save size={18} />
                  {isReevaluating ? 'Guardando Re-evaluación...' : 'Guardar Re-evaluación'}
                </button>
              </div>
            )}

            <div style={{ 
              padding: '2rem', 
              background: isDarkMode ? 'rgba(59,130,246,0.05)' : '#eff6ff', 
              borderRadius: '1.5rem', 
              border: '1px solid rgba(59,130,246,0.1)',
              position: 'relative'
            }}>
               <div style={{ 
                 position: 'absolute', top: -12, left: 24, 
                 background: '#3b82f6', color: 'white', 
                 padding: '0.25rem 0.75rem', borderRadius: '2rem',
                 fontSize: '0.7rem', fontWeight: 900, textTransform: 'uppercase'
               }}>Comentario Directo</div>
               <p style={{ color: 'var(--text-primary)', fontStyle: 'italic', margin: 0, fontSize: '1.1rem', fontWeight: 600, lineHeight: 1.7 }}>
                 "{data.opinion || 'El cliente no ha proporcionado comentarios escritos en esta evaluación.'}"
               </p>
            </div>
          </div>
        </div>

        {/* Right Column: Trip Info & Internal Management */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Trip Technical Details */}
          <div className="premium-card animate-slide-up" style={{ padding: '2.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <Info size={20} style={{ color: 'var(--brand-secondary)' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>Información Técnica</h3>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {[
                { label: 'Recorrido', val: data.ruta, icon: MapPin },
                { label: 'Unidad Bus', val: `N° ${data.bus}`, icon: Bus },
                { label: 'Horario', val: `${data.fecha_salida} @ ${data.hora_salida}`, icon: Clock },
                { label: 'Tripulación', val: data.conductor1, icon: UserCheck },
                { label: 'Clasificación Servicio', val: data.clasificacion, icon: Info }
              ].map((row, idx) => (
                <div key={idx} style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '1rem',
                  padding: '1rem 0',
                  borderBottom: idx === 3 ? 'none' : `1px solid ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'var(--border-color)'}`
                }}>
                  <div style={{ color: 'var(--brand-secondary)', opacity: 0.8 }}>
                    <row.icon size={18} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>{row.label}</p>
                    <p style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{row.val || 'No asignado'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Internal Management / Action Center */}
          <div className="premium-card animate-slide-up" style={{ padding: '2.5rem', background: isDarkMode ? 'rgba(15, 23, 42, 0.4)' : '#fff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
              <CheckCircle size={20} style={{ color: '#10b981' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>Centro de Gestión</h3>
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <label style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '1rem', 
                cursor: 'pointer',
                padding: '1.25rem',
                borderRadius: '1rem',
                background: contactado ? 'rgba(16,185,129,0.05)' : 'rgba(255,255,255,0.02)',
                border: `2px solid ${contactado ? '#10b981' : 'var(--border-color)'}`,
                transition: 'all 0.3s ease'
              }}>
                <div style={{ 
                  width: 24, height: 24, borderRadius: '6px', 
                  border: `2px solid ${contactado ? '#10b981' : '#94a3b8'}`,
                  background: contactado ? '#10b981' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.2s'
                }}>
                  {contactado && <CheckCircle size={16} color="white" />}
                </div>
                <input 
                  type="checkbox" 
                  checked={contactado}
                  onChange={(e) => setContactado(e.target.checked)}
                  style={{ display: 'none' }}
                />
                <span style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: '0.95rem' }}>Cliente Contactado</span>
              </label>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '1rem', 
                cursor: 'pointer',
                padding: '1.25rem',
                borderRadius: '1rem',
                background: reevaluacionSolicitada ? 'rgba(168,85,247,0.05)' : 'rgba(255,255,255,0.02)',
                border: `2px solid ${reevaluacionSolicitada ? '#a855f7' : 'var(--border-color)'}`,
                transition: 'all 0.3s ease'
              }}>
                <div style={{ 
                  width: 24, height: 24, borderRadius: '6px', 
                  border: `2px solid ${reevaluacionSolicitada ? '#a855f7' : '#94a3b8'}`,
                  background: reevaluacionSolicitada ? '#a855f7' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.2s'
                }}>
                  {reevaluacionSolicitada && <AlertCircle size={16} color="white" />}
                </div>
                <input 
                  type="checkbox" 
                  checked={reevaluacionSolicitada}
                  onChange={(e) => setReevaluacionSolicitada(e.target.checked)}
                  style={{ display: 'none' }}
                />
                <span style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: '0.95rem' }}>Solicitar Re-evaluación</span>
              </label>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 900, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Tipo de Clasificación</label>
              <select 
                value={clasificacionGestion}
                onChange={(e) => setClasificacionGestion(e.target.value)}
                style={{ 
                  width: '100%', padding: '1rem 1.25rem', borderRadius: '1rem',
                  background: isDarkMode ? 'rgba(0,0,0,0.2)' : '#f8fafc',
                  border: `1px solid var(--border-color)`,
                  color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.95rem',
                  outline: 'none', transition: 'all 0.3s ease',
                  cursor: 'pointer'
                }}
              >
                <option value="No asignado">No asignado</option>
                <option value="Tripulacion">Tripulacion</option>
                <option value="Agencia">Agencia</option>
                <option value="Bus">Bus</option>
                <option value="Suspension de servicio">Suspensión de Servicio</option>
                <option value="Pasaje no reconocido">Pasaje no Reconocido</option>
                <option value="Cambio de asiento">Cambio de Asiento</option>
                <option value="Perdida de equipaje">Perdida de Equipaje</option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 900, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Observaciones del Caso</label>
              <textarea 
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Registre aquí los detalles de la resolución o contacto realizado..."
                style={{ 
                  width: '100%', minHeight: 160, padding: '1.25rem', borderRadius: '1.25rem',
                  background: isDarkMode ? 'rgba(0,0,0,0.2)' : '#f8fafc',
                  border: `1px solid var(--border-color)`,
                  color: 'var(--text-primary)', fontFamily: 'inherit', resize: 'none',
                  fontSize: '0.95rem', lineHeight: 1.6, fontWeight: 500,
                  outline: 'none', transition: 'all 0.3s ease'
                }}
                className="ghost-border"
              />
            </div>

            <button 
              onClick={handleSave}
              disabled={saving}
              style={{ 
                width: '100%', height: 56, borderRadius: '1rem', 
                background: 'var(--brand-primary)',
                color: 'white', border: 'none', fontWeight: 900, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
                opacity: saving ? 0.7 : 1,
                fontSize: '1rem',
                boxShadow: '0 10px 20px -5px rgba(0, 94, 164, 0.4)',
                transition: 'all 0.3s ease'
              }}
              className="hover:scale-[1.02]"
            >
              <Save size={20} /> {saving ? 'Sincronizando...' : 'Actualizar Expediente'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper for cleaning up imports that might be missing in some versions
const Brush = ({ size, style }) => <span className="material-symbols-outlined" style={{ fontSize: size, ...style }}>brush</span>;

export default FeedbackDetalle;
