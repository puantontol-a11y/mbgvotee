import React from "react";

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11" fill="#0284C7" />
        <rect x="6" y="6" width="28" height="28" rx="8" fill="#E0F2FE" />
        <path
          d="M13 20.5L17.8 25.2L27.5 15"
          stroke="#0284C7"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-base font-extrabold tracking-tight text-slate-900">
          VOTE <span className="text-sky-600">MBG</span>
        </span>
      </span>
    </span>
  );
}
