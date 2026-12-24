"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { fetchDebts } from "@/lib/api";
import { getTodayISO } from "@/lib/formatters";
import { BUDDY_EVENT, buildBuddyLines, isBuddyOff, pickRandom, type BuddyContext } from "@/lib/buddy";
import { Debt, Transaction } from "@/types";

const DOG_W = 94;
const SPEED = 150; // px per second while running
const SHOW_MS = 5200;
const FAB_ZONE = 76; // the + button on the home tab

type Mode = "idle" | "run" | "talk";

// Chubby backpack dog, side view facing right. Legs/ears/tail/tongue are separate groups so CSS can
// swing them; see the .dog-* rules in globals.css.
function Dog() {
  return (
    <svg viewBox="0 0 130 104" width={DOG_W} height={(DOG_W * 104) / 130} aria-hidden="true" overflow="visible">
      <ellipse cx="62" cy="99" rx="38" ry="4" fill="#000" opacity=".12" />
      {/* far legs */}
      <g className="dog-leg dog-leg-fb dog-swing-a">
        <rect x="86" y="68" width="12" height="26" rx="6" fill="#8F5A2B" />
        <ellipse cx="95" cy="95" rx="10" ry="5.5" fill="#5A3318" />
      </g>
      <g className="dog-leg dog-leg-bb dog-swing-b">
        <rect x="42" y="68" width="12" height="26" rx="6" fill="#8F5A2B" />
        <ellipse cx="51" cy="95" rx="10" ry="5.5" fill="#5A3318" />
      </g>
      {/* tail */}
      <g className="dog-tail">
        <path d="M30 54 Q6 48 8 24 Q16 38 34 44 Z" fill="#7A4521" stroke="#5A3318" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
      <g className="dog-bob">
        {/* body */}
        <ellipse cx="62" cy="58" rx="36" ry="26" fill="#B9733A" />
        <ellipse cx="66" cy="72" rx="26" ry="13" fill="#EDBE85" />
        <path d="M28 54 Q38 31 64 31 Q92 31 97 54 Q70 44 28 54 Z" fill="#7A4521" />
        {/* backpack */}
        <g className="dog-pack">
          <rect x="33" y="22" width="32" height="32" rx="9" fill="#3E86C0" stroke="#2C6797" strokeWidth="1.5" />
          <rect x="40" y="35" width="18" height="12" rx="3" fill="#F59A3C" />
          <path d="M38 28 h20" stroke="#2C6797" strokeWidth="3" strokeLinecap="round" />
          <path d="M62 42 Q78 50 76 72" fill="none" stroke="#2C6797" strokeWidth="4" strokeLinecap="round" />
        </g>
        {/* head */}
        <g className="dog-head">
          <path d="M76 28 L68 2 L92 20 Z" fill="#7A4521" />
          <g className="dog-ear">
            <path d="M96 20 L114 0 L113 32 Z" fill="#7A4521" />
            <path d="M100 22 L109 8 L109 28 Z" fill="#F0A9A0" />
          </g>
          <circle cx="94" cy="42" r="21" fill="#B9733A" />
          <ellipse cx="112" cy="50" rx="14" ry="11" fill="#EDBE85" />
          <ellipse cx="124" cy="45" rx="5.2" ry="4" fill="#2B2350" />
          <ellipse cx="122.6" cy="43.8" rx="1.4" ry=".9" fill="#fff" opacity=".7" />
          <path d="M103 56 Q113 63 122 54" fill="none" stroke="#5A2A14" strokeWidth="2" strokeLinecap="round" />
          <g className="dog-tongue">
            <path d="M108 58 Q107 75 114 75 Q121 75 119 57 Z" fill="#F28B9B" />
            <path d="M113.5 60 V70" stroke="#D9667A" strokeWidth="1.3" strokeLinecap="round" />
          </g>
          <g className="dog-eyes">
            <circle cx="98" cy="35" r="7.5" fill="#fff" stroke="#2B2350" strokeWidth="1" />
            <circle cx="112" cy="34" r="6.5" fill="#fff" stroke="#2B2350" strokeWidth="1" />
            <circle cx="100.5" cy="36.5" r="3.4" fill="#2B2350" />
            <circle cx="113.8" cy="35.5" r="3" fill="#2B2350" />
            <circle cx="101.6" cy="35.3" r="1.1" fill="#fff" />
            <circle cx="114.7" cy="34.4" r="1" fill="#fff" />
          </g>
        </g>
      </g>
      {/* near legs */}
      <g className="dog-leg dog-leg-nb dog-swing-a">
        <rect x="32" y="68" width="12" height="26" rx="6" fill="#B9733A" />
        <ellipse cx="41" cy="95" rx="10.5" ry="5.8" fill="#6B3E1E" />
      </g>
      <g className="dog-leg dog-leg-nf dog-swing-b">
        <rect x="76" y="68" width="12" height="26" rx="6" fill="#B9733A" />
        <ellipse cx="85" cy="95" rx="10.5" ry="5.8" fill="#6B3E1E" />
      </g>
    </svg>
  );
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// A backpack dog that lives in the strip just above the bottom menu: it runs back and forth,
// jumps, and says things on its own, picked from the time of day and the user's own data.
// Tap it to make it jump and talk. Can be switched off in the Cá nhân tab.
export default function Buddy({ transactions, ready }: { transactions: Transaction[]; ready: boolean }) {
  const pathname = usePathname();
  const [off, setOff] = useState(true); // true until localStorage has been read
  const [debts, setDebts] = useState<Debt[] | null>(null);
  const [x, setX] = useState(-DOG_W - 20);
  const [dir, setDir] = useState<1 | -1>(1);
  const [mode, setMode] = useState<Mode>("idle");
  const [jumpKey, setJumpKey] = useState(0);
  const [travelMs, setTravelMs] = useState(0);
  const [line, setLine] = useState("");
  const [bubbleRight, setBubbleRight] = useState(false);

  const box = useRef<HTMLDivElement>(null);
  const curX = useRef(-DOG_W - 20);
  const lastLine = useRef("");
  const ctx = useRef<BuddyContext | null>(null);
  const home = pathname === "/";
  const homeRef = useRef(home);
  homeRef.current = home;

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

  // Always the latest data, so lines reflect what the user just did.
  const active = !off && ready && debts !== null;
  useEffect(() => {
    if (debts) ctx.current = { hour: new Date().getHours(), today: getTodayISO(), transactions, debts };
  }, [transactions, debts]);

  useEffect(() => {
    if (!active) return;
    let dead = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const bounds = () => {
      const w = box.current?.clientWidth ?? 360;
      return { min: 6, max: Math.max(60, w - DOG_W - 6 - (homeRef.current ? FAB_ZONE : 0)), w };
    };

    async function runTo(target: number) {
      const dist = Math.abs(target - curX.current);
      if (dist < 4) return;
      const ms = (dist / SPEED) * 1000;
      setDir(target > curX.current ? 1 : -1);
      setTravelMs(ms);
      setMode("run");
      curX.current = target;
      setX(target);
      await sleep(ms);
      if (!dead) setMode("idle");
    }

    async function speak(text: string) {
      lastLine.current = text;
      const { min, max } = bounds();
      setBubbleRight(curX.current > (min + max) / 2);
      setMode("talk");
      setLine(text);
      await sleep(SHOW_MS);
      if (dead) return;
      setLine("");
      setMode("idle");
    }

    function nextLine() {
      if (!ctx.current) return "";
      const pool = buildBuddyLines(ctx.current).pool.filter((l) => l !== lastLine.current);
      return pickRandom(pool);
    }

    (async () => {
      await sleep(300);
      if (dead) return;
      const first = ctx.current ? buildBuddyLines(ctx.current).first : "";
      // Run in from the left edge.
      if (reduced) {
        setTravelMs(0);
        curX.current = 20;
        setX(20);
      } else {
        await runTo(bounds().min + 24);
      }
      if (first && !dead) await speak(first);
      let sinceSpeak = 0;
      while (!dead) {
        const { min, max } = bounds();
        if (!reduced) {
          // Keep the dog out of the + button when it moves onto the home tab.
          if (curX.current > max) await runTo(max);
          let target = min + Math.random() * (max - min);
          if (Math.abs(target - curX.current) < 90) target = curX.current < (min + max) / 2 ? max - Math.random() * 40 : min + Math.random() * 40;
          await runTo(target);
          if (dead) break;
          if (Math.random() < 0.3) {
            setJumpKey((k) => k + 1);
            await sleep(800);
          }
        }
        if (dead) break;
        sinceSpeak += 1;
        if (sinceSpeak >= 2 || Math.random() < 0.4) {
          sinceSpeak = 0;
          const text = nextLine();
          if (text) await speak(text);
        } else {
          await sleep(1200 + Math.random() * 1800);
        }
      }
    })();

    return () => {
      dead = true;
      setLine("");
    };
  }, [active]);

  if (off) return null;

  const tap = () => {
    setJumpKey((k) => k + 1);
    if (!ctx.current) return;
    const text = pickRandom(buildBuddyLines(ctx.current).pool.filter((l) => l !== lastLine.current));
    lastLine.current = text;
    const { min, max } = { min: 6, max: (box.current?.clientWidth ?? 360) - DOG_W };
    setBubbleRight(curX.current > (min + max) / 2);
    setLine(text);
    setMode("talk");
  };

  return (
    <div
      ref={box}
      className="fixed left-1/2 -translate-x-1/2 w-full max-w-[430px] h-0 z-40 pointer-events-none"
      style={{ bottom: "calc(4rem + env(safe-area-inset-bottom))" }}
    >
      <div
        className="absolute bottom-[-4px] left-0"
        style={{ width: DOG_W, transform: `translateX(${x}px)`, transition: mode === "run" ? `transform ${travelMs}ms linear` : "none" }}
      >
        {line && (
          <div
            key={line}
            className={`pop pointer-events-auto absolute bottom-full mb-1 w-max max-w-[200px] rounded-2xl bg-white dark:bg-[#251F47] shadow-lg px-3 py-2 pr-7 text-xs font-semibold text-[#2B2350] dark:text-white ${
              bubbleRight ? "right-2 rounded-br-sm" : "left-2 rounded-bl-sm"
            }`}
          >
            {line}
            <button type="button" onClick={() => setLine("")} className="absolute top-1.5 right-1.5 text-gray-400" aria-label="Đóng">
              <X size={12} />
            </button>
          </div>
        )}
        <div style={{ transform: `scaleX(${dir})` }}>
          <div key={jumpKey} className={jumpKey ? "dog-jump" : ""} style={{ transformOrigin: "50% 100%" }}>
            <button
              type="button"
              onClick={tap}
              className={`pointer-events-auto block dog dog-${mode}`}
              aria-label="Chú chó nhỏ"
              style={{ touchAction: "manipulation" }}
            >
              <Dog />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
