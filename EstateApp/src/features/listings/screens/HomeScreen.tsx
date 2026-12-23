import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Search } from 'lucide-react-native';
import { FilterButton } from '../components/FilterButton';
import { COLORS } from '../../../shared/theme/colors';
import { getTabBarSpace } from '../../../shared/theme/layout';
import { ClientNavProp, ClientTabParamList } from '../../../navigation/types';
import { useAuthStore } from '../../auth/store/useAuthStore';
import ChatHeaderButton from '../../chat/components/ChatHeaderButton';
import NotificationBellButton from '../../notifications/components/NotificationBellButton';
import Chip from '../components/Chip';
import ListingCard from '../components/ListingCard';
import LocationCard from '../components/LocationCard';
import SectionHeader from '../components/SectionHeader';
import { useListingSearch } from '../hooks/useListingSearch';
import { usePopularCities } from '../hooks/usePopularCities';
import { ListingType, PropertyType } from '../types/listing.types';
import { PROPERTY_TYPE_LABEL } from '../utils/listingLabels';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};

const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map(w => w[0]?.toUpperCase())
    .join('');

export const HomeScreen = () => {
  const navigation = useNavigation<ClientNavProp>();
  const insets = useSafeAreaInsets();
  const user = useAuthStore(s => s.user);
  const [listingType, setListingType] = useState<ListingType>('RENT');
  const [propertyType, setPropertyType] = useState<PropertyType | undefined>();

  const recommended = useListingSearch(
    { listingType, propertyType, sort: 'newest' },
    20,
  );
  const cities = usePopularCities(listingType);

  const openSearch = (
    params: Omit<NonNullable<ClientTabParamList['SearchTab']>, 'nonce'>,
  ) =>
    navigation.navigate('ClientTabs', {
      screen: 'SearchTab',
      params: { ...params, nonce: Date.now() },
    });

  const openList = (title: string, extra = {}) =>
    openSearch({
      title,
      filters: { listingType, propertyType, sort: 'newest', ...extra },
    });

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: getTabBarSpace(insets.bottom) }}
        refreshControl={
          <RefreshControl
            refreshing={recommended.refreshing}
            onRefresh={() => {
              recommended.refresh();
              cities.refresh();
            }}
            tintColor={COLORS.foreground}
          />
        }
      >
        <View className="flex-row items-center justify-between px-5 pt-2">
          <View className="flex-row items-center flex-1 gap-3">
            <View className="items-center justify-center w-12 h-12 rounded-full bg-foreground">
              <Text className="text-base text-primary-foreground font-jakarta-bold">
                {initials(user?.fullName)}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-sm text-muted-foreground font-jakarta">
                {greeting()},
              </Text>
              <Text
                numberOfLines={1}
                className="text-lg text-foreground font-jakarta-bold"
              >
                {user?.fullName}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-2">
            <ChatHeaderButton />
            <NotificationBellButton />
          </View>
        </View>

        <View className="flex-row items-center gap-3 px-5 mt-6">
          <Pressable
            onPress={() =>
              openSearch({ title: 'Tìm kiếm', autoFocus: true })
            }
            className="flex-row items-center flex-1 gap-3 px-5 py-4 rounded-full bg-card"
          >
            <Search size={20} color={COLORS.mutedForeground} />
            <Text className="text-base text-muted-foreground font-jakarta">
              Tìm phòng, căn hộ, nhà...
            </Text>
          </Pressable>
          <FilterButton
            size="lg"
            onPress={() => openSearch({ title: 'Tìm kiếm', openFilter: true })}
          />
        </View>

        <View className="flex-row p-1 mx-5 mt-5 rounded-full bg-secondary">
          {(
            [
              ['RENT', 'Thuê'],
              ['SALE', 'Mua'],
            ] as const
          ).map(([type, label]) => (
            <Pressable
              key={type}
              onPress={() => setListingType(type)}
              className={`flex-1 items-center py-3 rounded-full ${
                listingType === type ? 'bg-foreground' : ''
              }`}
            >
              <Text
                className={`text-base font-jakarta-semibold ${
                  listingType === type
                    ? 'text-primary-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-grow-0 mt-4"
          contentContainerClassName="gap-2 px-5"
        >
          <Chip
            label="Tất cả"
            active={!propertyType}
            onPress={() => setPropertyType(undefined)}
          />
          {(['ROOM', 'APARTMENT', 'HOUSE'] as const).map(t => (
            <Chip
              key={t}
              label={PROPERTY_TYPE_LABEL[t]}
              active={propertyType === t}
              onPress={() => setPropertyType(t)}
            />
          ))}
        </ScrollView>

        <View className="px-5 mt-7">
          <SectionHeader
            title="Gợi ý cho bạn"
            onAction={() => openList('Gợi ý cho bạn')}
          />
        </View>
        {recommended.loading ? (
          <ActivityIndicator className="my-16" color={COLORS.foreground} />
        ) : recommended.error ? (
          <Text className="px-5 my-6 text-sm text-destructive font-jakarta">
            {recommended.error}
          </Text>
        ) : recommended.items.length === 0 ? (
          <Text className="px-5 my-6 text-sm text-muted-foreground font-jakarta">
            Chưa có tin phù hợp.
          </Text>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={312}
            decelerationRate="fast"
            contentContainerClassName="gap-3 px-5 py-4"
          >
            {recommended.items.slice(0, 10).map(item => (
              <View key={item.id}>
                <ListingCard
                  listing={item}
                  onPress={() =>
                    navigation.navigate('PropertyDetail', {
                      id: item.id,
                      title: item.title,
                    })
                  }
                />
              </View>
            ))}
          </ScrollView>
        )}

        <View className="gap-3 px-5 mt-3">
          <SectionHeader title="Khu vực nổi bật" />
          {cities.loading ? (
            <ActivityIndicator className="my-8" color={COLORS.foreground} />
          ) : (
            (cities.data ?? []).map(city => (
              <LocationCard
                key={city.id}
                city={city}
                onPress={() => openList(city.name, { cityId: city.id })}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;
