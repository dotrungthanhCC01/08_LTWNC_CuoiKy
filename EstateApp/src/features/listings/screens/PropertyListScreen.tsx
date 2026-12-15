import React from 'react';
import { useRoute } from '@react-navigation/native';
import { ClientRoute } from '../../../navigation/types';
import ListingSearchView from '../components/ListingSearchView';

// Danh sách tin mở từ trang chủ ("Xem tất cả", bấm 1 tỉnh, ô tìm kiếm...) — có nút quay lại
const PropertyListScreen = () => {
  const { params } = useRoute<ClientRoute<'PropertyList'>>();
  return (
    <ListingSearchView
      title={params?.title}
      initialFilters={{ sort: 'newest', ...params?.filters }}
      autoFocus={params?.autoFocus}
      openFilter={params?.openFilter}
    />
  );
};

export default PropertyListScreen;
