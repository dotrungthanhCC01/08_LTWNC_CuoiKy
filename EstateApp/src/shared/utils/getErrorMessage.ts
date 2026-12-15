// Lấy câu báo lỗi hiển thị được từ mọi kiểu lỗi (ApiError, Error, chuỗi...)
export const getErrorMessage = (
  error: unknown,
  fallback = 'Có lỗi xảy ra, vui lòng thử lại.',
) => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
};
