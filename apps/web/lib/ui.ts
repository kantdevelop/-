import type { CSSProperties } from 'react';

// Shared inline styles for the inner app pages. Auth screens use the classes in
// globals.css; both read the same purple tokens.
export const page: CSSProperties = {
  maxWidth: '44rem',
  margin: '2.5rem auto',
  padding: '0 1rem',
  lineHeight: 1.55,
  color: '#1c1330'
};

export const narrow: CSSProperties = { ...page, maxWidth: '26rem' };

export const card: CSSProperties = {
  border: '1px solid #e6d9ff',
  borderRadius: '16px',
  padding: 'clamp(1rem, 3vw, 1.5rem)',
  background: '#fff',
  boxShadow: '0 18px 40px -30px rgba(60, 20, 120, 0.45)'
};

export const label: CSSProperties = {
  display: 'block',
  margin: '0.9rem 0 0.35rem',
  fontSize: '0.875rem',
  fontWeight: 500,
  color: '#3d3556'
};

export const input: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: '44px',
  padding: '0.5rem 0.75rem',
  border: '1px solid #e6d9ff',
  borderRadius: '10px',
  background: '#faf7ff',
  color: '#1c1330',
  fontSize: '16px',
  font: 'inherit'
};

export const button: CSSProperties = {
  marginTop: '1rem',
  minHeight: '44px',
  padding: '0.5rem 1.1rem',
  border: 0,
  borderRadius: '10px',
  background: 'linear-gradient(180deg, #7c3aed, #6d28d9)',
  color: '#fff',
  fontSize: '0.95rem',
  fontWeight: 600,
  cursor: 'pointer'
};

export const secondaryButton: CSSProperties = {
  ...button,
  background: '#f2ebff',
  color: '#3b0f6f',
  marginRight: '0.5rem'
};

export const error: CSSProperties = { color: '#b42318' };
export const ok: CSSProperties = { color: '#067647' };
export const muted: CSSProperties = { color: '#6b6484', fontSize: '0.9rem' };
export const link: CSSProperties = { color: '#6d28d9' };
