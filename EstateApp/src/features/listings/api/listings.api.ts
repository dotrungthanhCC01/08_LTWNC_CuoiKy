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

// API tin đăng — service listing (/api/v1/listings, /cities, /districts) + hồ sơ công khai (identity)
export const listingsApi = {
  // Tìm kiếm (công khai): chỉ tin đã duyệt, không ẩn. Trả kèm phân trang.
  search: ({ amenities, ...params }: ListingSearchParams = {}) =>
    apiRequestPaginated<ListingSummary>('/listings', {
      query: {
        ...params,
        // BE nhận CSV: amenities=WIFI,PARKING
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

  // Tên + SĐT người đăng tin (không có email)
  owner: (userId: string) =>
    apiRequest<PublicOwner>(`/users/${userId}/public`, { auth: false }),
};
