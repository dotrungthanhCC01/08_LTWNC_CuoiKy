import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageSourcePropType,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInRight,
  FadeOutLeft,
  Keyframe,
  SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { ArrowRight } from 'lucide-react-native';
import AppLogo from '../../../shared/components/AppLogo';
import PrimaryButton from '../../../shared/components/PrimaryButton';
import { COLORS } from '../../../shared/theme/colors';
import { AuthNavProp } from '../../../navigation/types';
import { useAuthStore } from '../store/useAuthStore';
import AuthFooterLink from '../components/AuthFooterLink';

const SLIDE_DURATION = 5000;
const EASE = Easing.out(Easing.cubic);

type Slide = {
  id: number;
  title: string;
  highlight: string;
  desc: string;
  images: [ImageSourcePropType, ImageSourcePropType, ImageSourcePropType];
};

const SLIDES: Slide[] = [
  {
    id: 1,
    title: 'Tìm ngôi nhà',
    highlight: 'mơ ước',
    desc: 'Mua hoặc thuê nhà dễ dàng, nhận thông báo tin mới và được hỗ trợ bất cứ lúc nào.',
    images: [
      require('../../../../assets/property2.jpg'),
      require('../../../../assets/property5.jpg'),
      require('../../../../assets/ImageHome5.jpg'),
    ],
  },
  {
    id: 2,
    title: 'Không gian sống',
    highlight: 'lý tưởng',
    desc: 'Phòng trọ, căn hộ cho thuê với vị trí thuận tiện, giá minh bạch và đầy đủ tiện nghi.',
    images: [
      require('../../../../assets/property3.jpg'),
      require('../../../../assets/property7.jpg'),
      require('../../../../assets/ImageHome2.jpg'),
    ],
  },
  {
    id: 3,
    title: 'Tổ ấm của bạn',
    highlight: 'bắt đầu',
    desc: 'Đặt lịch xem nhà, đặt cọc an toàn và quản lý mọi giao dịch ngay trên điện thoại.',
    images: [
      require('../../../../assets/property4.jpg'),
      require('../../../../assets/property8.jpg'),
      require('../../../../assets/ImageHome.jpg'),
    ],
  },
];

const PRELOAD_TIMEOUT = 20000;
let preloading: Promise<void> | null = null;
let preloaded = false;
const preloadSlideImages = () =>
  (preloading ??= Promise.race([
    Promise.all(
      SLIDES.flatMap(s => s.images)
        .map(img => Image.resolveAssetSource(img)?.uri)
        .filter((uri): uri is string => !!uri?.startsWith('http'))
        .map(uri => Image.prefetch(uri).catch(() => false)),
    ).then(() => undefined),
    new Promise<void>(resolve => setTimeout(resolve, PRELOAD_TIMEOUT)),
  ]).then(() => {
    preloaded = true;
  }));

const CARDS = [
  { rotate: '-9deg', style: { left: 0, top: 26 } },
  { rotate: '8deg', style: { right: 0, top: 6 } },
  { rotate: '0deg', style: { alignSelf: 'center' as const, top: 40 } },
];

const cardEnter = (rotate: string, i: number) =>
  new Keyframe({
    0: {
      opacity: 0,
      transform: [{ translateY: 28 }, { scale: 0.94 }, { rotate }],
    },
    100: {
      opacity: 1,
      transform: [{ translateY: 0 }, { scale: 1 }, { rotate }],
      easing: EASE,
    },
  })
    .duration(700)
    .delay(120 + i * 90);

const cardExit = (rotate: string) =>
  new Keyframe({
    0: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }, { rotate }] },
    100: {
      opacity: 0,
      transform: [{ translateY: -12 }, { scale: 1.03 }, { rotate }],
      easing: Easing.in(Easing.cubic),
    },
  }).duration(380);

const textEnter = (delay = 0) =>
  FadeInRight.duration(550).delay(delay).easing(EASE);
const textExit = FadeOutLeft.duration(280).easing(Easing.in(Easing.cubic));

const RING = 76;
const STROKE = 2;
const RADIUS = (RING - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const NextButton = ({
  progress,
  onPress,
}: {
  progress: SharedValue<number>;
  onPress: () => void;
}) => {
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.value),
  }));

  return (
    <Pressable onPress={onPress} hitSlop={6}>
      {({ pressed }) => (
        <View style={styles.ring}>
          <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              stroke={COLORS.border}
              strokeWidth={STROKE}
              fill="none"
            />
            <AnimatedCircle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              stroke={COLORS.foreground}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={CIRCUMFERENCE}
              animatedProps={ringProps}
              rotation={-90}
              origin={`${RING / 2}, ${RING / 2}`}
            />
          </Svg>
          <View
            className={`items-center justify-center w-14 h-14 rounded-full bg-foreground ${
              pressed ? 'opacity-80' : ''
            }`}
          >
            <ArrowRight size={22} color={COLORS.background} />
          </View>
        </View>
      )}
    </Pressable>
  );
};

const ProgressBar = ({
  state,
  timer,
}: {
  state: 'done' | 'active' | 'next';
  timer: SharedValue<number>;
}) => {
  const track = useAnimatedStyle(() => ({
    width: withTiming(state === 'active' ? 44 : 14, {
      duration: 400,
      easing: EASE,
    }),
  }));
  const fill = useAnimatedStyle(() => ({
    width:
      state === 'done' ? '100%' : state === 'next' ? '0%' : `${timer.value * 100}%`,
  }));
  return (
    <Animated.View style={[styles.bar, track]}>
      <Animated.View style={[styles.barFill, fill]} />
    </Animated.View>
  );
};

