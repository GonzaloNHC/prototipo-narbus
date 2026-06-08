import React from 'react';

const PageTitle = ({ icon: Icon, title, subtitle, color = '#3b82f6', iconSize = 60 }) => (
  <div className="animate-in" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
    {Icon && (
      <Icon
        size={iconSize}
        style={{
          color,
          filter: `drop-shadow(0 0 8px ${color}66)`,
          marginTop: '-0.25rem',
          flexShrink: 0,
        }}
      />
    )}
    <div>
      <h1 style={{ color: 'var(--text-primary)', fontSize: '2.25rem', fontWeight: 900, margin: 0, letterSpacing: '-0.02em' }}>
        {title}
      </h1>
      {subtitle && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', margin: '0.4rem 0 0', fontWeight: 500 }}>
          {subtitle}
        </p>
      )}
    </div>
  </div>
);

export default PageTitle;
