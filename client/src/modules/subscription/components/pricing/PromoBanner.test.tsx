import React from "react";

const promo = {
  title: "Up to",
  discount: "33% off",
  highlight: "this Black Friday",
  dates: "Nov 23 – 30",
  subtitle: "Ideas to sell more and shop smarter",
  countdown: [
    { value: "7", label: "days" },
    { value: "04", label: "hours" },
    { value: "55", label: "minutes" },
    { value: "05", label: "seconds" },
  ],
};

// ? not used
export function PromoBanner() {
  return (
    <section className="w-full max-w-5xl">
      <div className="relative flex min-h-26 items-center gap-5 overflow-hidden rounded-[28px] border border-white/10 bg-[#111111] px-5 py-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:px-7">
        {/* Subtle red glow on the right, matching the reference banner. */}
        <div className="pointer-events-none absolute -right-8 top-1/2 h-28 w-52 -translate-y-1/2 rounded-full bg-red-700/40 blur-3xl" />

        <div className="relative flex h-18 w-18 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#171717]">
          <div className="-rotate-12 rounded-lg border border-white/20 bg-linear-to-br from-[#555555] to-[#242424] px-3 py-2 shadow-lg">
            <span className="block text-[30px] font-semibold leading-none text-white/75">
              %
            </span>
          </div>
          <span className="absolute right-3 top-2 h-2 w-2 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
        </div>

        <div className="relative min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 text-base font-semibold leading-6 sm:text-lg">
            <span>{promo.title}</span>
            <span className="text-[#f04444]">{promo.discount}</span>
            <span className="font-bold">{promo.highlight}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="ml-1 h-4 w-4 text-white/70"
            >
              <path
                d="m7 4 6 6-6 6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="mt-1 text-sm text-white/55 sm:text-base">
            <span>{promo.dates}</span>
            <span className="mx-2">•</span>
            <span>{promo.subtitle}</span>
          </p>
        </div>

        <div className="relative flex shrink-0 items-center gap-1 rounded-full border border-white/5 bg-[#242424] px-3 py-2.5 text-sm font-semibold shadow-[0_0_24px_rgba(239,68,68,0.12)] sm:gap-1.5 sm:px-4 sm:text-base">
          {promo.countdown.map((item, index) => (
            <React.Fragment key={item.label}>
              {index > 0 && <span className="text-white/40">:</span>}
              <span className="whitespace-nowrap">
                <span>{item.value}</span>
                {index === 0 && (
                  <span className="ml-1 text-xs font-medium text-white/75">
                    {item.label}
                  </span>
                )}
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
