import React, { ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FileText, ImageOff, X } from 'lucide-react-native';
import PrimaryButton from './PrimaryButton';
import { COLORS } from '../theme/colors';

interface ReceiptViewerProps {
  visible: boolean;
  url: string;
  subtitle?: string;
  onClose: () => void;
  onExpired?: () => void;
  footer?: ReactNode;
}

const ReceiptViewer = ({ visible, url, subtitle, onClose, onExpired, footer }: ReceiptViewerProps) => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState(false);
  const isPdf = /\.pdf(\?|$)/i.test(url);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      setBroken(false);
    }
  }, [visible, url]);

  const reload = () => {
    onExpired?.();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <View className="justify-end flex-1 bg-black/40">
        <Pressable className="flex-1" onPress={onClose} />
        <View
          style={{ paddingBottom: insets.bottom + 16 }}
          className="gap-4 px-6 pt-5 bg-background rounded-t-[32px]"
        >
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xl text-foreground font-jakarta-bold">Bill chuyển khoản</Text>
              {subtitle ? (
                <Text numberOfLines={1} className="mt-0.5 text-xs text-muted-foreground font-jakarta">
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              className="items-center justify-center rounded-full w-9 h-9 bg-card"
            >
              <X size={18} color={COLORS.foreground} />
            </Pressable>
          </View>

          <View className="items-center justify-center overflow-hidden bg-card rounded-3xl" style={styles.frame}>
            {isPdf ? (
              <View className="items-center gap-3 px-6">
                <FileText size={28} color={COLORS.foreground} />
                <Text className="text-sm text-center text-muted-foreground font-jakarta">
                  Chứng từ là file PDF — mở bằng ứng dụng xem PDF trên máy.
                </Text>
                <PrimaryButton
                  variant="light"
                  title="Mở file PDF"
                  onPress={() => Linking.openURL(url).catch(reload)}
                />
              </View>
            ) : broken ? (
              <View className="items-center gap-3 px-6">
                <ImageOff size={28} color={COLORS.mutedForeground} />
                <Text className="text-sm text-center text-muted-foreground font-jakarta">
                  Link ảnh đã hết hạn hoặc không tải được.
                </Text>
                {onExpired ? <PrimaryButton variant="light" title="Tải lại" onPress={reload} /> : null}
              </View>
            ) : (
              <>
                <Image
                  source={{ uri: url }}
                  resizeMode="contain"
                  style={StyleSheet.absoluteFill}
                  onLoadEnd={() => setLoading(false)}
                  onError={() => setBroken(true)}
                />
                {loading ? <ActivityIndicator color={COLORS.foreground} /> : null}
              </>
            )}
          </View>

          {footer}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  frame: { height: 420 },
});

export default ReceiptViewer;
