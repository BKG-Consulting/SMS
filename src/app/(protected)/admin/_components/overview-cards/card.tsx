import { ArrowDownIcon, ArrowUpIcon } from "@/assets/icons";
import { cn } from "@/lib/utils";
import type { JSX, SVGProps } from "react";
import { useEffect, useState } from "react";

type PropsType = {
  label: string;
  data: {
    value: number | string;
    growthRate: number;
  };
  Icon: (props: SVGProps<SVGSVGElement>) => JSX.Element;
  bgClass?: string;
};

export function OverviewCard({ label, data, Icon, bgClass }: PropsType) {
  const isDecreasing = data.growthRate < 0;
  const [displayValue, setDisplayValue] = useState(data.value);
  const [displayGrowth, setDisplayGrowth] = useState(data.growthRate);

  useEffect(() => {
    if (typeof data.value === "number") {
      let start = 0;
      const end = data.value as number;
      if (end === 0) return setDisplayValue(0);
      let current = 0;
      const step = Math.ceil(end / 30);
      const interval = setInterval(() => {
        current += step;
        if (current >= end) {
          setDisplayValue(end);
          clearInterval(interval);
        } else {
          setDisplayValue(current);
        }
      }, 10);
      return () => clearInterval(interval);
    } else {
      setDisplayValue(data.value);
    }
  }, [data.value]);

  useEffect(() => {
    let start = 0;
    const end = data.growthRate;
    if (end === 0) return setDisplayGrowth(0);
    let current = 0;
    const step = end / 30;
    const interval = setInterval(() => {
      current += step;
      if ((end > 0 && current >= end) || (end < 0 && current <= end)) {
        setDisplayGrowth(end);
        clearInterval(interval);
      } else {
        setDisplayGrowth(Number(current.toFixed(1)));
      }
    }, 10);
    return () => clearInterval(interval);
  }, [data.growthRate]);

  return (
    <div
      className={cn(
        "relative rounded-2xl p-6 min-h-[180px] flex flex-col justify-between shadow-lg overflow-hidden",
        bgClass || "bg-gradient-to-br from-white to-gray-100 dark:from-gray-900 dark:to-gray-800"
      )}
    >
      <div className="absolute right-4 top-4 opacity-10 pointer-events-none z-0">
        <Icon width={80} height={80} />
      </div>
      <div className="z-10 flex flex-col gap-2">
        <div className="text-4xl font-extrabold text-white drop-shadow mb-1">
          {typeof displayValue === "number" ? displayValue.toLocaleString() : displayValue}
        </div>
        <div className="text-lg font-medium text-white/90">{label}</div>
      </div>
      <div className="mt-4 flex items-center gap-2 z-10">
        {isDecreasing ? (
          <ArrowDownIcon className="text-red-200" />
        ) : (
          <ArrowUpIcon className="text-green-200" />
        )}
        <span className={isDecreasing ? "text-red-200" : "text-green-200"}>
          {typeof displayGrowth === "number" ? displayGrowth.toFixed(1) : displayGrowth}%
        </span>
        <span className="text-xs text-white/70 ml-2">
          {isDecreasing ? "Decrease" : "Increase"}
        </span>
      </div>
    </div>
  );
}
