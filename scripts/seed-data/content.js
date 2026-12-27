// Dữ liệu mẫu nội dung Marketing (F34, F35) – nhóm tự viết, không sao chép website khác.
// - posts: 4 bài kinh nghiệm trước đây viết cứng trong public/tin-tuc.html, chuyển vào bảng bai_viet.
//   Quy ước noi_dung (BR-12): dòng trống = đoạn mới, "- " = gạch đầu dòng, "## " = tiêu đề nhỏ.
// - banners: 3 slide trang chủ trước đây viết cứng trong public/index.html, chuyển vào bảng banner.
// Ảnh dùng ảnh có sẵn trong public/images/ (nguồn ghi ở public/images/CREDITS.md).

const posts = [
  {
    slug: 'balo-chuyen-2-ngay-1-dem',
    tieu_de: 'Balo cho chuyến 2 ngày 1 đêm: mang đủ mà không nặng',
    chuyen_muc: 'Chuẩn bị',
    anh_dai_dien: '/images/tours/camping.svg',
    tom_tat: 'Balo càng nhẹ, bạn càng còn sức ngắm cảnh. Nguyên tắc chung: mỗi món đồ phải có lý do để lên núi, và tổng trọng lượng nên dưới khoảng một phần năm cân nặng cơ thể.',
    noi_dung: `Balo càng nhẹ, bạn càng còn sức ngắm cảnh. Nguyên tắc chung: mỗi món đồ phải có lý do để lên núi, và tổng trọng lượng nên dưới khoảng một phần năm cân nặng cơ thể.

## Danh sách nên mang
- Giày: giày leo núi hoặc giày chạy địa hình đế bám, đã đi quen ít nhất vài buổi. Không mang giày mới tinh lên núi.
- Quần áo theo lớp: áo thấm hút mồ hôi, áo giữ ấm mỏng, áo khoác gió/mưa. Tránh quần jean vì nặng và lâu khô.
- Nước: 1,5–2 lít cho ngày đi bộ, chia thành hai bình để cân balo.
- Đồ ăn nhẹ: chuối, lương khô, hạt, kẹo gừng – ăn ít một, ăn đều.
- Đèn đội đầu và pin dự phòng, kể cả khi lịch trình không đi đêm.
- Túi y tế cá nhân: băng dán, thuốc bạn đang dùng hằng ngày, kem chống côn trùng.
- Túi nilon gom rác và túi chống nước cho điện thoại, giấy tờ.

Thiếu gậy trekking, lều hay túi ngủ? Bạn có thể thuê kèm khi đặt tour, giá tính cho cả chuyến.`,
  },
  {
    slug: 'chon-tour-theo-suc',
    tieu_de: 'Chọn tour theo sức: đọc hiểu quãng đường và độ cao',
    chuyen_muc: 'Chọn tour',
    anh_dai_dien: '/images/tours/hiking.svg',
    tom_tat: 'Hai con số quan trọng nhất trên mỗi tour là quãng đường và độ cao tích lũy. Hiểu chúng, bạn sẽ không bị "ngợp" giữa đường.',
    noi_dung: `Hai con số quan trọng nhất trên mỗi tour là quãng đường và độ cao tích lũy. Hiểu chúng, bạn sẽ không bị "ngợp" giữa đường.

## Đọc hai con số
- Độ cao tích lũy là tổng số mét bạn phải leo lên trong cả chuyến, không phải độ cao của đỉnh. Leo 800 m mệt hơn nhiều so với đi bộ 8 km đường bằng.
- Trekaholic xếp Dễ khi dưới 10 km và dưới 500 m; Trung bình khi 10–20 km hoặc 500–1.000 m; Khó khi trên 20 km hoặc trên 1.000 m. Hai chỉ số khác mức thì lấy mức cao hơn.

## Chọn cấp độ
- Mới bắt đầu? Chọn tour Dễ, 1 ngày hoặc 2N1Đ. Nếu bạn đi bộ thoải mái 5–6 km trong thành phố, tour Dễ là vừa sức.
- Muốn lên Trung bình? Tập leo cầu thang hoặc chạy bộ đều 3 buổi mỗi tuần trong khoảng một tháng trước chuyến đi.
- Tour Khó dành cho người đã quen đi núi nhiều ngày và mang balo nặng.

Vẫn phân vân? Gửi yêu cầu ở trang Tư vấn, đội ngũ sẽ gợi ý cung đường hợp với bạn. Bảng cấp độ đầy đủ có ở trang Giới thiệu.`,
  },
  {
    slug: 'di-rung-an-toan-7-thoi-quen',
    tieu_de: 'Đi rừng an toàn: 7 thói quen nhỏ nên nhớ',
    chuyen_muc: 'An toàn',
    anh_dai_dien: '/images/tours/trekking.svg',
    tom_tat: 'Phần lớn sự cố trên núi đến từ chủ quan. Những thói quen dưới đây không tốn công nhưng giúp cả đoàn yên tâm hơn.',
    noi_dung: `Phần lớn sự cố trên núi đến từ chủ quan. Những thói quen dưới đây không tốn công nhưng giúp cả đoàn yên tâm hơn.

- Báo lịch trình cho người thân trước khi đi: tên tour, ngày về, số điện thoại trưởng đoàn.
- Đi đúng đường mòn, không tách đoàn đi tắt; luôn giữ người đi sau trong tầm nhìn.
- Nghỉ ngắn, nghỉ đều: mỗi 45–60 phút dừng vài phút uống nước, đừng đợi khát mới uống.
- Theo dõi thời tiết và nghe theo hướng dẫn viên khi được yêu cầu quay lại hoặc dừng sớm.
- Cẩn thận ở đoạn dốc trơn, suối và mỏm đá; không đứng sát mép để chụp ảnh.
- Nói ngay khi thấy mệt, chóng mặt hay đau chân. Báo sớm luôn dễ xử lý hơn.
- Lưu liên hệ khẩn cấp trong hồ sơ và cho từng người đi khi đặt tour.`,
  },
  {
    slug: 'cam-trai-khong-de-lai-dau-vet',
    tieu_de: 'Cắm trại không để lại dấu vết',
    chuyen_muc: 'Đi có trách nhiệm',
    anh_dai_dien: '/images/tours/camping.svg',
    tom_tat: 'Cung đường đẹp là nhờ những người đi trước giữ gìn. Đến lượt mình, hãy để lại nơi cắm trại sạch như lúc mới tới.',
    noi_dung: `Cung đường đẹp là nhờ những người đi trước giữ gìn. Đến lượt mình, hãy để lại nơi cắm trại sạch như lúc mới tới.

- Mang rác xuống núi, kể cả vỏ trái cây và đầu lọc thuốc lá.
- Hạn chế đồ nhựa dùng một lần: mang bình nước, hộp đựng đồ ăn dùng lại được.
- Dựng lều ở chỗ đã có sẵn, không phát quang cây cối hay đào rãnh.
- Không đốt lửa ngoài khu vực được phép; dập tắt hoàn toàn trước khi rời đi.
- Giữ yên lặng vào buổi tối, không dùng loa lớn, để thiên nhiên và người xung quanh được nghỉ ngơi.
- Không hái hoa, bẻ cành, cho thú hoang ăn; chỉ mang về ảnh và kỷ niệm.`,
  },
];

