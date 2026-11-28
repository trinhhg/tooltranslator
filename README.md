# ToolTranslator v3 — Graphite Data-Grid (VPNTrinhHg3)

Công cụ quét và dịch song ngữ (`VI → EN + ZH`) cho toàn bộ hệ sinh thái **VPNTrinhHg3**, đồng bộ thuật toán `h53` / `keyOf` / `protectEl` chuẩn với `src/customer.js`.

## Tính năng chính
- **Giao diện Graphite Data-Grid (Light Mode):** Thanh Rail dọc 4 màn hình (*Nạp nguồn*, *Bảng dịch*, *Model & Hạn mức*, *Xuất & Lịch sử*), bảng chỉnh sửa mật độ cao kiểu Excel/Airtable, chọn nhiều dòng để bỏ qua/dịch lại hàng loạt, copy nhanh từng ô VI/EN/ZH.
- **Quét đa nguồn cho Vite + Cloudflare KV:**
  - Code nguồn: `index.html` + `src/customer.js` + `src/shared.js` (hoặc file JS bundle đã build).
  - KV JSON: `ALL_PACKAGES`, `GUIDES` (bóc tự động `_tabs`, `_articles`, `faqs`, `art.html` qua DOM extractor), `ALL_CMS` (lọc đúng nội dung khách hàng, bỏ qua `settings`/`link_origins`/URL kỹ thuật).
  - Kéo trực tiếp dữ liệu công khai từ URL web `vpntrinhhg3` (`/api/public/config` + `/api/public/translations`).
- **Cấu hình Model & Hạn mức lưu ngay trong repo (`models.config.json`):**
  - Preset sẵn các model **100% Free** từ **Groq**, **Google AI Studio (Gemini/Gemma)**, **Mistral**, **OpenRouter `:free`** kèm bộ điều phối `RPM / RPD / TPM / TPD / minDelayMs` tự tránh chạm trần `429`.
  - Chỉnh sửa trên giao diện rồi tải về hoặc Push trực tiếp lên GitHub repo bằng GitHub Token cá nhân (lưu ở `localStorage`).

## Cài đặt nhanh
1. **Deploy `worker.js` lên Cloudflare Worker (chỉ 1 lần duy nhất):**
   - Dán nội dung `worker.js` vào Worker của bạn (ví dụ `translator.doicucden.workers.dev`).
   - Vào **Settings → Variables and Secrets** thêm các secret bạn muốn dùng: `GROQ_API_KEY`, `GEMINI_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY` (tùy chọn `TRANSLATOR_TOKEN` và `ALLOWED_ORIGIN`).
   - Không cần sửa biến `GROQ_MODEL` trên Cloudflare nữa — model & hạn mức được quản lý hoàn toàn từ `models.config.json` và giao diện web.
2. **Bật GitHub Pages (hoặc Cloudflare Pages)** cho repo này (`/` root).
3. Mở trang web, vào tab **Model & Hạn mức** kiểm tra kết nối Worker (hoặc nhập API key dự phòng lưu cục bộ trên trình duyệt nếu cần).
