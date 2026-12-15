import React from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { HeartOff } from 'lucide-react-native';
import {
  EmptyState,
  ErrorView,
  LoadingView,
} from '../../../shared/components/StateViews';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { getErrorMessage } from '../../../shared/utils/getErrorMessage';
import { ClientNavProp } from '../../../navigation/types';
import MasonryGrid from '../../listings/components/MasonryGrid';
import { favoritesApi } from '../api/favorites.api';
import { useFavoriteStore } from '../store/useFavoriteStore';

// Tab "Yêu thích": GET /favorites (mới lưu đứng trước)
const FavoritesScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const insets = useSafeAreaInsets();
  const { items, loaded, loading, error, load, reset } = useFavoriteStore();

  const clearAll = () =>
    Alert.alert('Xoá tất cả?', 'Bỏ toàn bộ tin khỏi danh sách yêu thích.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            await favoritesApi.clear();
            reset();
            load();
          } catch (e) {
            Alert.alert('Không xoá được', getErrorMessage(e));
          }
        },
      },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-3">
        <View>
          <Text className="text-2xl text-foreground font-jakarta-bold">Yêu thích</Text>
          <Text className="text-sm text-muted-foreground font-jakarta">
            {items.length} tin đã lưu
          </Text>
        </View>
        {items.length ? (
          <Pressable onPress={clearAll} hitSlop={8} className="px-4 py-2 rounded-full bg-card">
            <Text className="text-sm text-destructive font-jakarta-medium">Xoá tất cả</Text>
          </Pressable>
        ) : null}
      </View>

      {!loaded && loading ? (
        <LoadingView />
      ) : !loaded && error ? (
        <ErrorView message={error} onRetry={load} />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: getTabBarSpace(insets.bottom) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loaded && loading}
              onRefresh={load}
              tintColor={COLORS.foreground}
            />
          }
        >
          {items.length === 0 ? (
            <EmptyState
              icon={HeartOff}
              title="Chưa có tin yêu thích"
              description="Bấm biểu tượng trái tim trên tin đăng để lưu lại xem sau."
              actionLabel="Khám phá ngay"
              onAction={() => navigation.navigate('ClientTabs', { screen: 'SearchTab' })}
            />
          ) : (
            <MasonryGrid
              items={items}
              onPressItem={item =>
                navigation.navigate('PropertyDetail', { id: item.id, title: item.title })
              }
            />
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 8 },
});

export default FavoritesScreen;
