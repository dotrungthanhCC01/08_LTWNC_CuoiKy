// Kiểu dữ liệu của feature "profile" — chép theo DTO bên BE (BE/services/.../dto)

// Body của PATCH /users/me (UpdateProfileDto). Email không sửa được.
export type UpdateProfileInput = {
  fullName?: string;
  // null = xoá số điện thoại
  phone?: string | null;
};
