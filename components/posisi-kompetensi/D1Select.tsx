"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export type D1SelectOption = {
  value: string;
  label: string;
  dotClass?: string;
  disabled?: boolean;
};

type Placement = {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  upward: boolean;
};

const GAP = 6;
const EDGE = 8;
const LIST_MAX_HEIGHT = 264;

export default function D1Select({
  options,
  value,
  onChange,
  placeholder,
  disabled = false,
  leadingIcon,
  ariaLabel,
  id,
  className = "",
  triggerClassName = "",
}: {
  options: D1SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  leadingIcon?: ReactNode;
  ariaLabel?: string;
  id?: string;
  className?: string;
  triggerClassName?: string;
}) {
  const autoId = useId();
  const triggerId = id ?? `d1-select-${autoId}`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);

  const selected = options.find((opt) => opt.value === value);

  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const roomBelow = window.innerHeight - rect.bottom - GAP - EDGE;
    const roomAbove = rect.top - GAP - EDGE;
    const upward = roomBelow < 180 && roomAbove > roomBelow;
    const available = Math.max(120, upward ? roomAbove : roomBelow);
    const maxHeight = Math.min(LIST_MAX_HEIGHT, available);

    setPlacement({
      left: Math.max(EDGE, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 180) - EDGE)),
      top: upward ? rect.top - GAP : rect.bottom + GAP,
      width: rect.width,
      maxHeight,
      upward,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePlacement();
    const handleScrollOrResize = () => updatePlacement();
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [open, updatePlacement]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-left text-xs font-semibold text-[#1e3765] shadow-2xs transition-all hover:border-slate-300 focus:border-[#069494] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f7f8ff] disabled:opacity-70 ${triggerClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {leadingIcon && <span className="shrink-0 text-[#4d5f81]">{leadingIcon}</span>}
          {selected?.dotClass && <span className={`size-2 shrink-0 rounded-full ${selected.dotClass}`} />}
          <span className="truncate">{selected ? selected.label : placeholder ?? ""}</span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && placement && (
        <div
          ref={panelRef}
          role="listbox"
          style={{
            position: "fixed",
            left: placement.left,
            top: placement.top,
            minWidth: Math.max(placement.width, 160),
            maxHeight: placement.maxHeight,
            transform: placement.upward ? "translateY(-100%)" : undefined,
            zIndex: 9999,
          }}
          className="overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                onClick={() => {
                  if (opt.disabled) return;
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  isSelected ? "bg-blue-50 text-blue-700" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2 truncate">
                  {opt.dotClass && <span className={`size-2 shrink-0 rounded-full ${opt.dotClass}`} />}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="size-3.5 shrink-0 text-blue-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
