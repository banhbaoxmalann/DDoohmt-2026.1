<<<<<<< HEAD
# 3D Deep Sea Environment (Three.js + Vite)

Môi trường đáy biển 360° với camera cố định, địa hình lòng chảo hướng tâm, tụ quang (Caustics), suy giảm màu Beer-Lambert, phát quang sinh học (HDR + UnrealBloomPass), rong biển GPU Instancing, tuyết biển, tia sáng thể tích và sinh vật biển nền.

## Yêu cầu hệ thống
- Node.js bản LTS (v18 hoặc v20 trở lên)

## Cách cài đặt và chạy
```bash
cd deep-sea-threejs
npm install
npm run dev
```
Sau đó mở trình duyệt tại địa chỉ hiển thị trên terminal (mặc định: `http://localhost:5173`).

## Điều khiển
- **Kéo chuột trái** (hoặc phím `W A S D` / mũi tên): Xoay camera 360° ngang và $[-80^\circ, +80^\circ]$ dọc.
- **Nút "Khóa chuột kiểu FPS"**: Xoay tự do kiểu góc nhìn thứ nhất (nhấn `ESC` để thoát).

## Phân chia thư mục theo 4 thành viên
- **Người 1 (Core & Pipeline):** `src/core/`, `src/world/SkyDome.js`, `src/shaders/skyDome.*`, `src/main.js`, `src/config.js`
- **Người 2 (Đáy biển & Khí quyển):** `src/world/terrainMath.js`, `src/world/Seabed.js`, `src/effects/`, `src/shaders/caustics.glsl`, `src/shaders/particles.*`, `src/shaders/lightRay.*`
- **Người 3 (Đá, San hô & Rong biển):** `src/world/ReefBuilder.js`, `src/world/SeaweedField.js`, `src/shaders/seaweed.*`, `public/assets/models/`
- **Người 4 (Sinh vật biển):** `src/entities/`, `public/assets/models/`
=======
# DDoohmt-2026.1
>>>>>>> d8bd6eb850603066e312b6582b567d4f3595a0a2
