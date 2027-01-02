# Xưởng Lean · Lộ trình thiết kế 12 màn

Mỗi màn đi qua cùng một quy trình: xác định quyết định của người chơi → làm bản chơi được → so kết quả với bản gốc → kiểm tương tác và bố cục → cập nhật tài liệu trước khi sang màn kế tiếp.

## Ngôn ngữ thiết kế

- **Trong ca:** bề mặt mô phỏng đậm, hàng chờ và nút thắt nổi bật, chỉ số gần nơi ra quyết định. Các trạng thái dùng cả chữ lẫn màu.
- **Sau ca:** bề mặt sáng, kết quả cần đọc trước đặt lên đầu. Biểu đồ ghi đơn vị, mốc so sánh, và kết luận có thể kiểm tra từ số liệu.
- **Điều khiển:** một hành động chính rõ theo trạng thái. Giữ khả năng chơi bằng bàn phím. Các màn sắp xếp có đường chọn → đặt bên cạnh kéo thả.
- **Học trong lúc chơi:** chỉ dẫn ngắn ngay tại điểm thao tác. Luật, công thức, và phân tích chuyên sâu có thể mở khi cần.
- Dùng lại kiểu chữ, trạng thái, khoảng cách, nút, nhãn KPI và phần kết quả. Mỗi màn có bố cục phù hợp với thao tác riêng.

## Thứ tự triển khai

| Màn | Quyết định trung tâm | Giao diện cần thiết kế | Kiểm tra trước khi sang màn kế |
|---|---|---|---|
| 1 · Đẩy/Kéo | Chạy cùng một điều kiện và điều chỉnh số thẻ/giới hạn chờ | Bàn điều hành bốn trạm, đồng hồ ca và so sánh Đẩy/Kéo | Chạy, tạm dừng, chạy nhanh, so sánh cùng seed. WIP, sản lượng, lead time và sao đối chiếu với bản gốc. |
| 2 · Kanban | Phân thẻ giữa bốn vòng | Sơ đồ vòng thẻ có siêu thị, nhu cầu, bộ đệm, bảng thử nhiều tuần | Thêm/bớt thẻ từng vòng, đổi tuần, chạy; không dùng nhầm kết quả cấu hình cũ. |
| 3 · 5S | Phân loại 18 món, chọn vị trí, làm sạch và chuẩn hóa | Bàn thao tác với các khu đích ghi sức chứa, trạng thái món đã chọn, tổng kết thời gian | Kéo/thả, chọn rồi đặt, trả đồ, giới hạn sức chứa, chạy 30 ngày; kiểm bằng chuột và màn nhỏ. |
| 4 · Cỡ lô | Tách lô sản xuất khỏi lô chuyển | Hai điều khiển đặt cạnh nhau, timeline ba trạm, mốc chiếc đầu và đơn hoàn tất | Lô 10 và 1, có/không đổi mã, đối chiếu timeline và số phút. |
| 5 · Cân bằng chuyền | Gán thao tác theo thứ tự và takt | Danh sách công việc, Yamazumi cùng đường takt, số người và cảnh báo vi phạm | Kéo hai chiều, chọn → đặt, bỏ gán. Đối chiếu phương án 5 người ở takt 60 giây. |
| 6 · Nút thắt | Chọn trạm và quyết định khai thác hay nâng cấp | Bản đồ chuyền, lịch sử lượt cải tiến, sản lượng và nơi nút thắt dịch chuyển | Dùng hết lượt, chạm ngưỡng CT, đổi nút thắt, đánh giá sản lượng sau cải tiến. |
| 7 · SMED | Phân loại nội/ngoại và chọn cải tiến | Timeline đổi khuôn, khay phân loại, thời gian dừng và ngân sách | Hoàn tất bốn vòng, loại phương án vi phạm, đối chiếu 96 → 35 phút. |
| 8 · Heijunka | Xếp thứ tự mã hàng và tồn đầu kỳ | Bảng lịch theo slot, nhu cầu theo mã, mốc giao và tồn cuối ca | Nhu cầu đều/không đều, đổi mã, thiếu hàng, tăng ca, tồn đúng mốc. |
| 9 · Andon | Nhìn tín hiệu, gọi hỗ trợ hoặc dừng | Trạm với tín hiệu có chữ, hai thao tác rõ ràng, timeline phản hồi | Đèn vàng/đỏ, bấm nhầm trạm, chặn lỗi và kết quả ca 90 giây. |
| 10 · OEE | Phân loại tổn thất, chọn cải tiến theo ngân sách | Bậc thời gian, Pareto và so A/P/Q trước–sau | Tính OEE, phân loại lại, chi phí, phân biệt tác động lên A/P/Q với OEE tổng. |
| 11 · VSM | Chọn giải pháp tương lai phù hợp nhu cầu và công suất | Hai sơ đồ hiện trạng/tương lai có cùng trục, timeline và bảng công suất | Kiểm bốn tình huống, pacemaker, FIFO, kanban, ngân sách và lead time. |
| 12 · DOE | Thiết kế thí nghiệm, đọc tương tác, xác nhận dự đoán | Luồng bắn thử → bảng chạy → hiệu ứng → mục tiêu xác nhận | Kiểm thứ tự chạy, số lượt, mô hình có tương tác và khả năng đạt mục tiêu. |

## Điều kiện hoàn tất một màn

1. Chơi được từ lúc mở màn đến lúc xem kết quả với cùng cơ chế mô phỏng, ngưỡng sao và dữ liệu đã lưu.
2. Đối chiếu ít nhất một ca chuẩn và một ca biên. Với mô phỏng ngẫu nhiên, dùng cùng seed/cấu hình.
3. Kiểm Chrome ở chiều rộng desktop khoảng 1440 px và mobile khoảng 390 px. Kiểm focus, đọc nhãn KPI, cuộn và điều khiển. Các màn kéo thả có ca riêng cho cả hai đường tương tác.
4. Phần kết quả trả lời được người chơi thay đổi gì, chỉ số nào chuyển biến, và chỉ số nào vượt hoặc hụt mục tiêu.
5. Đưa lên nhánh/preview trước khi cập nhật bản live. Nếu thao tác trình duyệt chưa được xác nhận, ghi rõ trong kết quả kiểm.

## Trạng thái

- Màn 1 đang được nâng cấp từ bản bàn điều hành đã triển khai. Các màn 2–12 sẽ triển khai theo thứ tự ở trên.
