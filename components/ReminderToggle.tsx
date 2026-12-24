"use client";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { disableNotifications, enableNotifications, isSubscribed, notificationsSupported } from "@/lib/notifications";

export default function ReminderToggle() {
  const [supported, setSupported] = useState(true);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!notificationsSupported()) return setSupported(false);
    isSubscribed().then(setOn).catch(() => {});
  }, []);

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      if (on) {
        await disableNotifications();
        setOn(false);
      } else {
        const problem = await enableNotifications();
        if (problem) setError(problem);
        else setOn(true);
      }
    } catch {
      setError("Không bật được thông báo trên thiết bị này.");
    }
    setBusy(false);
  }

  return (
    <div className="rise card p-4" style={{ "--i": 4 } as React.CSSProperties}>
      <button type="button" role="switch" aria-checked={on} onClick={toggle} disabled={busy || !supported} className="w-full flex items-center gap-3 text-left disabled:opacity-60">
        <span className="grad-violet w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0">
          <Bell size={18} className="text-white" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-bold text-[#2B2350] dark:text-white">Nhắc đến hạn</span>
          <span className="block text-xs text-gray-400">
            {supported ? "Trước 2 ngày, 1 ngày, đúng ngày" : "Trình duyệt này không hỗ trợ thông báo"}
          </span>
        </span>
        <span className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors ${on ? "bg-brand" : "bg-gray-300 dark:bg-white/20"}`}>
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
        </span>
      </button>
      {error && <p className="text-xs font-semibold text-[#F44336] mt-2">{error}</p>}
    </div>
  );
}
