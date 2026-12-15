import React, { useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { X } from 'lucide-react-native';
import { toDeviceUrl } from '../../../shared/api/apiClient';
import { ClientRoute } from '../../../navigation/types';

// Xem ảnh toàn màn hình, vuốt ngang để chuyển ảnh
const ImageGalleryScreen = () => {
  const navigation = useNavigation();
  const { images, index = 0 } = useRoute<ClientRoute<'ImageGallery'>>().params;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(index);

  return (
    <View className="flex-1 bg-black">
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(uri, i) => `${i}-${uri}`}
        onMomentumScrollEnd={e =>
          setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <Image
            source={{ uri: toDeviceUrl(item) }}
            resizeMode="contain"
            style={{ width, height }}
          />
        )}
      />
      <View
        style={{ top: insets.top + 8 }}
        className="absolute flex-row items-center justify-between left-5 right-5"
      >
        <Text className="text-base text-white font-jakarta-semibold">
          {current + 1} / {images.length}
        </Text>
        <Pressable
          onPress={navigation.goBack}
          className="items-center justify-center rounded-full w-11 h-11 bg-white/15"
        >
          <X size={22} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
};

export default ImageGalleryScreen;
