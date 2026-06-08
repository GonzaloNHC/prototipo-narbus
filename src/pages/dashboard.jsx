import React from 'react'
import { useAuth } from '../components/auth/useAuth'
import { useNavigate } from 'react-router-dom'
import { Shield, ArrowRight, Fuel } from 'lucide-react'
import PageTitle from '../components/ui/PageTitle'

const CARD = {
  background: 'var(--card-bg)',
  backdropFilter: 'blur(20px)',
  border: '1px solid var(--border-color)',
  borderRadius: '1.25rem',
  transition: 'all 0.3s ease',
  boxSizing: 'border-box',
  overflow: 'hidden',
  width: '100%',
}

function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <div
      style={{
        width: '100%',
        minHeight: 'calc(100vh - 120px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          ...CARD,
          width: '100%',
          maxWidth: '800px',
          padding: 'clamp(2rem, 5vw, 4rem) clamp(1rem, 3vw, 2rem)',
          position: 'relative',
          background: 'var(--card-bg)',
          border: '1px solid var(--border-color)',
          boxShadow: '0 40px 100px -20px rgba(0,0,0,0.06)',
          textAlign: 'center',
          margin: '0 1rem'
        }}
      >
        {/* Brillos suaves */}
        <div
          style={{
            position: 'absolute',
            top: -70,
            right: -70,
            width: 220,
            height: 220,
            borderRadius: '999px',
            background:
              'radial-gradient(circle, rgba(34,211,238,0.18) 0%, rgba(34,211,238,0.02) 70%, transparent 100%)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -80,
            left: -80,
            width: 240,
            height: 240,
            borderRadius: '999px',
            background:
              'radial-gradient(circle, rgba(139,92,246,0.16) 0%, rgba(139,92,246,0.03) 70%, transparent 100%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div
            style={{
              width: 80,
              height: 80,
              margin: '0 auto 1.5rem',
              borderRadius: '2rem',
              background: '#eff6ff',
              border: '1px solid #dbeafe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Shield size={40} style={{ color: '#3b82f6' }} />
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.4rem 1rem',
              borderRadius: '999px',
              background: '#eff6ff',
              border: '1px solid #dbeafe',
              color: '#3b82f6',
              fontSize: '0.75rem',
              fontWeight: 800,
              marginBottom: '1.5rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase'
            }}
          >
            <Fuel size={14} className="text-blue-600" />
            Panel Narbus
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <PageTitle icon={Shield} title={`Bienvenido${user?.nombre ? `, ${user.nombre}` : ''}`} color="#3b82f6" />
          </div>

          <p
            style={{
              margin: '1rem auto 0',
              color: 'var(--text-secondary)',
              fontSize: '1rem',
              maxWidth: '640px',
              lineHeight: 1.7,
            }}
          >
            Sistema de control y visualización para la gestión operativa de Narbus.
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginTop: '2rem',
            }}
          >
            <button
              onClick={() => navigate('/combustible')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.6rem',
                background: 'linear-gradient(135deg, #005ea4, #3b82f6)',
                border: 'none',
                color: '#ffffff',
                padding: '1rem 2.5rem',
                borderRadius: '1.25rem',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: 900,
                boxShadow: '0 15px 30px -5px rgba(0,94,164,0.3)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              Ingresar al Sistema
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
