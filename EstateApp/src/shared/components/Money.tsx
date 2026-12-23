import React from 'react';
import { Text } from 'react-native';

interface MoneyProps {
  value: number;
  className?: string;
  sign?: string;
}

const Money = ({ value, className = 'text-base text-foreground', sign = '' }: MoneyProps) => (
  <Text className={`font-jakarta ${className}`} style={{ fontVariant: ['tabular-nums'] }}>
    <Text className="text-muted-foreground">₫ </Text>
    {sign}
    {value.toLocaleString('vi-VN')}
  </Text>
);

export default Money;
