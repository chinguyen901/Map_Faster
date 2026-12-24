# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong repo này.

## Commands

```bash
npm run dev      # Dev server http://localhost:3000
npm run build    # Build production
```

Không có test framework — kiểm tra bằng cách chạy app thực tế.

## Tổng quan

**Thu Chi Tiết Kiệm** — PWA mobile-first (Next.js 16 + Vercel + Neon PostgreSQL), deploy tự động từ `main`.

**Chủ trương: tối giản nhất có thể.** App chỉ có 3 việc:

1. `/` — số lớn **"Tiền đang có"**, bấm vào để nhập lại.
2. `/` — thu/chi: thêm, sửa, xoá (nút +), lọc theo tháng và Thu/Chi, tìm kiếm.
3. `/loans` — **Nợ ai**: tên, số tiền, ghi chú, trả dần.

Biểu đồ, ngân sách, Beepartner, phụ cấp, lịch chi tiêu, cài đặt, xuất CSV đã được bỏ chủ động
(còn trong git history). Không tự thêm tính năng mới — hỏi user trước.

## Cách tính

- "Tiền đang có" **không lưu riêng** = tổng thu − tổng chi của mọi giao dịch (`calcBalance`).
- Nhập số mới → ghi 1 giao dịch chênh lệch, category `BALANCE_CATEGORY` ("Số dư"). Giao dịch này
  tính vào số dư nhưng **không** tính vào Thu/Chi của tháng, chỉ xoá được, không sửa.
- Trả nợ → cộng `paid_amount` **và** ghi 1 khoản chi "Trả nợ" (số dư giảm theo).
- Khoản vay cũ có lịch trả cố định được quy đổi khi hiển thị (`normalizeDebt` trong `lib/api.ts`):
  tổng = trả/tháng × số tháng. Sửa khoản đó sẽ chuyển hẳn thành khoản nợ thường.

## Database

Dùng 4 bảng trong `lib/schema.ts`: `users`, `otp_codes`, `transactions`, `loans` (= nợ).

Các bảng/cột cũ (`budgets`, `be_daily_targets`, `bee_fixed_items`, `users.be_partner_*`) vẫn còn
trên Neon, chỉ không dùng nữa. **Không tự ý `DROP`** — đây là DB thật.

Migration chạy tay trên Neon SQL Editor, không dùng `drizzle-kit push`.

## Kỹ thuật cần nhớ

- Auth: JWT (jose) trong httpOnly cookie `auth-token` 7 ngày; OTP email 6 số, 5 phút, dùng 1 lần.
- Route protection ở `proxy.ts` — **không tạo `middleware.ts`**.
- Mọi API route phải check `getAuthUser()` trước khi chạm DB; lỗi trả message chung chung.
- Dark mode tự theo hệ điều hành (script trong `app/layout.tsx`).
- Màu mặc định của `input` trong `globals.css` phải nằm trong `@layer base`, nếu không sẽ đè `dark:text-*`.
- UI: max-width 430px, test ở 360px và 390px. Modal bottom-sheet `max-h-[90dvh]`.

## Env

`DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY`, `RESEND_FROM` (xem `.env.local.example`).
