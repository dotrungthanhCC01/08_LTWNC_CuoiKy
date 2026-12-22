import React from 'react';
import { Text } from 'react-native';

interface MoneyProps {
  value: number;
  // Cỡ chữ + màu của con số, vd "text-4xl text-foreground"
  className?: string;
  // Dấu đứng trước số: '+' (tiền vào)...
  sign?: string;
}

// Số tiền kiểu web: "₫" mảnh màu nhạt đứng trước, con số chữ thường (không đậm), các chữ số rộng đều
const Money = ({ value, className = 'text-base text-foreground', sign = '' }: MoneyProps) => (
  <Text className={`font-jakarta ${className}`} style={{ fontVariant: ['tabular-nums'] }}>
    <Text className="text-muted-foreground">₫ </Text>
    {sign}
    {value.toLocaleString('vi-VN')}
  </Text>
);

export default Money;
