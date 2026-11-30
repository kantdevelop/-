import type { CSSProperties } from 'react';

export const page: CSSProperties = {
  fontFamily: 'system-ui, -apple-system, sans-serif',
  maxWidth: '44rem',
  margin: '3rem auto',
  padding: '0 1rem',
  lineHeight: 1.5,
  color: '#111827'
};

export const narrow: CSSProperties = { ...page, maxWidth: '26rem' };

export const card: CSSProperties = {
  border: '1px solid #e5e7eb',
  borderRadius: '12px',
  padding: '1.25rem',
  background: '#fff'
};

export const label: CSSProperties = {
  display: 'block',
  margin: '0.75rem 0 0.25rem',
  fontSize: '0.9rem',
  fontWeight: 600
};

export const input: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.55rem 0.7rem',
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  fontSize: '1rem'
};

export const button: CSSProperties = {
  marginTop: '1rem',
  padding: '0.6rem 1rem',
  border: 0,
  borderRadius: '8px',
  background: '#128c7e',
  color: '#fff',
  fontSize: '1rem',
  fontWeight: 600,
  cursor: 'pointer'
};

export const secondaryButton: CSSProperties = {
  ...button,
  background: '#f3f4f6',
  color: '#111827',
  marginRight: '0.5rem'
};

export const error: CSSProperties = { color: '#b91c1c' };
export const ok: CSSProperties = { color: '#047857' };
export const muted: CSSProperties = { color: '#6b7280', fontSize: '0.9rem' };
export const link: CSSProperties = { color: '#0f766e' };
