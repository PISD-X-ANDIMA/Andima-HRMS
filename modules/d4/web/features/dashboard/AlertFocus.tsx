"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageProvider";
import { Notice } from "../../ui/primitives";
import { alertTitle } from "./summary";

export type AlertFocus = { key: string; ids: ReadonlySet<string> };

/**
 * A dashboard alert link (`?alert=<key>&ids=<id,...>`) opens its list showing only the rows the alert is about, so the
 * link lands on what the alert names instead of a whole list to search through (29 Nov 2026). Read from the router:
 * during a client navigation window.location is still the previous page.
 */
export function useAlertFocus() {
  const params = useSearchParams();
  const [focus, setFocus] = useState<AlertFocus | null>(() => {
    const key = params.get("alert"), ids = params.get("ids");
    return key && ids ? { key, ids: new Set(ids.split(",")) } : null;
  });
  const clear = () => {
    setFocus(null);
    const query = new URLSearchParams(window.location.search);
    query.delete("alert");
    query.delete("ids");
    const search = query.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  };
  return { focus, clear };
}

export function AlertFocusNotice({ focus, count, onClear }: { focus: AlertFocus | null; count: number; onClear: () => void }) {
  const { t } = useLanguage();
  if (!focus) return null;
  return <div data-testid="alert-focus"><Notice tone="warning">
    {t("Hanya menampilkan {count} data dari alert \"{alert}\".", { count, alert: alertTitle(focus.key, t) })}{" "}
    <button type="button" data-testid="btn-alert-focus-clear" onClick={onClear} className="font-semibold underline">{t("Tampilkan semua")}</button>
  </Notice></div>;
}
