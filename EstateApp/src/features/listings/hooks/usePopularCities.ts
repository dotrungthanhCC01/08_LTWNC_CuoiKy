import { useAsync } from '../../../shared/hooks/useAsync';
import { listingsApi } from '../api/listings.api';
import { City, ListingType } from '../types/listing.types';

export type PopularCity = City & { total: number; coverImageUrl: string | null };

export const usePopularCities = (listingType?: ListingType, limit = 4) =>
  useAsync(async (): Promise<PopularCity[]> => {
    const cities = await listingsApi.cities();
    const stats = await Promise.all(
      cities.map(async city => {
        const res = await listingsApi.search({
          cityId: city.id,
          listingType,
          pageSize: 1,
        });
        return {
          ...city,
          total: res.total,
          coverImageUrl: res.items[0]?.coverImageUrl ?? null,
        };
      }),
    );
    return stats
      .filter(c => c.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, limit);
  }, [listingType, limit]);
