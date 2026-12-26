---
description: Quy tắc bắt buộc cho dự án video hoạt hình trùng sinh reborn-cartoon-short và kho âm thanh D:\sfx-bank.
---

# Quy tắc dự án `reborn-cartoon-short`

1. **Đọc `SKILL.md` trước khi làm**: Mọi tập video mới phải đọc và tuân thủ đầy đủ `./SKILL.md`, sửa tiếp từ mã nguồn có sẵn trong `./project/`, tuyệt đối không viết lại từ đầu.
2. **Bắt buộc dùng kho âm thanh `D:\sfx-bank\free-sfx-library`**:
   - Mọi hiệu ứng âm thanh (foley hành động, âm nền bối cảnh, tiếng chuyển cảnh `whoosh`, âm nhấn kịch tính `cinematic-hits`/`booms-and-bass`) và nhạc nền tùy chọn (`soundkit/music-beds`) phải ưu tiên tìm và lấy từ kho CC0 cục bộ tại `D:\sfx-bank\free-sfx-library` (tra cứu qua `D:\sfx-bank\free-sfx-library\CATALOG.csv`), trừ các loại âm thanh người dùng yêu cầu loại bỏ riêng ở từng tập.
   - Nạp file thật vào `project/audio.py` qua `bank_sfx('<path trong CATALOG.csv>')` hoặc copy vào `project/sfx/`. Chỉ dùng âm tổng hợp bằng `numpy` khi đã tra `CATALOG.csv` mà không có âm thanh phù hợp.
3. **Cổng duyệt bắt buộc trước khi xuất full**: Trước khi render toàn bộ video, luôn gửi bộ ảnh thử của từng cảnh (và clip thoại thử nếu có yêu cầu) **kèm bảng đối chiếu số liệu** (mốc thời gian, độ sáng `mean Y`/`p1`, `colorqa`, tỷ lệ nhạc nền `dB`, xác nhận không che mặt/cắt mép/xuyên vật thể), đợi người dùng duyệt rồi mới render full.
4. **Tiết kiệm token (chất lượng giữ nguyên)**:
   - Không đọc `project/web/engine.js`, `web/toon.js`, `web/paint.js`, `web/lib/*` khi làm tập thường. Với `web/sets.js` chỉ đọc dòng 1–25 (mục lục nhân vật/bối cảnh). Chỉ sửa `web/main.js` (kịch bản tập), `build.py`, `audio.py`, `shot.mjs` (chữ trên hình); chỉ đụng `web/cast.js`/`web/sets.js` khi cần nhân vật/bối cảnh mới.
   - Dùng `python project/pipeline.py --ep <tên_tập> analyze | lipsync | stills | export` thay cho chuỗi lệnh thủ công (pipeline tự dọn `frames/` sau khi xuất xong).
   - Tự kiểm tra ảnh thử bằng cách xem **1 ảnh** `stills/stills_grid.jpg`; chỉ mở `sXX.jpg` riêng khi một ô cần soi kỹ. Ảnh full-HD `sXX.jpg` vẫn gửi người dùng duyệt.
   - Không đọc lại cả file lớn sau khi sửa; dùng `Select-String` / đọc theo dòng.
5. **Ánh sáng sáng tươi, xuất hiện khớp giọng đọc & cấu trúc dùng chung**:
   - **Mặc định bối cảnh sáng tươi ban ngày / kem ấm (`mean Y ≈ 0.45–0.58`)** cho 70–80% tập; tuyệt đối không phủ nền navy/xám tối cả 5 cảnh — chỉ hạ tông tối/mưa ở đúng 1 cảnh buồn hoặc phản diện.
   - **Xuất hiện vật thể/nhân vật & đổi biểu cảm khớp đúng từng từ khóa giọng đọc (`subs.json`)**: không bày sẵn mọi thứ đứng im từ đầu cảnh; dùng lò xo `240 Hz` (pop/đáp/xếp chồng/chạy số) kèm đổi biểu cảm mặt (`smirk`, `smile`, `cheer`, `frown`, `grit`, `surprise`, `sweat`, nhướng mày) giấu dưới chớp mắt `periodicBlink` và cử chỉ tay IK phù hợp từng câu.
   - **Không nhân bản thư viện vào từng tập**: dùng chung `project/web/` (`engine.js`, `lib/`, `puppet25d.js`), kho nhân vật `project/web/characters/roster.js`, kho đồ 3D `project/web/assets/common/` và `project/asr/` (xem `project/STRUCTURE.md`).
6. **Chuẩn hoàn thiện cố định cho mọi tập (từ Tập 3 trở đi)**:
   - **Tóc 360° liền mạch không có đường viền cắt ngang ở góc 3/4 & nghiêng**: dùng hệ tóc hợp nhất trong `puppet25d.js` + `hair_and_faces.js` (chỉ viền mép ngoài đỉnh đầu, không vẽ đường kẻ cắt ngang giữa hai lớp tóc).
   - **Tư thế tay tự nhiên chuẩn giải phẫu**: bắt buộc dùng `naturalArms(cfg, x, z, yaw, 'relaxed' | 'crossed' | 'hips')` trong `project/web/characters/roster.js` cho tư thế nghỉ/khoanh tay/chống nạnh (tuyệt đối không để 2 bàn tay chụm gần cổ hoặc khuỷu tay gãy ống tay áo).
   - **1 khuôn mẫu thẻ kết duy nhất cố định (`project/web/endcard.js`)**: mọi tập dùng chung `window.drawEndCard(..., { dimAlpha: 0.66, ... })` với cùng 1 bố cục, vị trí nút `LIKE / SUBSCRIBE + chuông + bàn tay` và pill tập sau (không đổi sang bố cục thẻ kết khác).
   - **Chống chồng hình tuyệt đối (Zero-Overlap) & góc quay cận đạo cụ có chữ**: không để nhân vật/đèn bàn/đạo cụ che bảng số liệu hay chồng hình lên nhau; mọi tấm bảng/hồ sơ có nội dung quan trọng đặt trên bàn phải có góc quay đẩy tới/nhìn xuống rõ chữ.
   - **Khán giả sân vận động ăn mừng đúng phe đội nhà (hình + tiếng)**: mọi cảnh thi đấu trong sân vận động dùng `buildStadiumCrowd` / `updateStadiumCrowd` trong `project/web/stadium_crowd.js` để có nền khán giả hoạt hình mềm dịu phía sau; khi **đội nhà ghi bàn** thì khán đài đội nhà bật nhảy ăn mừng theo sóng **kèm tiếng khán giả sân vận động ăn mừng** qua `M.goal_home_cheer(t)` trong `project/sfx_presets.py` (lọc ấm mượt không lấn giọng đọc; còn khi đội khách ghi bàn thì chỉ góc khán đài đội khách bật nhảy nhẹ, khán đài đội nhà im lặng/ngồi thụp và không nổ tiếng hò reo đội nhà).
