// Gradient page header with drifting waves and bubbles.
const WAVE_A = "M0 50 C 100 10, 200 90, 400 50 S 700 10, 800 50 V120 H0 Z";
const WAVE_B = "M0 70 C 100 110, 250 30, 400 70 S 700 110, 800 70 V120 H0 Z";

export default function Hero({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div className={`${className} relative overflow-hidden safe-header px-5 rounded-b-[36px]`}>
      <span className="float absolute -left-8 top-10 w-28 h-28 rounded-full bg-white/10" />
      <span className="float absolute right-6 top-16 w-10 h-10 rounded-full bg-white/15" style={{ animationDelay: "-3s" }} />
      <svg viewBox="0 0 800 120" preserveAspectRatio="none" className="wave absolute left-0 bottom-0 w-[200%] h-24" aria-hidden>
        <path d={WAVE_A} fill="white" fillOpacity="0.1" />
      </svg>
      <svg viewBox="0 0 800 120" preserveAspectRatio="none" className="wave-slow absolute left-0 bottom-0 w-[200%] h-28" aria-hidden>
        <path d={WAVE_B} fill="white" fillOpacity="0.08" />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