const OnboardingScreen = () => {
  const navigation = useNavigation<AuthNavProp>();
  const finishOnboarding = useAuthStore(state => state.finishOnboarding);
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  const timer = useSharedValue(0);
  const ring = useSharedValue(1 / SLIDES.length);

  const [ready, setReady] = useState(preloaded);
  useEffect(() => {
    let alive = true;
    preloadSlideImages().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    cancelAnimation(timer);
    timer.value = 0;
    timer.value = withTiming(1, {
      duration: SLIDE_DURATION,
      easing: Easing.linear,
    });
    ring.value = withTiming((index + 1) / SLIDES.length, {
      duration: 600,
      easing: EASE,
    });
    const next = setTimeout(
      () => setIndex(i => (i + 1) % SLIDES.length),
      SLIDE_DURATION,
    );
    return () => clearTimeout(next);
  }, [ready, index, timer, ring]);

  const goTo = (screen: 'Login' | 'Register') => {
    finishOnboarding();
    navigation.navigate(screen);
  };

  const handleNext = () => setIndex(i => (i + 1) % SLIDES.length);

  const indexRef = useRef(index);
  indexRef.current = index;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderRelease: (_, g) => {
          const i = indexRef.current;
          if (g.dx < -40 && i < SLIDES.length - 1) setIndex(i + 1);
          if (g.dx > 40 && i > 0) setIndex(i - 1);
        },
      }),
    [],
  );

  if (!ready) {
    return (
      <SafeAreaView className="items-center justify-center flex-1 gap-6 bg-background">
        <AppLogo size="lg" />
        <ActivityIndicator size="large" color={COLORS.foreground} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 px-6 bg-background">
      <Animated.View
        entering={FadeIn.duration(500)}
        className="flex-row items-center justify-between pt-2"
      >
        <AppLogo size="sm" />
        <Pressable
          onPress={() => goTo('Login')}
          className="px-4 py-2.5 rounded-full bg-card active:bg-secondary"
        >
          <Text className="text-sm text-foreground font-jakarta-medium">
            Bỏ qua
          </Text>
        </Pressable>
      </Animated.View>

      <View className="mt-8" style={styles.titleBox}>
        <Animated.View
          key={`t${slide.id}`}
          entering={textEnter()}
          exiting={textExit}
          style={StyleSheet.absoluteFill}
        >
          <Text className="text-[40px] leading-[48px] text-foreground font-jakarta-bold">
            {slide.title}
          </Text>
          <View className="self-start">
            <View style={styles.brush} className="bg-accent" />
            <Text className="px-1 text-[40px] leading-[48px] text-foreground font-jakarta-bold">
              {slide.highlight}
            </Text>
          </View>
        </Animated.View>
      </View>

      <View className="justify-center flex-1" {...pan.panHandlers}>
        <View style={styles.stack}>
          {slide.images.map((img, i) => (
            <Animated.View
              key={`${slide.id}-${i}`}
              entering={cardEnter(CARDS[i].rotate, i)}
              exiting={cardExit(CARDS[i].rotate)}
              style={[
                styles.card,
                CARDS[i].style,
                { transform: [{ rotate: CARDS[i].rotate }] },
              ]}
            >
              <Image source={img} style={styles.cardImage} />
            </Animated.View>
          ))}
        </View>
      </View>

      <View className="flex-row items-center gap-4">
        <Svg width={56} height={28} viewBox="0 0 56 28">
          <Path
            d="M0 14 H14 L19 4 L26 24 L32 9 L36 14 H56"
            stroke={COLORS.foreground}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
        <View className="flex-1" style={styles.descBox}>
          <Animated.View
            key={`d${slide.id}`}
            entering={textEnter(120)}
            exiting={textExit}
            style={StyleSheet.absoluteFill}
          >
            <Text className="text-base leading-6 text-muted-foreground font-jakarta">
              {slide.desc}
            </Text>
          </Animated.View>
        </View>
      </View>

      <View className="flex-row items-center justify-between mt-6">
        <View className="flex-row gap-2">
          {SLIDES.map((s, i) => (
            <Pressable key={s.id} onPress={() => setIndex(i)} hitSlop={8}>
              <ProgressBar
                timer={timer}
                state={i < index ? 'done' : i === index ? 'active' : 'next'}
              />
            </Pressable>
          ))}
        </View>
        <NextButton progress={ring} onPress={handleNext} />
      </View>

      <PrimaryButton
        title="Tạo tài khoản"
        onPress={() => goTo('Register')}
        className="mt-6"
      />
      <View className="py-5">
        <AuthFooterLink
          text="Đã có tài khoản?"
          action="Đăng nhập"
          onPress={() => goTo('Login')}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  titleBox: { height: 100 },
  descBox: { height: 72 },
  brush: {
    position: 'absolute',
    left: -4,
    right: -6,
    top: 14,
    bottom: 2,
    borderRadius: 10,
    transform: [{ rotate: '-2deg' }],
  },
  stack: { height: 260, width: '100%' },
  card: {
    position: 'absolute',
    width: '52%',
    aspectRatio: 0.82,
    borderRadius: 28,
    borderWidth: 5,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  cardImage: { width: '100%', height: '100%', borderRadius: 22 },
  bar: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: COLORS.border,
  },
  barFill: { height: '100%', backgroundColor: COLORS.foreground },
  ring: {
    width: RING,
    height: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default OnboardingScreen;
