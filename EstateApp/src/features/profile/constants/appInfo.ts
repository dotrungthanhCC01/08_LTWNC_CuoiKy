export type AppInfoKind = 'support' | 'terms';

type AppInfoContent = {
  title: string;
  desc: string;
  sections: { heading: string; body: string }[];
};

export const APP_INFO: Record<AppInfoKind, AppInfoContent> = {
  support: {
    title: 'Trung tâm hỗ trợ',
    desc: 'Câu hỏi thường gặp và cách liên hệ với Smart Estate',
    sections: [
      {
        heading: 'Làm sao để đặt lịch xem nhà?',
        body: 'Mở trang chi tiết bất động sản bạn quan tâm, bấm “Đặt lịch hẹn”, chọn ngày giờ phù hợp. Lịch hẹn sẽ xuất hiện trong mục Lịch hẹn ở trang Tài khoản.',
      },
      {
        heading: 'Tôi muốn đổi hoặc hủy lịch hẹn',
        body: 'Trong danh sách lịch hẹn, mở lịch có trạng thái “Đã đặt lịch” và bấm “Hủy lịch hẹn”. Để đổi giờ, bạn hủy lịch cũ rồi đặt lịch mới tại trang chi tiết bất động sản.',
      },
      {
        heading: 'Thông tin liên hệ của tôi được dùng thế nào?',
        body: 'Số điện thoại và email chỉ được gửi cho chủ nhà / môi giới của bất động sản bạn đặt lịch, để họ xác nhận và liên hệ trước buổi xem nhà.',
      },
      {
        heading: 'Liên hệ hỗ trợ',
        body: 'Email: support@smartestate.vn · Thời gian phản hồi: 8:00 – 21:00 các ngày trong tuần.',
      },
    ],
  },
  terms: {
    title: 'Điều khoản dịch vụ',
    desc: 'Áp dụng cho tài khoản Người dùng trên Smart Estate',
    sections: [
      {
        heading: '1. Tài khoản',
        body: 'Bạn chịu trách nhiệm về tính chính xác của thông tin cá nhân và bảo mật mật khẩu. Mỗi người chỉ nên sử dụng một tài khoản Người dùng.',
      },
      {
        heading: '2. Đặt lịch xem nhà',
        body: 'Lịch hẹn là cam kết giữa bạn và chủ nhà / môi giới. Vui lòng hủy trước ít nhất 2 giờ nếu không thể đến để tránh ảnh hưởng tới người khác.',
      },
      {
        heading: '3. Nội dung tin đăng',
        body: 'Smart Estate kiểm duyệt tin đăng nhưng không đảm bảo tuyệt đối về giá, pháp lý hay hiện trạng. Bạn nên kiểm tra kỹ giấy tờ trước khi giao dịch.',
      },
      {
        heading: '4. Quyền riêng tư',
        body: 'Dữ liệu của bạn được xử lý theo chính sách bảo mật của Smart Estate và chỉ chia sẻ cho bên liên quan khi bạn chủ động đặt lịch hoặc liên hệ.',
      },
      {
        heading: '5. Thay đổi điều khoản',
        body: 'Điều khoản có thể được cập nhật. Phiên bản mới có hiệu lực kể từ khi được đăng trên trang này.',
      },
    ],
  },
};
