import Link from "next/link";
import { Svg } from "@/components/ui";

const DIM = "absolute bg-[#0000008c]";
const CORNERS = [
  ["p-corner-tl", "left-[73px] top-[248px]"],
  ["p-corner-tr", "left-[273px] top-[248px]"],
  ["p-corner-bl", "left-[73px] top-[448px]"],
  ["p-corner-br", "left-[273px] top-[448px]"],
];

/** Full-bleed camera view: no glow/fade, the preview covers the frame. */
export default function ScanTill() {
  return (
    <main className="on-color relative mx-auto h-[844px] w-full max-w-[390px] overflow-hidden bg-bg">
      <div className="absolute inset-0" style={{ background: "linear-gradient(126.48deg, rgb(14,26,22) 0%, rgb(34,58,50) 38.462%, rgb(8,16,13) 76.923%)" }} />
      <div className="absolute top-[520px] left-[-40px] h-[180px] w-[220px]">
        <Svg name="p-blur-1" className="absolute top-[-60px] left-[-60px] h-[300px] w-[340px]" />
      </div>
      <div className="absolute top-[160px] left-[230px] size-[200px]">
        <Svg name="p-blur-2" className="absolute top-[-70px] left-[-70px] size-[340px]" />
      </div>
      <div className={`${DIM} top-0 left-0 h-[250px] w-[390px]`} />
      <div className={`${DIM} top-[490px] left-0 h-[354px] w-[390px]`} />
      <div className={`${DIM} top-[250px] left-0 h-[240px] w-[75px]`} />
      <div className={`${DIM} top-[250px] left-[315px] h-[240px] w-[75px]`} />
      {CORNERS.map(([n, pos]) => (
        <Svg key={n} name={n} className={`absolute size-11 ${pos}`} />
      ))}
      <div className="absolute top-[370px] left-[95px] h-[2px] w-[200px] bg-[#34d399e6] shadow-[0_0_12px_0_#33d499e6]" />

      <div className="absolute top-16 left-6 flex h-9 w-[342px] items-center justify-between">
        <Link href="/pay/till" aria-label="Close" className="flex size-9 items-center justify-center rounded-full bg-[#00000066]">
          <Svg name="p-close" className="size-[18px]" />
        </Link>
        <p className="text-[18px]/[23px] font-semibold tracking-[-0.01em]">Scan to pay</p>
        <span className="flex size-9 items-center justify-center rounded-full bg-[#00000066]">
          <Svg name="p-flash" className="size-4" />
        </span>
      </div>

      <div className="absolute top-[526px] left-6 flex h-[60px] w-[342px] flex-col items-center gap-[6px] whitespace-nowrap">
        <p className="text-[15px]/[19px] font-semibold">Point at a Lipa na M-Pesa QR code</p>
        <p className="text-[12px]/[15px] text-mist">The till and merchant fill in automatically</p>
      </div>

      <div className="absolute top-[744px] left-6 flex h-16 w-[342px] items-center justify-between">
        <span className="flex size-14 items-center justify-center rounded-[28px] bg-fg/12">
          <Svg name="p-image" className="size-6" />
        </span>
        <Link href="/pay/till" className="flex items-center gap-2 rounded-[28px] bg-fg px-[22px] py-[17px] text-[14px]/[18px] font-semibold whitespace-nowrap text-bg">
          <Svg name="p-till-18" className="size-[18px]" />
          Enter till instead
        </Link>
        <span className="size-14" />
      </div>
    </main>
  );
}
