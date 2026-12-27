"use client";

import { useState } from "react";
import { Switch } from "./card-form";
import { Svg } from "./ui";

const OPTIONS = [
  { icon: "icon-open-app", label: "Open the app", initial: true },
  { icon: "icon-confirm-payments", label: "Confirm payments", initial: false },
];

function Row({ icon, label, initial }: (typeof OPTIONS)[number]) {
  const [on, setOn] = useState(initial);
  return (
    <div className="flex items-center gap-3 py-[13px]">
      <Svg name={icon} className="size-5" />
      <span className="min-w-px flex-1 text-[15px]/[19px] font-semibold text-fg">{label}</span>
      <Switch on={on} onChange={setOn} label={label} />
    </div>
  );
}

export const BiometricOptions = () => (
  <div className="mt-5 flex flex-col rounded-3xl bg-fg/7 px-4 py-[2px]">
    {OPTIONS.map((o) => (
      <Row key={o.label} {...o} />
    ))}
  </div>
);
