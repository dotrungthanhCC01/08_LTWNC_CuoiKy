import { Building, Building2, DoorOpen, House, Trees } from 'lucide-react-native';

// Danh mục loại hình cho thanh lọc ngang ở Home (chuyển từ HomeScreen ra đây)
export const estateFilterOptions = {
  rent: [
    { id: 1, icon: House, title: 'Tất cả' },
    { id: 2, icon: DoorOpen, title: 'Phòng trọ' },
    { id: 3, icon: House, title: 'Nhà nguyên căn' },
    { id: 4, icon: Building, title: 'Chung cư mini' },
    { id: 5, icon: Building2, title: 'Chung cư cao cấp' },
  ],

  buy: [
    { id: 1, icon: House, title: 'Tất cả' },
    { id: 2, icon: Building2, title: 'Căn hộ chung cu' },
    { id: 3, icon: House, title: 'Nhà riêng' },
    { id: 6, icon: Trees, title: 'Đất nền' },
  ],
};
