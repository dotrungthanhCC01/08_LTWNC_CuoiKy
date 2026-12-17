import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native'
import React from 'react'
import { COLORS } from '../../../shared/theme/colors'

interface AttributeProps {
    label : string
    value : string  
    labelStyle?: StyleProp<TextStyle>
    valueStyle?: StyleProp<TextStyle>;
}
const Attribute = ({label, value, labelStyle, valueStyle}: AttributeProps) => {
  return (
    <View style={styles.row}    >
        <Text style={[styles.text1, labelStyle]}>{label}</Text>
        <Text style={[styles.text2, valueStyle]}>{value}</Text>
    </View>
  )
}

export default Attribute

const styles = StyleSheet.create({
    text1:{color: COLORS.mutedForeground , paddingHorizontal: 12 , fontSize: 16, paddingVertical: 4},
    row : { flexDirection: 'row', alignItems: 'center' , gap: 16, justifyContent: 'space-between' },
    text2:{paddingHorizontal: 12, fontSize: 16, paddingVertical: 4}

})