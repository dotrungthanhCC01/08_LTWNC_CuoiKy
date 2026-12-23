import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { MessageCircle, Search } from 'lucide-react-native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { SharedNavProp } from '../../../navigation/types';
import { useAuthStore } from '../../auth/store/useAuthStore';
import NotificationBellButton from '../../notifications/components/NotificationBellButton';
import ChatAvatar from '../components/ChatAvatar';
import { useChatStore, visibleConversations } from '../store/useChatStore';
import { Conversation } from '../types/chat.types';
import {
  isPartnerOnline,
  listTime,
  previewText,
  titleOf,
} from '../utils/chatFormat';

// Danh sách hội thoại (dùng chung 2 role): GET /conversations, tin mới qua socket.
// Kênh "Hỗ trợ SmartEstate" luôn ghim đầu; chưa có thì bấm vào sẽ mở (POST /conversations type SUPPORT).
const ChatListScreen = () => {
  const navigation = useNavigation<SharedNavProp>();
  const insets = useSafeAreaInsets();
  const me = useAuthStore(s => s.user);
  const { conversations, loaded, loading, error, loadConversations, open } =
    useChatStore();
  const [q, setQ] = useState('');
  const [openingSupport, setOpeningSupport] = useState(false);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const isLandlord = me?.role === 'LANDLORD';
  const visible = visibleConversations(conversations);
  const support = visible.find(c => c.type === 'SUPPORT');

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return visible
      .filter(c => c.type !== 'SUPPORT')
      .filter(c => !term || titleOf(c, me?.id).toLowerCase().includes(term));
  }, [visible, q, me?.id]);

  const goTo = (conversationId: string) =>
    navigation.navigate('ChatRoom', { conversationId });

  const openSupport = async () => {
    if (support) return goTo(support.id);
    setOpeningSupport(true);
    try {
      goTo((await open({ type: 'SUPPORT' })).id);
    } catch (e) {
      Alert.alert('Không mở được kênh hỗ trợ', getErrorMessage(e));
    } finally {
      setOpeningSupport(false);
    }
  };

  const renderRow = (c: Conversation | null, index: number) => {
    const isSupport = !c || c.type === 'SUPPORT';
    const name = c ? titleOf(c, me?.id) : 'Hỗ trợ SmartEstate';
    const unread = c?.unreadCount ?? 0;
    const preview = c?.lastMessagePreview
      ? previewText(c.lastMessagePreview)
      : 'Chúng tôi có thể giúp gì cho bạn?';

    return (
      <Pressable
        onPress={() => (isSupport ? openSupport() : goTo(c!.id))}
        disabled={isSupport && openingSupport}
        className={`flex-row items-center gap-3 py-4 active:opacity-70 ${
          index > 0 ? 'border-t border-border' : ''
        }`}
      >
        <ChatAvatar
          name={name}
          support={isSupport}
          online={!!c && !isSupport && isPartnerOnline(c, me?.id)}
        />
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-base text-foreground font-jakarta-semibold"
          >
            {name}
          </Text>
          <Text
            numberOfLines={1}
            className={`text-sm mt-0.5 ${
              unread > 0
                ? 'text-foreground font-jakarta-semibold'
                : 'text-muted-foreground font-jakarta'
            }`}
          >
            {preview}
          </Text>
        </View>
        {c?.lastMessageAt ? (
          <View className="items-end gap-1.5">
            <Text className="text-xs text-muted-foreground font-jakarta">
              {listTime(c.lastMessageAt)}
            </Text>
            {unread > 0 ? (
              <View
                className="items-center justify-center h-5 px-1.5 rounded-full"
                style={styles.badge}
              >
                <Text className="text-[10px] text-white font-jakarta-bold">
                  {unread > 99 ? '99+' : unread}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </Pressable>
    );
  };

  // Hàng đầu luôn là kênh hỗ trợ (ẩn khi đang tìm theo tên)
  const data: (Conversation | null)[] = q.trim()
    ? rows
    : [support ?? null, ...rows];

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title="Tin nhắn" right={<NotificationBellButton />} />

      <View className="flex-row items-center gap-3 px-5 mx-5 mt-2 mb-3 rounded-full h-14 bg-card">
        <Search size={20} color={COLORS.mutedForeground} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={isLandlord ? 'Tìm người thuê' : 'Tìm chủ trọ'}
          placeholderTextColor={COLORS.placeholder}
          className="flex-1 text-base text-foreground font-jakarta"
          accessibilityLabel="Tìm hội thoại"
        />
      </View>

      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={loadConversations} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(c, i) => c?.id ?? `support-${i}`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 24 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={loaded && loading}
              onRefresh={loadConversations}
              tintColor={COLORS.foreground}
            />
          }
          // Cả danh sách nằm trong 1 thẻ trắng bo góc như bản thiết kế
          renderItem={({ item, index }) => (
            // Hiệu ứng vào giống thẻ tin ở Home: trượt lên lần lượt
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(400)}
            >
              <View
                className={`px-5 bg-card ${
                  index === 0 ? 'rounded-t-3xl' : ''
                } ${index === data.length - 1 ? 'rounded-b-3xl' : ''}`}
              >
                {renderRow(item, index)}
              </View>
            </Animated.View>
          )}
          ListFooterComponent={
            !q.trim() && rows.length === 0 ? (
              <EmptyState
                icon={MessageCircle}
                title="Chưa có tin nhắn"
                description={
                  isLandlord
                    ? 'Người thuê nhắn từ tin đăng của bạn sẽ hiện ở đây.'
                    : 'Mở một tin đăng và bấm nút nhắn tin để trò chuyện với chủ nhà.'
                }
              />
            ) : undefined
          }
          ListEmptyComponent={
            <Text className="py-10 text-sm text-center text-muted-foreground font-jakarta">
              Không tìm thấy hội thoại nào.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

export default ChatListScreen;

const styles = StyleSheet.create({
  badge: { minWidth: 20, backgroundColor: COLORS.destructive },
  list: { flexGrow: 1, paddingHorizontal: 20 },
});
