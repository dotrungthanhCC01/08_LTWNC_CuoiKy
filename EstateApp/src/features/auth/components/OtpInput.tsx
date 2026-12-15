import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { OTP_LENGTH } from '../utils/validation';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  autoFocus?: boolean;
}

// 6 ô nhập mã OTP. Thực chất là 1 TextInput ẩn → dán mã / tự điền từ SMS đều chạy;
// các ô chỉ để hiển thị từng chữ số.
const OtpInput = ({ value, onChange, error, autoFocus }: OtpInputProps) => {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable onPress={() => inputRef.current?.focus()}>
      <View className="flex-row justify-between gap-2">
        {Array.from({ length: OTP_LENGTH }, (_, i) => {
          const digit = value[i];
          // Ô đang chờ nhập: ô kế tiếp sau chữ số cuối
          const current = focused && i === Math.min(value.length, OTP_LENGTH - 1);
          return (
            <View
              key={i}
              className={`flex-1 items-center justify-center h-14 rounded-2xl bg-card border ${
                error
                  ? 'border-destructive'
                  : current
                  ? 'border-foreground'
                  : 'border-border'
              }`}
            >
              <Text className="text-2xl text-foreground font-jakarta-bold">
                {digit ?? ''}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={text =>
          onChange(text.replace(/\D/g, '').slice(0, OTP_LENGTH))
        }
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={OTP_LENGTH}
        autoFocus={autoFocus}
        caretHidden
        style={styles.hiddenInput}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  // Phủ lên các ô, trong suốt: vẫn nhận chạm/dán nhưng không hiện chữ
  hiddenInput: { ...StyleSheet.absoluteFill, opacity: 0.01 },
});

export default OtpInput;
