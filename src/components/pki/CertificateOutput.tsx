import React from 'react';
import { Button, Typography } from 'antd';
import { CheckOutlined, CopyOutlined } from '@ant-design/icons';

const { Text } = Typography;

// Copy All 按钮组件
export const CopyAllButton: React.FC<{
  isDark: boolean;
  t: Record<string, unknown>;
  onCopy: () => void;
}> = ({ isDark, t, onCopy }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      type={isDark ? 'primary' : 'default'}
      icon={copied ? <CheckOutlined /> : <CopyOutlined />}
      onClick={handleCopy}
      size="small"
      style={{
        background: isDark ? '#52c41a' : undefined,
        borderColor: '#52c41a',
        color: isDark ? '#fff' : '#52c41a',
      }}
    >
      {copied ? ((t.common as Record<string, string>)?.copied || 'Copied!') : ((t.common as Record<string, string>)?.copyAll || 'Copy All')}
    </Button>
  );
};

// 密钥结果块组件
export const KeyResultBlock: React.FC<{
  label?: string;
  value: string;
  isDark: boolean;
  t: Record<string, unknown>;
  onCopy: () => void;
  color?: 'green' | 'blue';
  style?: React.CSSProperties;
}> = ({ label, value, isDark, t, onCopy, color = 'green', style }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const textColor = color === 'green'
    ? (isDark ? '#95de64' : '#237804')
    : (isDark ? '#69b1ff' : '#1677ff');

  return (
    <div style={style}>
      <div style={{
        display: 'flex',
        justifyContent: label ? 'space-between' : 'flex-end',
        alignItems: 'center',
        marginBottom: 8
      }}>
        {label && (
          <Text strong style={{ color: isDark ? '#8c8c8c' : '#595959', fontSize: 13 }}>
            {label}
          </Text>
        )}
        <Button
          type={isDark ? 'primary' : 'default'}
          icon={copied ? <CheckOutlined /> : <CopyOutlined />}
          onClick={handleCopy}
          size="small"
          style={{
            background: isDark ? '#52c41a' : undefined,
            borderColor: '#52c41a',
            color: isDark ? '#fff' : '#52c41a',
          }}
        >
          {copied ? ((t.common as Record<string, string>)?.copied || 'Copied!') : ((t.common as Record<string, string>)?.copy || 'Copy')}
        </Button>
      </div>
      <div style={{
        background: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.8)',
        padding: 12,
        borderRadius: 6,
        border: isDark ? '1px solid #3c5a24' : '1px solid #b7eb8f',
        fontFamily: 'JetBrains Mono, Consolas, Monaco, monospace',
        fontSize: 12,
        lineHeight: 1.6,
        color: textColor,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
        maxHeight: 300,
        overflow: 'auto',
      }}>
        {value}
      </div>
    </div>
  );
};
