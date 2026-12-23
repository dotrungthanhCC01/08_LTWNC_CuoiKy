import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { COLORS } from '../../../shared/theme/colors';
import { rowStyles } from './rowStyles';

interface InfoRowProps {
  label: string;
  value?: string;
  icon?: LucideIcon;
  last?: boolean;
  onChangeText?: (text: string) => void;
  inputProps?: TextInputProps;
  error?: string;
}

const InfoRow = ({
  label,
  value,
  icon: Icon,
  last,
  onChangeText,
  inputProps,
  error,
}: InfoRowProps) => (
  <View style={!last && rowStyles.divider}>
    <View style={rowStyles.row}>
      {Icon ? (
        <View style={rowStyles.icon}>
          <Icon size={18} color={error ? COLORS.error : COLORS.dark} />
        </View>
      ) : null}
      <Text style={rowStyles.label}>{label}</Text>
      {onChangeText ? (
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={COLORS.placeholder}
          {...inputProps}
        />
      ) : (
        <Text style={styles.value} numberOfLines={1}>
          {value || 'Chưa cập nhật'}
        </Text>
      )}
    </View>
    {error ? <Text style={styles.error}>{error}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  value: {
    flexShrink: 1,
    fontSize: 14,
    color: COLORS.mutedForeground,
    fontFamily: 'PlusJakartaSans-Regular',
  },
  input: {
    flex: 1,
    padding: 0,
    textAlign: 'right',
    fontSize: 14,
    color: COLORS.foreground,
    fontFamily: 'PlusJakartaSans-Regular',
  },
  error: {
    marginTop: -6,
    marginBottom: 10,
    textAlign: 'right',
    fontSize: 12,
    color: COLORS.error,
    fontFamily: 'PlusJakartaSans-Medium',
  },
});

export default InfoRow;
