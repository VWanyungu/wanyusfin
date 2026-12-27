"use client";

import { useState } from "react";
import { CopyDetail } from "./copy-detail";
import { Seg } from "./pay";
import { StkForm } from "./stk-form";

const panel = "flex w-full shrink-0 flex-col px-6";

/** Both panels stay mounted, so typed values and a pending STK poll survive switching. */
export function AddMoneyTabs({ paybill, phone, rules }: { paybill: string; phone: string; rules: string[] }) {
  const [tab, setTab] = useState(0);
  return (
    <>
      <Seg className="mt-4" items={["Receive", "STK push"]} on={tab} onPick={setTab} />
      {/* clip, not hidden: hidden would make a scroll container and unstick the bottom bar */}
      <div className="-mx-6 flex w-[calc(100%+3rem)] flex-1 flex-col overflow-x-clip">
        <div className="flex flex-1 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none" style={{ transform: `translateX(-${tab * 100}%)` }}>
          <div className={panel} inert={tab !== 0}>
            <CopyDetail className="mt-5" label="Paybill number" value={paybill} />
            <CopyDetail className="mt-2" label="Account name" value="Wanyus" />
          </div>
          <div className={panel} inert={tab !== 1}>
            <StkForm phone={phone} rules={rules} />
          </div>
        </div>
      </div>
    </>
  );
}
