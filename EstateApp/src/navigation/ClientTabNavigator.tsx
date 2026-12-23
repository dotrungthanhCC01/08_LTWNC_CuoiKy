import React from 'react';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ClientTabParamList } from './types';
import { HomeScreen } from '../features/listings/screens/HomeScreen';
import SearchScreen from '../features/listings/screens/SearchScreen';
import FavoritesScreen from '../features/favorites/screens/FavoritesScreen';
import MapViewScreen from '../features/listings/screens/MapViewScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import {
  Heart,
  House,
  LucideIcon,
  MapPinned,
  Search,
  UserRound,
} from 'lucide-react-native';
import { View } from 'react-native';
import TabIcon from '../shared/components/TabIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from '../shared/theme/layout';

const Tab = createBottomTabNavigator<ClientTabParamList>();

const renderIcon =
  (Icon: LucideIcon) =>
  ({ focused }: { focused: boolean }) =>
    (
      <TabIcon focused={focused}>
        <View className={`${focused ? 'bg-[#1E1E1E] rounded-xl p-1.5' : ''}`}>
          <Icon color={focused ? '#F8FAFC' : '#D4D4D4'} />
        </View>
      </TabIcon>
    );

const renderHomeIcon = ({ focused }: { focused: boolean }) => (
  <TabIcon focused={focused}>
    <View className="bg-[#1E1E1E] w-20 h-20 rounded-full flex items-center justify-center border-[8px] border-[#F8FAFC] -mt-10">
      <House size={28} color="white" />
    </View>
  </TabIcon>
);

export const ClientTabNavigator = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: 'absolute',
          height: TAB_BAR_HEIGHT,
          marginBottom: insets.bottom + TAB_BAR_GAP,
          marginHorizontal: 20,
          paddingBottom: 0,
          paddingTop: 12,
          borderRadius: 24,
        },
        tabBarItemStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          height: 68,
        },
      }}
    >
      <Tab.Screen
        name="SearchTab"
        component={SearchScreen}
        options={{ tabBarIcon: renderIcon(Search) }}
      />

      <Tab.Screen
        name="FavoriteTab"
        component={FavoritesScreen}
        options={{ tabBarIcon: renderIcon(Heart) }}
      />

      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ tabBarIcon: renderHomeIcon }}
      />

      <Tab.Screen
        name="MapTab"
        component={MapViewScreen}
        options={{ tabBarIcon: renderIcon(MapPinned) }}
      />

      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ tabBarIcon: renderIcon(UserRound) }}
      />
    </Tab.Navigator>
  );
};

export default ClientTabNavigator;
