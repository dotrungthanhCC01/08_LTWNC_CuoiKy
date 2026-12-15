import { useAsync } from '../../../shared/hooks/useAsync';
import { listingsApi } from '../api/listings.api';
import { City, ListingType } from '../types/listing.types';

export type PopularCity = City & { total: number; coverImageUrl: string | null };

// "Khu vực nổi bật": mỗi tỉnh/thành hỏi BE 1 tin (pageSize=1) để lấy tổng số tin + ảnh bìa,
// rồi xếp tỉnh nhiều tin lên trước. BE chưa có API thống kê nên ghép ở app.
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
