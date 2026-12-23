import { ImageRequireSource } from 'react-native';
import { preloadImages } from '../../../shared/utils/preloadImages';

export const SLIDE_IMAGES: [ImageRequireSource, ImageRequireSource, ImageRequireSource][] = [
  [
    require('../../../../assets/property2.jpg'),
    require('../../../../assets/property5.jpg'),
    require('../../../../assets/ImageHome5.jpg'),
  ],
  [
    require('../../../../assets/property3.jpg'),
    require('../../../../assets/property7.jpg'),
    require('../../../../assets/ImageHome2.jpg'),
  ],
  [
    require('../../../../assets/property4.jpg'),
    require('../../../../assets/property8.jpg'),
    require('../../../../assets/ImageHome.jpg'),
  ],
];

let preloading: Promise<void> | null = null;
let preloaded = false;

export const onboardingImagesReady = () => preloaded;

export const preloadOnboardingImages = () =>
  (preloading ??= preloadImages(SLIDE_IMAGES.flat(), 20000).then(() => {
    preloaded = true;
  }));
