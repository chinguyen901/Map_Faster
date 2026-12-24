"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { fetchDebts } from "@/lib/api";
import { getTodayISO } from "@/lib/formatters";
import { BUDDY_EVENT, buildBuddyLines, isBuddyOff, pickRandom, setBuddyOff, type BuddyLines } from "@/lib/buddy";
import { Debt, Transaction } from "@/types";

const SHOW_MS = 6000;

function Cat() {
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
      <path d="M12 26 L14 8 L28 18 Z M52 26 L50 8 L36 18 Z" fill="#FFB86B" stroke="#E08A3C" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 20 L17 13 L23 18 Z M48 20 L47 13 L41 18 Z" fill="#FFD3D3" />
      <ellipse cx="32" cy="38" rx="24" ry="21" fill="#FFC987" stroke="#E08A3C" strokeWidth="2" />
      <g className="buddy-eyes">
        <ellipse cx="23" cy="37" rx="3" ry="4" fill="#2B2350" />
        <ellipse cx="41" cy="37" rx="3" ry="4" fill="#2B2350" />
        <circle cx="24" cy="35.5" r="1.1" fill="#fff" />
        <circle cx="42" cy="35.5" r="1.1" fill="#fff" />
      </g>
      <ellipse cx="16" cy="44" rx="4" ry="2.5" fill="#FF9AA2" opacity=".6" />
      <ellipse cx="48" cy="44" rx="4" ry="2.5" fill="#FF9AA2" opacity=".6" />
      <path d="M29 44 Q32 47 35 44" fill="none" stroke="#2B2350" strokeWidth="2" strokeLinecap="round" />
      <path d="M31 41 h2 l-1 1.6 z" fill="#E56B6B" />
    </svg>
  );
}

// Little cat that pops up when the app opens and says a line picked from the time of day and the
// user's own data. Tap it for another line. Can be switched off in the Cá nhân tab.
export default function Buddy({ transactions, ready }: { transactions: Transaction[]; ready: boolean }) {
  const [off, setOff] = useState(true); // true until localStorage has been read
  const [debts, setDebts] = useState<Debt[] | null>(null);
  const [line, setLine] = useState("");
  const lines = useRef<BuddyLines | null>(null);
  const greeted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const sync = () => setOff(isBuddyOff());
    sync();
    window.addEventListener(BUDDY_EVENT, sync);
    return () => window.removeEventListener(BUDDY_EVENT, sync);
  }, []);

  useEffect(() => {
    if (off) return;
    fetchDebts().then(setDebts).catch(() => setDebts([]));
  }, [off]);

  const say = useCallback((text: string) => {
    setLine(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLine(""), SHOW_MS);
  }, []);

  // Greet once per app open, as soon as the data it needs has loaded.
  useEffect(() => {
    if (off || greeted.current || !ready || debts === null) return;
    greeted.current = true;
    lines.current = buildBuddyLines({ hour: new Date().getHours(), today: getTodayISO(), transactions, debts });
    say(lines.current.first);
  }, [off, ready, debts, transactions, say]);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (off) return null;

  return (
    <div className="fixed left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 pointer-events-none bottom-[calc(5rem+env(safe-area-inset-bottom))]">
      <div className="absolute left-3 bottom-0 flex items-end gap-1.5 max-w-[78%]">
        <button
          type="button"
          onClick={() => lines.current && say(pickRandom(lines.current.pool))}
          className="buddy pointer-events-auto flex-shrink-0 active:scale-90 transition-transform"
          aria-label="Trợ lí nhỏ"
        >
          <Cat />
        </button>
        {line && (
          <div key={line} className="pop pointer-events-auto relative mb-6 rounded-2xl rounded-bl-sm bg-white dark:bg-[#251F47] shadow-lg px-3 py-2 pr-7 text-xs font-semibold text-[#2B2350] dark:text-white">
            {line}
            <button type="button" onClick={() => setLine("")} className="absolute top-1.5 right-1.5 text-gray-400" aria-label="Đóng">
              <X size={12} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
