import React from 'react';
import { RouteProp, useRoute } from '@react-navigation/native';
import { ClientTabParamList } from '../../../navigation/types';
import ListingSearchView from '../components/ListingSearchView';

const SearchScreen = () => {
  const { params } = useRoute<RouteProp<ClientTabParamList, 'SearchTab'>>();
  return (
    <ListingSearchView
      key={params?.nonce}
      inTab
      title={params?.title ?? 'Tìm kiếm'}
      initialFilters={{ sort: 'newest', ...params?.filters }}
      autoFocus={params?.autoFocus}
      openFilter={params?.openFilter}
    />
  );
};

export default SearchScreen;
