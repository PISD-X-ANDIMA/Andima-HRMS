"use client";

import type { Language } from "../../shared/text";
import { cx } from "../ui/primitives";
import { useLanguage } from "./LanguageProvider";

// Each language names itself, so someone who cannot read the current one still finds theirs.
const OPTIONS: { value: Language; label: string; name: string }[] = [
  { value: "en", label: "EN", name: "English" },
  { value: "id", label: "ID", name: "Bahasa Indonesia" },
];

/** EN | ID switch in the header, the same two choices as D3's LanguageToggle. */
export function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();
  // Class template (PISD 6401:685): grey track, the chosen language on a white pill in blue. The unchosen one uses ink-2
  // instead of the template's #64748b, which reaches only 4.2:1 on #eef2f6. Pills narrow below 640 px so the header
  // title stays on one line on a phone.
  return <div role="group" aria-label={t("Language")} data-testid="language-toggle" className="flex shrink-0 items-center rounded-2xl border border-[#e2e8f0] bg-[#eef2f6] p-0.5 sm:p-1">
    {OPTIONS.map((option) => <button key={option.value} type="button" lang={option.value} data-testid={`btn-language-${option.value}`}
      aria-pressed={language === option.value} aria-label={`${option.label}, ${option.name}`} title={option.name} onClick={() => setLanguage(option.value)}
      className={cx("inline-flex h-7 w-8 items-center justify-center rounded-[14px] text-[15px] tracking-[-0.025em] transition-colors sm:w-[46px] focus-visible:outline-2 focus-visible:outline-primary-500",
        language === option.value ? "bg-white font-bold text-[#1d4ed8] shadow-[0_2px_5px_-1px_rgba(0,0,0,0.08),0_1px_3px_-1px_rgba(0,0,0,0.05)]" : "text-ink-2 hover:text-ink")}>{option.label}</button>)}
  </div>;
}
