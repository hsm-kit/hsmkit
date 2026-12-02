import type { CSSProperties } from 'react';

// 样式函数
export const getResultContainerStyle = (isDark: boolean): CSSProperties => ({
  background: isDark
    ? 'linear-gradient(135deg, #162312 0%, #1a2e1a 100%)'
    : 'linear-gradient(135deg, #f6ffed 0%, #d9f7be 100%)',
  border: isDark ? '1px solid #274916' : '2px solid #95de64',
  borderRadius: '8px',
  padding: '16px',
  boxShadow: isDark
    ? '0 4px 16px rgba(82, 196, 26, 0.15)'
    : '0 4px 16px rgba(82, 196, 26, 0.2)',
});

export const getResultTextStyle = (isDark: boolean): CSSProperties => ({
  background: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.8)',
  borderRadius: '8px',
  border: isDark ? '1px solid #3c5a24' : '1px solid #b7eb8f',
  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
  color: isDark ? '#95de64' : '#237804',
});

export const inputStyle: CSSProperties = {
  fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
  fontSize: '14px'
};

export const labelStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 8
};
