# NHIỆM VỤ
Nâng cấp project hoạt hình dọc (three.js + canvas) của tôi theo bản mẫu trong thư mục này: nhân vật có khung xương, chuyển động mềm có trọng lượng, màu rực và ấm. Tất cả dựng bằng code, không dùng AI tạo video.

# TÀI LIỆU
- mau-5s/            bản mẫu ĐÃ ĐƯỢC TÔI DUYỆT. Đọc web/main.js trước khi viết bất cứ dòng nào
- mau-5s/ket-qua-mong-muon.mp4   đích cần đạt về chuyển động và màu
- quan-cafe/         bản sửa chuyển động cho cảnh quán (CHƯA thử trên engine thật); goc/ là bản cũ
- project/ của tôi   gồm engine.js, sets.js, toon.js, cast.js, cast5.js (nếu không thấy thì DỪNG và hỏi tôi)

Chạy bản mẫu (Node, `npm i playwright`, `npx playwright install chromium`, Python có numpy + soundfile, FFmpeg), trong mau-5s/:
    python3 au.py
    node shot.mjs                      # 300 khung vào frames/  (node shot.mjs 1,2.25,4 để xem vài mốc giây)
    node check.mjs                     # đo độ trượt chân và góc gối
    ffmpeg -y -framerate 60 -i frames/f%04d.jpg -i mix.wav -vf "eq=gamma=1.2:contrast=1.18:brightness=-0.02:saturation=0.92" -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -shortest out.mp4

# KỸ THUẬT CẦN GIỮ (đều có trong main.js)
1. Khung xương: IK hai đoạn cho chân (0.29 + 0.29) và tay; hướng gối theo hướng mặt; bàn chân đặt cố định, hông di chuyển. Nhân vật vẽ 2D đè lên các khớp 3D, có vật đổ bóng vô hình.
2. Lò xo (240 Hz, tính sẵn theo thời gian, không phụ thuộc thứ tự render): hông, ngực, đầu, tay, hướng quay; mỗi bộ phận tần số và độ giảm chấn khác nhau để trễ và quá đà. Đầu quay trước thân.
3. Diễn xuất: lấy đà -> hành động -> quá đà -> lắng. Đứng lên: chồm người, hông đưa về trước rồi mới nhấc. Ngồi: ngoái nhìn ghế, tay với ra sau, đẩy mông ra, chạm ghế có nhún, ghế nhích, cốc lắc, bụi nằm SAU lưng nhân vật.
4. Tay chân vẽ bằng đường cong (không gãy hai đoạn thẳng); đầu co giãn nhẹ theo vận tốc; có cổ.
5. Mặt đổi trong đúng 1 khung, giấu dưới cái chớp mắt; bóng trên mặt tính theo vị trí đèn thật.
6. Máy quay đẩy chậm một nhịp, không rung liên tục (chỉ một cú nhỏ khi va chạm).

# MÀU
- Đối chiếu bằng CIELAB (xem quan-cafe/grade.py): độ sáng giữa >= 52, vùng trắng >= 88, độ rực p90 52–68, độ ấm b khoảng +16, vùng tối nhất 3–18, bóng ngả tím (b vùng tối không dưới -10).
- Bản mẫu: tường xanh ngọc có sọc, thảm đỏ, sàn cam, nhân vật áo vàng mũ đỏ, đèn treo có quầng và vũng sáng, vệt nắng, bụi trong ánh sáng, đốm bóng cố định trên đầu và áo, viền đậm #1c0f2e.
- Bản mẫu CHƯA đạt hai mục: vùng tối nhất 31 và bóng -21. Hãy sửa bằng cách thêm bóng tiếp đất và tiền cảnh tối màu tím, không phủ tối cả khung.
- Với quán cà phê: giữ bảng màu quán ấm, chỉnh đèn trong sets.js trước, chỉ dùng grade.cube nếu vẫn thiếu. Không áp chồng cả hai rồi để cháy sáng.

# THỨ TỰ LÀM (xong mỗi bước thì DỪNG, gửi tôi video, chờ duyệt)
Bước 1. Chạy bản mẫu, xác nhận ra giống ket-qua-mong-muon.mp4.
Bước 2. Quán cà phê, chuyển động: thử cafe6_muot.js trên engine thật (chép vào project/web/ và project/, không ghi đè file cũ). Lỗi thì sửa.
Bước 3. Quán cà phê, khung xương: cho hai nhân vật gối, khuỷu, bàn chân bám đất; GIỮ những thứ tôi đã duyệt: thân vẽ phẳng như nhân vật gốc, tay nét viền đậm có ngón cái ôm mép giấy, đầu quay được, mặt tách mắt/mày/miệng, đổi mặt theo từ trong phụ đề và hành động xé giấy, máy bay xuyên cửa sổ rồi vòng quanh bàn.
Bước 4. Màu cho quán.
Bước 5. Chấm điểm: giao cho một agent khác CHƯA đọc mã, chỉ xem video, chấm thang 10 (chuyển động, tiếp xúc, che khuất, biểu cảm, bố cục, ánh sáng) và nêu tối đa 5 lỗi kèm mốc giây. Sửa rồi cho chấm lại.
Bước 6. Chỉ khi tôi đồng ý: đưa vào skill reborn-cartoon-short (cập nhật SKILL.md và project/, giữ quy trình canh giọng đọc và phụ đề tô từ).

# QUY TẮC
- Sao lưu trước khi sửa. Không xoá, không ghi đè file cũ.
- Cảnh quán giữ 30 khung/giây, 1080x1920; bản mẫu 5 giây là 60.
- Không Math.random trong khung hình; khung nào render riêng cũng phải ra giống nhau.
- Sau mỗi lần sửa phải trích khung và NHÌN trước khi báo xong. Báo thật những gì chưa đạt và chưa kiểm tra được (ví dụ âm thanh).
- Nhân vật và cảnh là của tôi hoặc tự vẽ, không sao chép của kênh khác.
