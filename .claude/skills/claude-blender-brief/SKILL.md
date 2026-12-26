---
name: claude-blender-brief
description: Soạn và sửa prompt tiếng Việt giao Claude dựng tài nguyên Blender cho reborn-cartoon-short, gồm từng cảnh, phong cách, xuất GLB, manifest và kiểm tra ảnh.
---

# Soạn brief Blender cho Claude

Tạo prompt tự chứa, có thể dán vào Claude. Mặc định chỉ soạn prompt. Chỉ gửi hoặc thực thi khi người dùng yêu cầu.

## Thu thập ngữ cảnh

- Đọc `SKILL.md` và hướng dẫn dự án áp dụng. Lấy tên tập, danh sách cảnh, đạo cụ và yêu cầu từ người dùng.
- Khi cần, tìm các đoạn liên quan trong `project/web/main.js`, script Blender và manifest có sẵn. Dùng tìm kiếm theo tên cảnh hoặc node. Với `web/sets.js` chỉ đọc dòng 1–25. Tuân thủ giới hạn đọc mã của dự án.
- Phân biệt tài nguyên đã có và tài nguyên cần dựng. Không tự đặt tọa độ hoặc góc camera là dữ kiện đã xác minh. Ghi rõ giả định khi thiếu thông tin.
- Đọc [mẫu brief](references/brief-template.md) để xây prompt. Điền theo tập hiện tại, bỏ phần không liên quan và thay mọi chỗ giữ chỗ trước khi gửi.

## Nội dung cần truyền đạt

- Nêu mục tiêu, phạm vi và các phần phải giữ nguyên. Chỉ rõ nguồn tham khảo, đường dẫn đầu ra mới và quy tắc giữ bản cũ.
- Mô tả vật liệu có màu, độ dày, cạnh bo, chi tiết cấu tạo và ánh sáng preview. Nêu cụ thể những gì phải tách node để hoạt họa.
- Theo từng cảnh, ghi đạo cụ, vị trí tương đối, hành động, mặt chữ và khoảng trống cho nhân vật 2.5D, phụ đề.
- Yêu cầu GLB đúng trục, pivot, tên node ổn định và giới hạn dung lượng. Manifest ghi kích thước, transform, pivot, mặt chữ và phần thay thế nếu có.
- Yêu cầu kiểm tra `project/web/assets/` trước khi dựng: báo cáo rõ món đã có sẵn (tái sử dụng, không tạo lại) và chỉ dựng món chưa có.
- Yêu cầu preview màu ở 9:16 và 16:9 ra thư mục tạm để tự xem, sửa lỗi rồi dọn gọn (không để ảnh preview PNG hay `.blend1` làm phình `project/web/assets/`). Báo phần chưa kiểm tra.
- Yêu cầu Claude dùng tích hợp Blender nếu thực sự có quyền truy cập. Nếu không có, yêu cầu cung cấp script chạy được và lệnh chạy, báo rõ chưa xuất file. Không khẳng định Claude đã tạo file khi chưa xác minh.

## Bàn giao

Trả prompt hoàn chỉnh trong một khối văn bản dễ sao chép. Nếu người dùng yêu cầu thực thi, dùng công cụ Claude có sẵn trong phạm vi được phép, kiểm tra kết quả và xác minh file trước khi báo hoàn thành. Không tự thay đổi mã video, nhân vật, âm thanh hoặc render full khi brief chỉ yêu cầu tài nguyên.
