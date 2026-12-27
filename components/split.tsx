import { Svg } from "./ui";

/** The five cards a rule splits into: bar colour, dot / icon assets, avatar gradient. */
export const CARDS = [
  { name: "Rent", bar: "#10b981", dot: "dot-rent", dot7: "dot7-rent", icon: "icon-rent", grad: ["rgb(16,185,129)", "rgb(6,95,70)"] },
  { name: "Food", bar: "#0d9488", dot: "dot-food", dot7: "dot7-food", icon: "icon-food", grad: ["rgb(13,148,136)", "rgb(19,78,74)"] },
  { name: "Transport", bar: "#34d399", dot: "dot-transport", dot7: "dot7-transport", icon: "icon-transport", grad: ["rgb(52,211,153)", "rgb(15,118,110)"] },
  { name: "Savings", bar: "#a7f3d0", dot: "dot-savings-mint", dot7: "dot7-savings", icon: "icon-savings", grad: ["rgb(20,184,166)", "rgb(6,78,59)"] },
  { name: "Emergency", bar: "#047857", dot: "dot-emergency-green", dot7: "dot7-emergency", icon: "icon-emergency", grad: ["rgb(36,68,58)", "rgb(7,18,15)"] },
] as const;

/** Segmented allocation bar. Segments are fixed pixel widths from Figma. */
export function Bar({ segs, h, className = "" }: { segs: (readonly [number, string])[]; h: number; className?: string }) {
  return (
    <div className={`flex gap-[2px] overflow-hidden ${className}`} style={{ height: h, borderRadius: h / 2 }}>
      {segs.map(([w, c], i) => (
        <div key={i} className="shrink-0" style={{ width: w, height: h, background: c }} />
      ))}
    </div>
  );
}

/** The Rent 116 / Food 58 / Transport 29 / Savings 58 / Emergency 29 split (history cards scale it to 124/62/31/62/31). */
export const splitSegs = (scale = 1, alpha = "") => CARDS.map((c, i) => [[116, 58, 29, 58, 29][i] * scale, c.bar + alpha] as const);

export const Toggle = ({ on }: { on?: boolean }) => <Svg name={on ? "toggle-on-lg" : "toggle-off-lg"} className="h-7 w-12 shrink-0" />;

export function Avatar({ card, size, rounded }: { card: (typeof CARDS)[number]; size: number; rounded: number }) {
  return (
    <div
      className="on-color flex shrink-0 items-center justify-center"
      style={{ width: size, height: size, borderRadius: rounded, background: `linear-gradient(126.87deg, ${card.grad[0]} 14.286%, ${card.grad[1]} 85.714%)` }}
    >
      <Svg name={card.icon} className="size-5" />
    </div>
  );
}

/** Brighter, taller glow used on the incoming-money screens. `y` shifts it up on the result screen. */
export const glowXl = (y = 0) => [
  { src: "glow-deep-xl", left: -110, top: -160 - y, w: 340, h: 300, inset: "-30% -26.47%" },
  { src: "glow-emerald-xl", left: 60, top: -140 - y, w: 300, h: 260, inset: "-30.77% -26.67%" },
  { src: "glow-highlight-xl", left: 110, top: -90 - y, w: 180, h: 160, inset: "-43.75% -38.89%" },
];
export const FADE_XL = { top: 40, h: 260, stop: 90 };
