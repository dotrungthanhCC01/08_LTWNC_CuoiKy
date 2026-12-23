import {
  apiRequest,
  apiRequestPaginated,
} from '../../../shared/api/apiClient';
import {
  City,
  District,
  ListingDetail,
  ListingSearchParams,
  ListingSummary,
  PublicOwner,
} from '../types/listing.types';

export const listingsApi = {
  search: ({ amenities, ...params }: ListingSearchParams = {}) =>
    apiRequestPaginated<ListingSummary>('/listings', {
      query: {
        ...params,
        available: true,
        amenities: amenities?.length ? amenities.join(',') : undefined,
      },
      auth: false,
    }),

  detail: (id: string) =>
    apiRequest<ListingDetail>(`/listings/${id}`, { auth: false }),

  cities: () =>
    apiRequest<City[]>('/cities', { query: { pageSize: 50 }, auth: false }),

  districts: (cityId: string) =>
    apiRequest<District[]>('/districts', {
      query: { cityId, pageSize: 50 },
      auth: false,
    }),

  owner: (userId: string) =>
    apiRequest<PublicOwner>(`/users/${userId}/public`, { auth: false }),
};
