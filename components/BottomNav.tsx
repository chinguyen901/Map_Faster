"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wallet, PiggyBank, Plus, UserRound } from "lucide-react";

const navItems = [
  { href: "/", icon: Wallet, label: "Tiền" },
  { href: "/loans", icon: PiggyBank, label: "Kế hoạch" },
  { href: "/profile", icon: UserRound, label: "Cá nhân" },
];

export default function BottomNav({ onAddClick }: { onAddClick: () => void }) {
  const pathname = usePathname();
  const activeIndex = Math.max(0, navItems.findIndex((i) => i.href === pathname));

  return (
    <nav className="bottom-nav fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white dark:bg-[#251F47] rounded-t-3xl z-50 shadow-[0_-8px_30px_rgba(80,45,160,0.14)]">
      {pathname === "/" && (
        <button
          onClick={onAddClick}
          className="pop fab btn-brand absolute right-4 bottom-[calc(100%+14px)] flex items-center justify-center w-14 h-14 rounded-full active:scale-90 transition-transform"
          aria-label="Thêm giao dịch"
        >
          <Plus size={28} className="text-white" strokeWidth={2.5} />
        </button>
      )}
      <div className="relative grid grid-cols-3 h-16">
        {/* Sliding highlight */}
        <span
          className="absolute inset-y-2 left-0 w-1/3 px-5 transition-transform duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)]"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        >
          <span className="block h-full rounded-2xl bg-violet-100 dark:bg-white/10" />
        </span>
        {navItems.map(({ href, icon: Icon, label }, i) => {
          const color = i === activeIndex ? "text-brand dark:text-violet-300" : "text-gray-400";
          return (
            <Link key={href} href={href} className={`relative flex flex-col items-center justify-center gap-0.5 ${color}`}>
              <Icon size={22} />
              <span className="text-[10px] font-bold">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
