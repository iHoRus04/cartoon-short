# Mẫu brief Blender

Điền theo ngữ cảnh thực tế. Các dòng trong ngoặc vuông là chỗ cần thay.

```text
Bạn đang làm dự án [đường dẫn dự án, vd: D:\reborn-cartoon-short].

NHIỆM VỤ
Kiểm tra đồ 3D có sẵn và chỉ dựng mới các [HERO PROP 3D] còn thiếu cho tập “[tên tập]” bằng Blender Python. Xuất file thật khi có công cụ và quyền truy cập local.

0. KIỂM TRA ĐỒ 3D CÓ SẴN TRƯỚC KHI DỰNG (BẮT BUỘC)
- Quét toàn bộ thư mục project/web/assets/ (gồm common/, sets/ và các thư mục tập trước như united_v2/, ronaldo_v2/).
- Đối chiếu với danh sách vật thể ở mục 3 và báo cáo rõ 2 nhóm trước khi dựng:
  1) Đã có sẵn (BỎ QUA, KHÔNG dựng lại): tên món + đường dẫn .glb hiện có để tái sử dụng.
  2) Chưa có (CẦN DỰNG MỚI): chỉ dựng và xuất những món chưa tồn tại.
- Nếu tất cả đã có sẵn thì chỉ báo cáo danh sách đường dẫn tái sử dụng và dừng, không tạo file trùng.

1. ĐỌC DỰ ÁN
- Đọc SKILL.md, project/STRUCTURE.md và các hướng dẫn áp dụng.
- Tham khảo [script Blender, manifest hoặc đoạn main.js liên quan].
- Không đọc engine.js, toon.js, paint.js, web/lib/*; sets.js chỉ dòng 1–25.
- Giữ nguyên nhân vật 2.5D, rig, IK, hoạt ảnh, kịch bản và âm thanh.

2. PHONG CÁCH & MÀU SẮC
- Stylized cartoon 3D đồng bộ, hình khối rõ, cạnh bo mềm, độ dày thật.
- Dùng bảng màu chung [màu phù hợp tập — ưu tiên sáng tươi/dịu, không bệt tối]; vật liệu màu phẳng, roughness khoảng 0.55–0.85, kim loại phản sáng nhẹ.
- Thêm đế, khung, đường ráp, bản lề hoặc chi tiết cấu tạo khi phù hợp. Tránh hộp sơ sài.
- Không logo, nhà tài trợ, không bake ánh sáng hay viền mực vào texture.

3. DỰNG THEO CẢNH (chỉ dựng những món chưa có ở bước 0)
[Mỗi cảnh ghi tên, đạo cụ, kích thước/vị trí dự kiến theo trục Three.js, hành động, node cần tách để chuyển động, mặt chữ canvas và chỗ đứng nhân vật 2.5D.]

4. TƯƠNG THÍCH THREE.JS
- Blender Z-up → glTF Y-up, mặt trước hướng +Z trong Three.js.
- Origin ở tâm đáy (0, 0, 0) khi phù hợp, pivot đúng khớp/trục chuyển động; tên node tiếng Anh rõ ràng, ổn định.
- Tách riêng bộ phận chuyển động (cánh cửa, đĩa cân, mảnh vỡ, màn hình...). Chừa mặt chữ phẳng (Plane/mặt tách riêng) khi cần vẽ CanvasTexture.
- Ưu tiên mỗi file .glb dưới 2 MB. Không để kính/lưới chắn hoặc gây lỗi viền mực.

5. BÀN GIAO GỌN NHẸ
- Script dựng (.py) và file nguồn (.blend) lưu tại project/blender/[tên_file]. (Xóa file backup .blend1 thừa nếu phát sinh.)
- Xuất file .glb mới và manifest.json tại project/web/assets/[ten_tap]/ (đồ dùng chung nhiều tập xuất vào project/web/assets/common/). Giữ nguyên các file hiện có.
- Manifest ghi rõ: tên file, dung lượng (bytes), kích thước XYZ & bbox theo Three.js, origin, pivot, moving_nodes, text_surfaces (center, normal, size_m) và ghi chú tích hợp.
- KHÔNG để lại ảnh preview PNG/contact_sheet trong project/web/assets/ (xem mục 6).

6. KIỂM TRA HÌNH ẢNH
- Render preview màu + ánh sáng đầy đủ (9:16 và 16:9) ra thư mục tạm (vd: project/blender/_tmp_preview/) để tự kiểm tra: màu sắc, mesh hở/lật mặt, xuyên vật thể, pivot chuyển động và khoảng trống cho nhân vật 2.5D + phụ đề.
- Sửa hết lỗi phát hiện được rồi xuất lại .glb chuẩn; sau khi kiểm tra xong thì xóa thư mục ảnh preview tạm (hoặc chỉ giữ 1 ảnh contact sheet nhỏ trong project/blender/ nếu người dùng yêu cầu xem).

7. GIỚI HẠN
- Chỉ kiểm tra, dựng và xuất tài nguyên Blender (.py, .blend, .glb, manifest.json).
- Không sửa mã video Three.js, nhân vật 2.5D, âm thanh hoặc render full video.
- Không ghi đè tài nguyên đang dùng của các tập trước.

Dùng Blender integration / Execute Python Code nếu có quyền truy cập dự án. Nếu thiếu quyền, cung cấp script hoàn chỉnh và lệnh chạy. Cuối cùng báo cáo rõ: (a) danh sách đồ đã có sẵn được tái sử dụng, (b) đường dẫn + dung lượng từng file .glb mới tạo, và (c) các điểm chưa xác minh (nếu có).
```
