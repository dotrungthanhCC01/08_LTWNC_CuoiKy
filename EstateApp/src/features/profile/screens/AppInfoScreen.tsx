import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import ScreenHeader from '../../../shared/components/ScreenHeader';
import { SharedRoute } from '../../../navigation/types';
import { APP_INFO } from '../constants/appInfo';

const AppInfoScreen = () => {
  const { kind } = useRoute<SharedRoute<'AppInfo'>>().params;
  const info = APP_INFO[kind];

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScreenHeader title={info.title} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-4 px-5 pt-2 pb-10"
      >
        <Text className="text-sm leading-6 text-muted-foreground font-jakarta">
          {info.desc}
        </Text>
        {info.sections.map(section => (
          <View
            key={section.heading}
            className="gap-1.5 p-4 border rounded-2xl bg-card border-border"
          >
            <Text className="text-base text-foreground font-jakarta-semibold">
              {section.heading}
            </Text>
            <Text className="text-sm leading-6 text-muted-foreground font-jakarta">
              {section.body}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

export default AppInfoScreen;
