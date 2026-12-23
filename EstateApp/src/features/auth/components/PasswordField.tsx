import React, { useState } from 'react';
import { TextInputProps } from 'react-native';
import FormField from '../../../shared/components/FormField';
import EyeToggle from '../../../shared/components/EyeToggle';

type PasswordFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

const PasswordField = (props: PasswordFieldProps) => {
  const [visible, setVisible] = useState(false);
  return (
    <FormField
      placeholder="••••••••"
      autoCapitalize="none"
      autoCorrect={false}
      textContentType="password"
      {...props}
      secureTextEntry={!visible}
      right={<EyeToggle visible={visible} onToggle={() => setVisible(v => !v)} />}
    />
  );
};

export default PasswordField;
