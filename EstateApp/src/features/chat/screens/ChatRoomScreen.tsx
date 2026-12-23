import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  ParamListBase,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowUp, ChevronLeft, X } from 'lucide-react-native';
import { ErrorView, LoadingView } from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { SharedRoute } from '../../../navigation/types';
import { useAuthStore } from '../../auth/store/useAuthStore';
import ChatAvatar from '../components/ChatAvatar';
import ListingRefCard from '../components/ListingRefCard';
import MessageBubble from '../components/MessageBubble';
import TypingBubble from '../components/TypingBubble';
import { useTypingSender } from '../realtime/chatRealtime';
import { useChatStore } from '../store/useChatStore';
import { MESSAGE_MAX_LENGTH } from '../types/chat.types';
import {
  dayLabel,
  isPartnerOnline,
  listingIdsIn,
  listingRefMessage,
  titleOf,
} from '../utils/chatFormat';

// Khung chat 1 hội thoại (dùng chung 2 role):
//   GET /conversations/:id/messages (cuộn lên tải tin cũ), POST .../messages, POST .../read
//   socket: tin mới, "đang nhập", "Đã xem", online
const ChatRoomScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const { conversationId: id, askingListingId, askingTitle } =
    useRoute<SharedRoute<'ChatRoom'>>().params;
  const insets = useSafeAreaInsets();
  const me = useAuthStore(s => s.user);
  const meId = me?.id ?? '';

  const conversation = useChatStore(s => s.conversations.find(c => c.id === id));
  const thread = useChatStore(s => s.threads[id]);
  // Lấy nguyên object (giữ tham chiếu ổn định), không tạo mảng mới trong selector
  const typingMap = useChatStore(s => s.typing[id]);
  const { loadConversations, loadMessages, loadOlder, send, markRead, setActive } =
    useChatStore.getState();

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [askingDismissed, setAskingDismissed] = useState(false);
  const typist = useTypingSender(id);

  // Mở màn: đánh dấu đang xem (tin tới không tính chưa đọc) + tải tin
  useEffect(() => {
    setActive(id);
    loadMessages(id);
    return () => setActive(null);
  }, [id, setActive, loadMessages]);

  // Vào thẳng từ nơi khác mà danh sách chưa có hội thoại này
  useEffect(() => {
    if (!conversation) loadConversations();
  }, [conversation, loadConversations]);

  const items = useMemo(() => thread?.items ?? [], [thread?.items]);

  // "Đã xem": đánh dấu đã đọc lúc mở và mỗi khi có tin mới của người kia
  const lastOtherId = items.find(m => m.senderId !== meId)?.id;
  useEffect(() => {
    if (meId) markRead(id, meId);
  }, [id, meId, lastOtherId, markRead]);

  const isSupport = conversation?.type === 'SUPPORT';
  const title = conversation ? titleOf(conversation, meId) : 'Tin nhắn';
  const online = !!conversation && !isSupport && isPartnerOnline(conversation, meId);

  // Tin cuối của mình: người kia đã đọc tới đó chưa
  const myLast = items.find(m => m.senderId === meId);
  const seen =
    !!myLast &&
    !!conversation?.participants.some(
      p => p.userId !== meId && p.lastReadAt && p.lastReadAt >= myLast.createdAt,
    );

  const typingName = Object.keys(typingMap ?? {})
    .map(uid => conversation?.participants.find(p => p.userId === uid)?.fullName)
    .filter(Boolean)[0];

  // Thẻ tin đang hỏi: chỉ gửi kèm khi tin được nhắc gần nhất trong hội thoại là phòng khác
  const lastRefId = items.flatMap(m => listingIdsIn(m.text))[0];
  const asking = askingListingId?.toLowerCase();
  const pendingRef =
    !!asking && !askingDismissed && !!thread?.loaded && asking !== lastRefId ? asking : null;

  const openListing = (listingId: string) =>
    me?.role === 'LANDLORD'
      ? navigation.navigate('PropertyManagementDetail', { id: listingId })
      : navigation.navigate('PropertyDetail', { id: listingId });

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && trimmed.length <= MESSAGE_MAX_LENGTH && !sending;

  const submit = async () => {
    if (!canSend) return;
    typist.stop();
    setSending(true);
    try {
      if (pendingRef) await send(id, listingRefMessage(pendingRef, askingTitle));
      await send(id, trimmed);
      setText('');
      setAskingDismissed(true);
    } catch (e) {
      Alert.alert('Chưa gửi được', getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const status = isSupport ? 'Kênh hỗ trợ' : online ? 'Đang hoạt động' : undefined;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* Header: quay lại + avatar + tên + trạng thái */}
      <View className="flex-row items-center gap-3 px-5 py-2">
        <Pressable
          onPress={navigation.goBack}
          hitSlop={8}
          accessibilityLabel="Quay lại"
          className="items-center justify-center w-10 h-10 bg-white rounded-full active:opacity-70"
        >
          <ChevronLeft size={24} color={COLORS.dark} />
        </Pressable>
        <ChatAvatar name={title} support={isSupport} online={online} size={42} />
        <View className="flex-1">
          <Text numberOfLines={1} className="text-lg text-foreground font-jakarta-bold">
            {title}
          </Text>
          {status ? (
            <Text
              className="text-xs font-jakarta"
              style={{ color: online ? COLORS.success : COLORS.mutedForeground }}
            >
              {status}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Hội thoại cũ tạo theo từng tin (có listingId): ghim thẻ tin đó ở đầu */}
      {conversation?.listingId ? (
        <View className="px-5 pb-2">
          <ListingRefCard listingId={conversation.listingId} onPress={openListing} />
        </View>
      ) : null}

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {!thread?.loaded && thread?.error ? (
          <ErrorView message={thread.error} onRetry={() => loadMessages(id)} />
        ) : !thread?.loaded ? (
          <LoadingView />
        ) : (
          // inverted: tin mới nhất ở dưới cùng, cuộn lên để tải tin cũ
          <FlatList
            inverted
            data={items}
            keyExtractor={m => m.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            onEndReached={() => loadOlder(id)}
            onEndReachedThreshold={0.3}
            renderItem={({ item, index }) => {
              // Dải ngày ở TRÊN tin đầu tiên của mỗi ngày (tin cũ hơn nằm ở index + 1)
              const older = items[index + 1];
              const showDay = !older || dayLabel(older.createdAt) !== dayLabel(item.createdAt);
              const mine = item.senderId === meId;
              return (
                <View className="gap-2">
                  {showDay ? (
                    <View className="items-center py-1">
                      <Text className="px-3 py-1 text-xs rounded-full text-muted-foreground font-jakarta bg-card">
                        {dayLabel(item.createdAt)}
                      </Text>
                    </View>
                  ) : null}
                  <MessageBubble message={item} mine={mine} onPressListing={openListing} />
                  {item.id === myLast?.id ? (
                    <Text className="self-end px-1 text-[11px] text-muted-foreground font-jakarta">
                      {seen ? 'Đã xem' : 'Đã gửi'}
                    </Text>
                  ) : null}
                </View>
              );
            }}
            // inverted → Header nằm ở đáy (ngay trên ô nhập), Footer nằm ở đỉnh
            ListHeaderComponent={typingName ? <TypingBubble name={typingName} /> : undefined}
            ListFooterComponent={
              thread.loadingMore ? (
                <ActivityIndicator className="py-3" color={COLORS.foreground} />
              ) : undefined
            }
            ListEmptyComponent={
              <View className="items-center justify-center flex-1 py-16" style={styles.flip}>
                <Text className="text-sm text-muted-foreground font-jakarta">
                  Hãy gửi tin nhắn đầu tiên.
                </Text>
              </View>
            }
          />
        )}

        {/* Thẻ tin đang hỏi: gửi kèm tin nhắn đầu tiên */}
        {pendingRef ? (
          <View className="flex-row items-center gap-2 px-5 pt-2">
            <View className="flex-1 gap-1">
              <Text className="text-xs text-muted-foreground font-jakarta">
                Bạn đang hỏi về (gửi kèm tin nhắn đầu tiên):
              </Text>
              <ListingRefCard listingId={pendingRef} />
            </View>
            <Pressable
              onPress={() => setAskingDismissed(true)}
              hitSlop={8}
              accessibilityLabel="Bỏ thẻ tin đăng"
              className="items-center justify-center w-8 h-8 mt-5 rounded-full bg-card"
            >
              <X size={16} color={COLORS.foreground} />
            </Pressable>
          </View>
        ) : null}

        {/* Ô nhập + nút gửi */}
        <View
          className="flex-row items-end gap-2 px-5 pt-3"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <TextInput
            value={text}
            onChangeText={v => {
              setText(v);
              typist.onInput(v);
            }}
            placeholder="Nhập tin nhắn"
            placeholderTextColor={COLORS.placeholder}
            multiline
            maxLength={MESSAGE_MAX_LENGTH}
            accessibilityLabel="Nhập tin nhắn"
            className="flex-1 px-5 py-3.5 text-base rounded-3xl bg-card text-foreground font-jakarta"
            style={styles.input}
          />
          <Pressable
            onPress={submit}
            disabled={!canSend}
            accessibilityLabel="Gửi"
            className={`items-center justify-center rounded-full w-[52px] h-[52px] bg-foreground ${
              canSend ? '' : 'opacity-40'
            }`}
          >
            {sending ? (
              <ActivityIndicator size="small" color={COLORS.background} />
            ) : (
              <ArrowUp size={22} color={COLORS.background} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ChatRoomScreen;

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  input: { maxHeight: 120 },
  // ListEmptyComponent của FlatList inverted bị lật ngược → lật lại
  flip: { transform: [{ scaleY: -1 }] },
});
