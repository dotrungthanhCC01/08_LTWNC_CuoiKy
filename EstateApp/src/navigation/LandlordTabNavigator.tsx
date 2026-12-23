import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  LucideIcon,
  Plus,
  UserRound,
} from 'lucide-react-native';
import { LandlordTabParamList } from './types';
import TabIcon from '../shared/components/TabIcon';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT } from '../shared/theme/layout';
import { COLORS } from '../shared/theme/colors';
import LandlordDashboardScreen from '../features/landlord/screens/LandlordDashboardScreen';
import MyPropertiesScreen from '../features/landlord/screens/MyPropertiesScreen';
import OrdersScreen from '../features/landlord/screens/OrdersScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';

const Tab = createBottomTabNavigator<LandlordTabParamList>();

const EmptyScreen = () => null;

const renderIcon =
  (Icon: LucideIcon) =>
  ({ focused }: { focused: boolean }) =>
    (
      <TabIcon focused={focused} dotColor="#F8FAFC">
        <View className={`${focused ? 'bg-white rounded-xl p-1.5' : ''}`}>
          <Icon color={focused ? COLORS.dark : '#6B6B6B'} />
        </View>
      </TabIcon>
    );

const renderCreateIcon = () => (
  <View className="bg-white w-20 h-20 rounded-full flex items-center justify-center border-[8px] border-background -mt-10">
    <Plus size={30} color={COLORS.dark} />
  </View>
);

export const LandlordTabNavigator = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="DashboardTab"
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
          backgroundColor: COLORS.dark,
          borderTopWidth: 0, // bỏ viền xám mặc định, lộ rõ trên nền tối
        },
        tabBarItemStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          height: 68,
        },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={LandlordDashboardScreen}
        options={{ tabBarIcon: renderIcon(LayoutDashboard) }}
      />

      <Tab.Screen
        name="PropertiesTab"
        component={MyPropertiesScreen}
        options={{ tabBarIcon: renderIcon(Building2) }}
      />

      <Tab.Screen
        name="CreateTab"
        component={EmptyScreen}
        options={{ tabBarIcon: renderCreateIcon }}
        listeners={({ navigation }) => ({
          tabPress: e => {
            e.preventDefault();
            navigation.getParent()?.navigate('CreateProperty');
          },
        })}
      />

      <Tab.Screen
        name="OrdersTab"
        component={OrdersScreen}
        options={{ tabBarIcon: renderIcon(ClipboardList) }}
      />

      <Tab.Screen
        name="AccountTab"
        component={ProfileScreen}
        options={{ tabBarIcon: renderIcon(UserRound) }}
      />
    </Tab.Navigator>
  );
};

export default LandlordTabNavigator;
