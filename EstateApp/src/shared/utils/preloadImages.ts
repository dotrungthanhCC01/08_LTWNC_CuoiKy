import { Image, ImageRequireSource } from 'react-native';

export const preloadImages = (sources: ImageRequireSource[], timeoutMs: number) =>
  Promise.race([
    Promise.all(
      sources
        .map(src => Image.resolveAssetSource(src)?.uri)
        .filter((uri): uri is string => !!uri?.startsWith('http'))
        .map(uri => Image.prefetch(uri).catch(() => false)),
    ).then(() => undefined),
    new Promise<void>(resolve => setTimeout(resolve, timeoutMs)),
  ]);
