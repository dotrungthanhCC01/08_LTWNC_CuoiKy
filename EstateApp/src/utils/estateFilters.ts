// ham ho tro loc du lieu mau trong tat cac cac propperties

import { sampleEstates } from '../data/properties';

export const getRecommendedEstates = () => {
  return sampleEstates.filter(item => item.isRecommended);
};

export const getPopularEstates = () => {
  return sampleEstates.filter(item => item.isPopular);
};

export const getNewestEstates = () => {
  return sampleEstates.filter(estate => estate.isNew);
};
