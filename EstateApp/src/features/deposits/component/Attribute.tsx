import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native'
import React from 'react'
import { COLORS } from '../../../shared/theme/colors'

interface AttributeProps {
    label : string
    value : string  
    labelStyle?: StyleProp<TextStyle>
    valueStyle?: StyleProp<TextStyle>;
    // Dòng thông tin gọn (màn QR, kết quả): chữ 14, không lề ngang, giá trị đậm canh phải
    compact?: boolean
}
const Attribute = ({label, value, labelStyle, valueStyle, compact}: AttributeProps) => {
  return (
    <View style={styles.row}    >
        <Text style={[styles.text1, compact && styles.compactLabel, labelStyle]}>{label}</Text>
        <Text style={[styles.text2, compact && styles.compactValue, valueStyle]}>{value}</Text>
    </View>
  )
}

export default Attribute

const styles = StyleSheet.create({
    text1:{color: COLORS.mutedForeground , paddingHorizontal: 12 , fontSize: 16, paddingVertical: 4},
    row : { flexDirection: 'row', alignItems: 'center' , gap: 16, justifyContent: 'space-between' },
    text2:{paddingHorizontal: 12, fontSize: 16, paddingVertical: 4},
    compactLabel: { fontSize: 14, paddingHorizontal: 0 },
    compactValue: { fontSize: 14, fontWeight: '600', color: COLORS.foreground, paddingHorizontal: 0, flexShrink: 1, textAlign: 'right' },

})