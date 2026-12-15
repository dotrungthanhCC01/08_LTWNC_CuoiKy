// Khung response chung của MỌI service BE (response-envelope.interceptor + all-exceptions.filter).
// Kiểu dữ liệu của từng chức năng chỉ cần mô tả phần `data`.

export type ResponseMeta = {
  // Trùng header X-Request-ID — báo lỗi cho nhóm BE thì gửi kèm mã này
  correlationId: string;
  timestamp: string;
  // Chỉ có khi API trả danh sách phân trang
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
};

// Thành công: { data, meta }
export type ApiSuccess<T> = {
  data: T;
  meta: ResponseMeta;
};

// Lỗi: { error, meta } — code dạng 'IDENTITY_INVALID_CREDENTIALS', message tiếng Việt
export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: ResponseMeta;
};

// Danh sách phân trang đã bóc khung: items + thông tin trang
export type PaginatedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
