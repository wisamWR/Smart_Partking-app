"use client";
import { Search, Bell, HelpCircle } from "lucide-react";

export default function AdminTopBar() {
  return (
    <header className="h-16 bg-surface border-b border-slate-200 flex items-center gap-4 px-5 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 w-60 shrink-0">
        <span className="relative flex items-center justify-center h-9 w-12 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand-logo.svg"
            alt="DinusPark"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[350%] max-w-none"
            style={{ left: "65%" }}
          />
        </span>
        <span className="font-bold text-lg leading-none">
          <span className="text-brand-navy">Dinus</span>
          <span className="text-brand-gold">Park</span>
        </span>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            type="text"
            placeholder="Search campus parking..."
            className="w-full rounded-lg bg-page border border-slate-200 pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-faint outline-none focus:border-brand-navy transition-colors"
          />
        </div>
      </div>

      {/* Right actions */}
      <div className="ml-auto flex items-center gap-4">
        <button
          type="button"
          aria-label="Notifications"
          className="text-ink-muted hover:text-ink transition-colors"
        >
          <Bell size={18} />
        </button>
        <button
          type="button"
          aria-label="Help"
          className="text-ink-muted hover:text-ink transition-colors"
        >
          <HelpCircle size={18} />
        </button>
        <div className="flex items-center gap-2.5 pl-4 border-l border-slate-200">
          <div className="flex flex-col items-end leading-tight">
            <span className="text-sm font-bold text-ink">Admin Central</span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
              Campus Authority
            </span>
          </div>
          <span className="h-9 w-9 rounded-full bg-brand-navy text-white flex items-center justify-center text-sm font-bold">
            A
          </span>
        </div>
      </div>
    </header>
  );
}
