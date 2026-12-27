import { PinDots } from "./auth";
import { Svg } from "./ui";

const key =
  "flex size-16 items-center justify-center justify-self-center rounded-full text-[28px] font-light tabular-nums text-fg transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-fg/[0.05] active:scale-95 active:bg-fg/10 motion-reduce:transition-none [@media(max-height:760px)]:size-[52px] [@media(max-height:760px)]:text-[24px]";

/** The last step before money moves: what is being authorized, then the PIN. */
export function PinConfirm({
  amount,
  to,
  rows,
  pin,
  busy,
  onKey,
  onBack,
}: {
  amount: string;
  to: string;
  rows: [string, string][];
  pin: string;
  busy: boolean;
  onKey: (k: string) => void;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-7 pt-4 text-center">
      <div className="animate-rise rounded-[32px] bg-fg/[0.05] px-6 py-5 motion-reduce:animate-none">
        <p className="flex items-baseline justify-center gap-2 tabular-nums">
          <span className="text-[15px] font-medium text-muted">KES</span>
          <span className="text-[44px]/[48px] font-light tracking-[-0.04em] text-fg">{amount}</span>
        </p>
        <p className="mt-1 truncate text-[16px]/[21px] font-semibold text-fg">to {to}</p>
        <dl className="mt-4 flex flex-wrap justify-center gap-x-7 gap-y-3">
          {rows.map(([label, value]) => (
            <div key={label} className="min-w-0 max-w-full">
              <dt className="text-[12px]/[15px] text-muted">{label}</dt>
              <dd className="mt-0.5 truncate text-[14px]/[18px] font-medium text-fg">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-col">
        <h1 className="text-[20px]/[26px] font-semibold tracking-[-0.02em] text-fg">Enter your PIN</h1>
        <PinDots n={pin.length} className={`mt-4 ${busy ? "animate-pulse" : ""}`} />
        <div className="mt-5 grid grid-cols-3 gap-x-4 gap-y-1" aria-busy={busy}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => onKey(d)} className={key}>
              {d}
            </button>
          ))}
          <span />
          <button type="button" onClick={() => onKey("0")} className={key}>
            0
          </button>
          <button type="button" aria-label="Delete" onClick={() => onKey("del")} className={key}>
            <Svg name="backspace-28" className="size-7" />
          </button>
        </div>
        <button type="button" disabled={busy} onClick={onBack} className="mt-3 self-center rounded-full px-6 py-3 text-[14px]/[18px] font-semibold text-mint transition duration-300 active:scale-[0.98] disabled:opacity-50">
          Back
        </button>
      </div>
    </div>
  );
}
