import React from 'react';
import { Text, TouchableOpacity, TouchableOpacityProps } from 'react-native';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseButton = 'flex-row items-center justify-center rounded-xl font-medium active:opacity-80';
  
  const variantStyles = {
    primary: 'bg-emerald-600 border border-emerald-600',
    secondary: 'bg-slate-800 border border-slate-800',
    outline: 'bg-transparent border border-slate-300',
    ghost: 'bg-transparent',
  }[variant];

  const textVariantStyles = {
    primary: 'text-white font-semibold',
    secondary: 'text-white font-semibold',
    outline: 'text-slate-800 font-medium',
    ghost: 'text-slate-700 font-medium',
  }[variant];

  const sizeStyles = {
    sm: 'px-3 py-2 text-xs',
    md: 'px-4 py-3 text-sm',
    lg: 'px-6 py-4 text-base',
  }[size];

  return (
    <TouchableOpacity
      className={`${baseButton} ${variantStyles} ${sizeStyles} ${disabled ? 'opacity-50' : ''} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon ? <Text className="mr-2">{icon}</Text> : null}
      <Text className={`${textVariantStyles} text-center`}>{title}</Text>
    </TouchableOpacity>
  );
};