// thu_tu nhỏ hiện trước; trang_thai 'bat'; không giới hạn thời gian
const banners = [
  {
    phu_de: 'Chọn đúng sức mình', tieu_de: 'Mỗi cung đường đều có số liệu rõ ràng',
    mo_ta: 'Quãng đường, độ cao tích lũy và cấp độ Dễ – Trung bình – Khó giúp bạn biết trước tour có hợp thể lực không.',
    anh: '/images/fansipan-dinh.jpg', lien_ket: '/#cap-do', chu_nut: 'Xem cấp độ', thu_tu: 1,
  },
  {
    phu_de: 'Biết ngay còn chỗ', tieu_de: 'Lịch khởi hành cập nhật số chỗ trống',
    mo_ta: 'Chọn đợt còn chỗ, hệ thống giữ chỗ cho bạn 15 phút trong lúc thanh toán.',
    anh: '/images/ta-nang-phan-dung.jpg', lien_ket: '/tours', chu_nut: 'Xem tour', thu_tu: 2,
  },
  {
    phu_de: 'Đi theo nhóm riêng', tieu_de: 'Công ty, lớp học muốn đi tour riêng?',
    mo_ta: 'Để lại số người và thời gian dự kiến, đội ngũ Trekaholic sẽ liên hệ tư vấn.',
    anh: '/images/lao-than.jpg', lien_ket: '/tu-van', chu_nut: 'Gửi yêu cầu', thu_tu: 3,
  },
];

module.exports = { posts, banners };
