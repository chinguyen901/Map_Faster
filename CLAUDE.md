# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong repo này.

## Commands

```bash
npm run dev      # Dev server http://localhost:3000
npm run build    # Build production
```

Không có test framework — kiểm tra bằng cách chạy app thực tế.

## Tổng quan

**Thu Chi Tiết Kiệm** — PWA mobile-first (Next.js 16 + Vercel + Neon PostgreSQL), deploy tự động từ `main` · https://save-money-three.vercel.app

**Chủ trương: tối giản nhất có thể.** App chỉ có:

1. `/` — số lớn **"Tiền đang có"**, bấm vào để nhập lại.
2. `/` — thu/chi: thêm, sửa, xoá (nút +), lọc theo tháng và Thu/Chi, tìm kiếm.
3. `/loans` — tab **Kế hoạch**, 2 mục: **Phải trả** (khoản nợ) và **Tiết kiệm** (mục tiêu muốn mua).
   Giao diện **tránh dùng chữ "nợ"** (yêu cầu của user).
4. `/profile` — **Cá nhân**: xem thông tin tài khoản, đăng xuất.

Biểu đồ, ngân sách, Beepartner, phụ cấp, lịch chi tiêu, cài đặt, xuất CSV đã được bỏ chủ động
(còn trong git history). Không tự thêm tính năng mới — hỏi user trước.

## Cách tính

- "Tiền đang có" **không lưu riêng** = tổng thu − tổng chi của mọi giao dịch (`calcBalance`).
- Nhập số mới → ghi 1 giao dịch chênh lệch, category `BALANCE_CATEGORY` ("Số dư"). Giao dịch này
  tính vào số dư nhưng **không** tính vào Thu/Chi của tháng, chỉ xoá được, không sửa.
- Trả bớt → cộng `paid_amount` **và** ghi 1 khoản chi (số dư giảm theo). Category lưu trong DB vẫn là
  "Trả nợ", hiển thị thành "Hoàn trả" qua `displayText`.
- Tiết kiệm = dòng trong `loans` có `lender_type = "saving"` (`principal` = mục tiêu, `paid_amount` =
  đã để dành). Bỏ thêm tiền **không** tạo giao dịch; trang chủ hiện "Còn tiêu được". "Đã mua" → ghi
  khoản chi rồi xoá mục tiêu.
- Lịch hằng tháng (tuỳ chọn, cả 2 mục): `monthly_payment`, `due_day`, `start_month`, `months_paid`
  (số kỳ đã xác nhận), `total_months` (chỉ khoản phải trả). Ngày tới hạn = `start_month + months_paid`
  (`lib/schedule.ts`). Khoản phải trả theo tháng: tổng = trả/tháng × số kỳ, đã trả = trả/tháng ×
  `months_paid` + `paid_amount` (phần trả thêm). Nhắc hạn qua thông báo đẩy (bên dưới).

## Thông báo nhắc hạn (Web Push)

`vercel.json` cron `0 1 * * *` (8h sáng VN; gói Hobby có thể lệch trong 1 giờ) → `/api/cron/reminders` →
`buildReminders` (`lib/reminders.ts`): nhắc trước 2 ngày, 1 ngày, đúng ngày và quá hạn tối đa 3 ngày,
chỉ cho kỳ chưa xác nhận. Người dùng bật ở tab Cá nhân; `public/sw.js` hiện thông báo.

## Database

Dùng 5 bảng trong `lib/schema.ts`: `users`, `otp_codes`, `transactions`, `loans` (= khoản phải trả + tiết kiệm),
`push_subscriptions` (SQL: `migrations/push_subscriptions.sql`).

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

`DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY`, `RESEND_FROM`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`
(xem `.env.local.example`).
