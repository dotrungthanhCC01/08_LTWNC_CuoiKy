import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { COLORS } from '../../../shared/theme/colors';
import Card from '../../../shared/components/Card';
import PolicyRow from '../component/PolicyRow';
import Attribute from '../component/Attribute';
import { ShieldQuestionMark } from 'lucide-react-native';

const DepositConfirmationScreen = () => {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>  
        <ScreenHeader title="Xác nhận đặt cọc" />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <Card>
        
      </Card>
      <Card>
        <PolicyRow icon={<ShieldQuestionMark size={24} color={COLORS.muted} />} title="Tiền cọc giữ qua ví trung gian" description="Chủ trọ chỉ nhận sau khi bạn xác nhận nhận phòng" />
      </Card>
      <Card>
        <View>
          <Attribute label='Giá thuê / tháng' value='1.000.000đ' />
          <Attribute label='Tỷ lệ cọc' value='10%' />
          <Attribute label='Phí giao dịch' value='0đ' />
        </View>
        <View style={styles.divider} />
        <View>
          <Attribute label='Tiền cọc cần trả' value='100.000đ' labelStyle={{fontWeight: 'bold', fontSize:20, color: COLORS.primary }} valueStyle={{fontWeight: 'bold', fontSize:20 , }} />
        </View>
      </Card>
      <Card title='Chính sách đặt cọc'>
        <PolicyRow label='10 phút' description='Phòng được giữ cho bạn 10 phút để hoàn tất thanh toán. Quá hạn thì tự hủy' />
        <PolicyRow label='48 giờ' description='Trong 48 giờ sau khi cọc bạn có thể yêu cầu hoàn 70% cọc' />
        <PolicyRow label='3 ngày' description='Sau 3 ngày hoặc khi bạn nhận phòng tiền được giải ngân cho chủ trọ' />
      </Card>
</ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 16 },
  divider: { height: 1, backgroundColor: COLORS.soft, marginVertical: 8 },
});

export default DepositConfirmationScreen;