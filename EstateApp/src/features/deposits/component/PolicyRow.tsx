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
    {/* Ô label (hoặc ô icon) kéo cao bằng phần mô tả, nội dung nằm giữa ô */}
    {label ? (
      <View style={styles.labelBox}>
        <Text style={styles.text1}>{label}</Text>
      </View>
    ) : icon ? (
      <View style={styles.iconBox}>{icon}</View>
    ) : null}
    <Text style={styles.text2}>
      {title ? <Text style={styles.title}>{title}. </Text> : null}
      {description}
    </Text>
  </View>
);

export default PolicyRow

const styles = StyleSheet.create({
    // stretch: mọi ô con cao bằng ô cao nhất (phần mô tả)
    // paddingVertical: tách các dòng ra để ô label không dính thành 1 cột
    row : { flexDirection: 'row', alignItems: 'stretch', gap: 16, paddingVertical: 4 },
    labelBox: { width: 80, backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4 },
    iconBox: { justifyContent: 'center' },
    text1 : { fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
    text2 : { fontSize: 16, color: COLORS.mutedForeground, flexShrink: 1 },
    title: { fontWeight: 'bold', color: COLORS.mutedForeground },
})