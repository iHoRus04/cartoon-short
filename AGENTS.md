---
description: Quy tắc bắt buộc cho dự án video hoạt hình trùng sinh reborn-cartoon-short và kho âm thanh D:\sfx-bank.
---

# Quy tắc dự án `reborn-cartoon-short`

1. **Đọc `SKILL.md` trước khi làm**: Mọi tập video mới phải đọc và tuân thủ đầy đủ `./SKILL.md`, sửa tiếp từ mã nguồn có sẵn trong `./project/`, tuyệt đối không viết lại từ đầu.
2. **Bắt buộc dùng kho âm thanh `D:\sfx-bank\free-sfx-library`**:
   - Mọi hiệu ứng âm thanh (foley hành động, âm nền bối cảnh, tiếng chuyển cảnh `whoosh`, âm nhấn kịch tính `cinematic-hits`/`booms-and-bass`) và nhạc nền tùy chọn (`soundkit/music-beds`) phải ưu tiên tìm và lấy từ kho CC0 cục bộ tại `D:\sfx-bank\free-sfx-library` (tra cứu qua `D:\sfx-bank\free-sfx-library\CATALOG.csv`), trừ các loại âm thanh người dùng yêu cầu loại bỏ riêng ở từng tập.
   - Nạp file thật vào `project/audio.py` qua `bank_sfx('<path trong CATALOG.csv>')` hoặc copy vào `project/sfx/`. Chỉ dùng âm tổng hợp bằng `numpy` khi đã tra `CATALOG.csv` mà không có âm thanh phù hợp.
3. **Cổng duyệt bắt buộc trước khi xuất full**: Trước khi render toàn bộ video, luôn gửi bộ ảnh thử của từng cảnh (và clip thoại thử nếu có yêu cầu) đã tự kiểm tra không che mặt/cắt mép/xuyên vật thể, đợi người dùng duyệt rồi mới render full.
4. **Tiết kiệm token (chất lượng giữ nguyên)**:
   - Không đọc `project/web/engine.js`, `web/toon.js`, `web/paint.js`, `web/lib/*` khi làm tập thường. Với `web/sets.js` chỉ đọc dòng 1–25 (mục lục nhân vật/bối cảnh). Chỉ sửa `web/main.js` (kịch bản tập), `build.py`, `audio.py`, `shot.mjs` (chữ trên hình); chỉ đụng `web/cast.js`/`web/sets.js` khi cần nhân vật/bối cảnh mới.
   - Dùng `python project/pipeline.py analyze | lipsync | stills | export` thay cho chuỗi lệnh thủ công.
   - Tự kiểm tra ảnh thử bằng cách xem **1 ảnh** `project/stills/stills_grid.jpg`; chỉ mở `sXX.jpg` riêng khi một ô cần soi kỹ. Ảnh full-HD `sXX.jpg` vẫn gửi người dùng duyệt.
   - Không đọc lại cả file lớn sau khi sửa; dùng `Select-String` / đọc theo dòng.
