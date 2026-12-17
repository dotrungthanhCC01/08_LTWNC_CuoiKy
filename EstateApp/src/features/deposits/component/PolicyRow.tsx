import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { COLORS } from '../../../shared/theme/colors'

interface PolicyRowProps {
  label?: string;
  icon?: React.ReactNode;
  title?: string;        // phần in đậm đứng đầu câu
  description: string;
}

const PolicyRow = ({ label, icon, title, description }: PolicyRowProps) => (
  <View style={styles.row}>
    {label ? <Text style={styles.text1}>{label}</Text> : icon}
    <Text style={styles.text2}>
      {title ? <Text style={styles.title}>{title}. </Text> : null}
      {description}
    </Text>
  </View>
);

export default PolicyRow

const styles = StyleSheet.create({
    text1 : {  width: 80,fontSize: 18, fontWeight: 'bold', backgroundColor: COLORS.secondary, paddingHorizontal: 8, paddingVertical: 4 , textAlign: 'center' },
    text2 : { fontSize: 16, color: COLORS.mutedForeground, flexShrink: 1 },
    row : { flexDirection: 'row', alignItems: 'center' , gap: 16 },
    title: { fontWeight: 'bold', color: COLORS.mutedForeground },
})