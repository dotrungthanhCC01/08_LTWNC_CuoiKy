export const formatPrice = (price: number) => {
  if (price >= 1_000_000 && price < 1_000_000_000) {
    return (price / 1000000).toFixed(1).replace(/\.0$/, '') + ' Tr';
  }
  if (price >= 1_000_000_000) {
    return (price / 1000000000).toFixed(1).replace(/\.0$/, '') + ' T';
  }
  if (price >= 100_000 && price < 1_000_000) {
    return (price / 100000).toFixed(1).replace(/\.0$/, '') + ' K';
  }
  return price.toLocaleString('vi-VN') + ' ₫';
};

// Số tiền đầy đủ, không làm tròn: "350.000 đ". Dùng ở chỗ người dùng phải chuyển đúng số (đặt cọc, thanh toán)
export const formatVndFull = (vnd: number) => `${vnd.toLocaleString('vi-VN')} đ`;
