"use client";
import { useEffect, useState } from "react";
import { CalendarDays, LogOut, Mail, Phone, UserRound } from "lucide-react";
import Hero from "@/components/Hero";
import ReminderToggle from "@/components/ReminderToggle";
import BuddyToggle from "@/components/BuddyToggle";
import { useTx } from "@/components/AppShell";
import { fetchUserProfile, logout, type UserProfile } from "@/lib/api";


export default function ProfilePage() {
  const { transactions, loading, loadError } = useTx();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchUserProfile()
      .then((p) => (p ? setProfile(p) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);

  const days = profile
    ? Math.max(1, Math.ceil((Date.now() - new Date(profile.createdAt).getTime()) / 86_400_000))
    : null;

  const stats = [
    { label: "Giao dịch", value: loading || loadError ? "..." : transactions.length },
    { label: "Ngày đồng hành", value: days ?? "..." },
  ];

  const rows = [
    { icon: Phone, grad: "grad-violet", label: "Số điện thoại", value: profile?.phone },
    { icon: Mail, grad: "grad-teal", label: "Email", value: profile?.email },
    { icon: CalendarDays, grad: "grad-coral", label: "Ngày tạo tài khoản", value: profile && new Date(profile.createdAt).toLocaleDateString("vi-VN") },
  ];

  return (
    <div className="min-h-screen bg-[#F5F3FC] dark:bg-[#17132E]">
      <Hero className="hero-violet pb-20 text-center">
        <div className="pop mx-auto mt-4 w-20 h-20 rounded-full border-2 border-white/50 bg-white/20 flex items-center justify-center">
          <UserRound size={38} className="text-white" />
        </div>
        <h1 className="rise text-white font-extrabold text-xl mt-3 pb-2">{profile?.phone ?? "Cá nhân"}</h1>
      </Hero>

      <div className="relative px-4 pb-4 -mt-12 space-y-3">
        <div className="rise card grid grid-cols-2 py-4 text-center">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-2xl font-extrabold text-[#2B2350] dark:text-white">{s.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {failed && <div className="card p-3 text-center text-sm text-[#F44336]">Không tải được thông tin tài khoản.</div>}

        {rows.map(({ icon: Icon, grad, label, value }, i) => (
          <div key={label} className="rise card flex items-center gap-3 p-4" style={{ "--i": i + 1 } as React.CSSProperties}>
            <span className={`${grad} w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0`}>
              <Icon size={18} className="text-white" />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-gray-400">{label}</p>
              <p className="text-sm font-bold text-[#2B2350] dark:text-white break-all">{value ?? "..."}</p>
            </div>
          </div>
        ))}

        <ReminderToggle />
        <BuddyToggle />

        <button
          onClick={() => logout()}
          className="rise card w-full flex items-center justify-center gap-2 py-4 text-sm font-bold text-[#F44336] active:scale-95 transition-transform"
          style={{ "--i": 6 } as React.CSSProperties}
        >
          <LogOut size={18} /> Đăng xuất
        </button>
      </div>
    </div>
  );
}
