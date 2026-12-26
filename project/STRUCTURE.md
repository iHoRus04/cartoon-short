# Cấu trúc dự án gọn nhẹ `reborn-cartoon-short/project`

Toàn bộ dự án chia thành **3 khu dùng chung** và **1 khu kịch bản từng tập** để không bao giờ bị nhân bản thư viện hay phình dung lượng:

## 1. Khu Nhân vật & Lõi Render Dùng Chung (`project/web/`)
- `engine.js`, `toon.js`, `paint.js`, `index.html`, `lib/` (`three.module.js`, `GLTFLoader.js`, font `DejaVuSans*`): **chỉ giữ 1 bản duy nhất** tại `project/web/`.
- `puppet25d.js`: Bộ khung xương IK 2 đoạn + lò xo `240Hz` + đầu cầu 360° + thân trụ 360° + ánh sáng môi trường hắt thật (`envLight`: key wrap, cel shadow, directional rim, multi-bounce) + viền mực chân/quần đùi/tất chuẩn `#241726` + hệ áo đấu.
- `light_presets.js`: 5 preset ánh sáng chuẩn `colorqa` (`WARM_OFFICE`, `MODERN_BRIGHT`, `SUNNY_PITCH`, `GOLD_TRIUMPH`, `DARK_CLIMAX`), cấu hình `ENV_LIGHTS` tương ứng và helper đèn diễn (`pulseLight`, `surgeLight`).
- `fx_overlay.js`: Hiệu ứng nhấn 2D khớp lời đọc (`drawImpactBurst`, `drawTensionVignette`, `drawDimmedEndCard` — nạp sẵn trong `index.html`).
- `prop_fx.js`: Độ nảy nén-giãn vật thể 3D (`applyPopSquash`, `dropBounce`, `secondaryRecoil`, `updateContactShadow`, `makeContactRing`).
- `project/sfx_presets.py`: Lớp `AudioMixer` gom sẵn combo SFX CC0 3 nhịp (`hit_stamp`, `hit_table_slam`, `hit_metal_banish`, `hit_glass_shatter`, `hit_betrayal`, `whisper_heartbeat`, `rule_snap`) và `set_music_acts`.
- `characters/hair_and_faces.js`: Các kiểu tóc & râu vector dùng lại (tóc quiff rẽ ngôi CR7, chỏm tóc 2002 R9, tóc buộc củ tỏi Haaland, buzz fade Mbappé, râu quai nón & ria tỉa gọn Thierry Henry, `boss_part`, `slick_back`, `captain_trim`...).
- `characters/roster.js`: Hồ sơ cầu thủ dựng sẵn (`ROSTER.*`) kèm `buildStandingPuppet`, `buildSeatedPuppet`, `naturalArms` (`relaxed` / `crossed` / `hips`), `arcReach`, `slamMotion`, `snapZoom` và `periodicBlink`. Tập mới chỉ cần:
  ```js
  import { ROSTER, buildStandingPuppet, naturalArms, periodicBlink } from './characters/roster.js';
  ```
- `stadium_crowd.js`: Khán đài 2–3 tầng đầy khán giả hoạt hình (`InstancedMesh` nhẹ, không lỗi `colorqa`) gồm `buildStadiumCrowd` & `updateStadiumCrowd` hỗ trợ chia phe khán đài đội nhà/đội khách và sóng ăn mừng đúng phe đội nhà khi ghi bàn.

## 2. Khu Đồ vật & Bối cảnh 3D (`project/web/assets/` & `project/blender/`)
- `web/assets/common/`: Các file `.glb` dùng lại nhiều tập (`world_cup_trophy.glb`, `counter_podium.glb`, `coin.glb`, `champagne_bottle.glb`...).
- `web/assets/<ten_tap>/`: Chỉ lưu `.glb` và `manifest.json` của tập đó (không lưu ảnh preview `.png` nặng).
- `blender/`: Lưu script `.py` và file nguồn `.blend` (không giữ `.blend1` hay thư mục `previews`).

## 3. Công cụ & Pipeline Tự Dọn Rác (`project/pipeline.py`, `asr/`, `tools/`)
- `project/asr/` (Whisper) và `project/tools/` (Rhubarb) dùng chung toàn dự án.
- Chạy mọi thao tác cho bất kỳ tập nào từ một lệnh duy nhất:
  ```powershell
  python project/pipeline.py --ep ronaldo analyze
  python project/pipeline.py --ep ronaldo stills 0.8,9.2,21.5,56.5 --cols 4
  python project/pipeline.py --ep ronaldo export --workers 4
  python project/pipeline.py --ep ronaldo export --workers 4 --aspect 16:9
  ```
- Sau khi `export` ghép xong `.mp4`, `pipeline.py` **tự động xóa thư mục `frames/` tạm** (trừ khi thêm `--keep-frames`).

## 4. Khu Từng Tập Siêu Gọn (`project/episodes/<ten_tap>/`)
Mỗi tập chỉ chứa phần riêng của tập (~1 MB mã nguồn + `voice.mp3`):
- `voice.mp3`, `<ten_tap>_config.json`, `build.py`, `audio.py`, `shot.mjs` (HTTP server tự fallback từ `episodes/<ten_tap>/web/` về `project/web/`).
- `web/main.js` (kịch bản cảnh & chuyển động riêng của tập) + `web/fr.json`.
