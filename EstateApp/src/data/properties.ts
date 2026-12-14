import { Bath, BedDouble, Ruler } from 'lucide-react-native';
import { Estate } from '../types/Properties.type';

export const sampleEstates: Estate[] = [
  {
    id: 'estate-101',
    image: require('../../assets/property1.jpg'),
    title: 'Vinhomes Grand Park Villa',
    location: 'Quận 9, TP. Hồ Chí Minh',

    price: 4500000000,
    transaction: 'Đăng bán',
    category: 'villa',

    bedrooms: 3,
    bathrooms: 2,
    area: 120,

    rating: 4.8,
    isPopular: true,
    isRecommended: true,

    tags: [
      { name: '3 giường', icon: BedDouble },
      { name: '2 phòng tắm', icon: Bath },
      { name: '120 m²', icon: Ruler },
    ],
  },

  {
    id: 'estate-102',
    image: require('../../assets/property2.jpg'),
    title: 'Masteri Thảo Điền Luxury',
    location: 'Quận 2, TP. Hồ Chí Minh',

    price: 2800000000,
    transaction: 'Đăng bán',
    category: 'apartment',

    bedrooms: 2,
    bathrooms: 2,
    area: 85,

    rating: 4.6,
    isPopular: true,

    tags: [
      { name: '2 giường', icon: BedDouble },
      { name: '2 phòng tắm', icon: Bath },
      { name: '85 m²', icon: Ruler },
    ],
  },

  {
    id: 'estate-103',
    image: require('../../assets/property3.jpg'),
    title: 'Modern Townhouse',
    location: 'Thủ Đức, TP. Hồ Chí Minh',

    price: 3500000000,
    transaction: 'Đăng bán',
    category: 'townhouse',

    bedrooms: 4,
    bathrooms: 3,
    area: 150,

    rating: 4.7,
    isNew: true,
    isRecommended: true,
    tags: [
      { name: '4 giường', icon: BedDouble },
      { name: '3 phòng tắm', icon: Bath },
      { name: '150 m²', icon: Ruler },
    ],
  },

  {
    id: 'estate-104',
    image: require('../../assets/property4.jpg'),
    title: 'Cozy Apartment',
    location: 'Bình Thạnh, TP. Hồ Chí Minh',

    price: 12000000,
    transaction: 'Cho thuê',
    category: 'apartment',

    bedrooms: 2,
    bathrooms: 1,
    area: 65,

    rating: 4.5,
    isNew: true,

    tags: [
      { name: '2 giường', icon: BedDouble },
      { name: '1 phòng tắm', icon: Bath },
      { name: '65 m²', icon: Ruler },
    ],
  },

  {
    id: 'estate-105',
    image: require('../../assets/property5.jpg'),
    title: 'Luxury Villa District 9',
    location: 'Quận 9, TP. Hồ Chí Minh',

    price: 35000000,
    transaction: 'Cho thuê',
    category: 'villa',

    bedrooms: 5,
    bathrooms: 4,
    area: 250,

    rating: 4.9,
    isPopular: true,

    tags: [
      { name: '5 giường', icon: BedDouble },
      { name: '4 phòng tắm', icon: Bath },
      { name: '250 m²', icon: Ruler },
    ],
  },

  {
    id: 'estate-106',
    image: require('../../assets/property6.jpg'),
    title: 'Student Mini Apartment',
    location: 'Gò Vấp, TP. Hồ Chí Minh',

    price: 4500000,
    transaction: 'Cho thuê',
    category: 'room',

    bedrooms: 1,
    bathrooms: 1,
    area: 30,

    rating: 4.3,
    isNew: true,
    isRecommended: true,

    tags: [
      { name: '1 giường', icon: BedDouble },
      { name: '1 phòng tắm', icon: Bath },
      { name: '30 m²', icon: Ruler },
    ],
  },

  {
    id: 'estate-107',
    image: require('../../assets/property7.jpg'),
    title: 'Family Private House',
    location: 'Quận 7, TP. Hồ Chí Minh',

    price: 6000000000,
    transaction: 'Đăng bán',
    category: 'house',

    bedrooms: 4,
    bathrooms: 3,
    area: 180,

    rating: 4.8,
    isPopular: true,

    tags: [
      { name: '4 giường', icon: BedDouble },
      { name: '3 phòng tắm', icon: Bath },
      { name: '180 m²', icon: Ruler },
    ],
  },

  {
    id: 'estate-108',
    image: require('../../assets/property8.jpg'),
    title: 'Affordable Student Room',
    location: 'Thủ Đức, TP. Hồ Chí Minh',

    price: 3000000,
    transaction: 'Cho thuê',
    category: 'room',

    bedrooms: 1,
    bathrooms: 1,
    area: 25,

    rating: 4.2,
    isNew: true,
    isRecommended: true,

    tags: [
      { name: '1 giường', icon: BedDouble },
      { name: '1 phòng tắm', icon: Bath },
      { name: '25 m²', icon: Ruler },
    ],
  },
];
