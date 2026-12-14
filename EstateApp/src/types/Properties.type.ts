export type EstateType =
  | 'apartment'
  | 'house'
  | 'townhouse'
  | 'villa'
  | 'land'
  | 'room';

export type TransactionType = 'Đăng bán' | 'Cho thuê';

export type Estate = {
  id: string;
  image: any;
  title: string;
  location: string;

  price: number;
  transaction: TransactionType;
  category: EstateType;

  bedrooms: number;
  bathrooms: number;
  area: number;

  isRecommended?: boolean;
  isNew?: boolean;
  isPopular?: boolean;
  rating: number;

  tags: {
    name: string;
    icon: any;
  }[];
};
