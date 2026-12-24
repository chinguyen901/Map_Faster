"use client";
import { useEffect, useState } from "react";
import { Smile } from "lucide-react";
import { isBuddyOff, setBuddyOff } from "@/lib/buddy";

export default function BuddyToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(!isBuddyOff()), []);

  function toggle() {
    setBuddyOff(on);
    setOn(!on);
  }

  return (
    <div className="rise card p-4" style={{ "--i": 5 } as React.CSSProperties}>
      <button type="button" role="switch" aria-checked={on} onClick={toggle} className="w-full flex items-center gap-3 text-left">
        <span className="grad-coral w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0">
          <Smile size={18} className="text-white" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-bold text-[#2B2350] dark:text-white">Trợ lí nhỏ</span>
          <span className="block text-xs text-gray-400">Chú chó chạy nhảy và trò chuyện</span>
        </span>
        <span className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors ${on ? "bg-brand" : "bg-gray-300 dark:bg-white/20"}`}>
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
        </span>
      </button>
    </div>
  );
}
