"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateFeedbackProgress } from "@/app/feedback-reward/actions";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import Select from "@/components/ui/Select";
import { buttonClass, inputClass } from "@/components/ui/styles";
import { FEEDBACK_LIMITS, feedbackActionNotice } from "@/utils/feedback-reward-rules";

export default function ProgressForm({ id, status, note, statuses }: { id: number; status: string; note: string; statuses: string[] }) {
  const { language } = useLanguage();
  const router = useRouter();
  const [currentStatus, setStatus] = useState(status);
  const [value, setValue] = useState(note);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const labels: Record<string, [string, string]> = { NEW: ["Baru", "New"], READ: ["Sudah dibaca", "Read"], IN_PROGRESS: ["Ditindaklanjuti", "In progress"], COMPLETED: ["Selesai", "Completed"] };
  return <form className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5" onSubmit={(event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await updateFeedbackProgress(data);
        if ("error" in result) setMessage({ error: true, text: language === "id" ? result.error : feedbackActionNotice("en", result.code)?.text ?? "Could not save progress." });
        else { setMessage({ error: false, text: language === "id" ? "Progres berhasil disimpan." : "Progress saved." }); router.refresh(); }
      } catch { setMessage({ error: true, text: language === "id" ? "Progres belum tersimpan. Silakan coba lagi." : "Progress could not be saved. Please try again." }); }
    });
  }}>
    <input type="hidden" name="id" value={id} />
    <p className="font-[family-name:var(--font-poppins)] text-sm font-bold text-slate-900">{language === "id" ? "Perbarui progres" : "Update progress"}</p>
    <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-start">
      <label className="block min-w-0"><span className="sr-only">{language === "id" ? "Status tindak lanjut" : "Follow-up status"}</span><Select name="status" value={currentStatus} onChange={setStatus} options={statuses.map((item) => ({ value: item, label: labels[item]?.[language === "id" ? 0 : 1] ?? item }))} /></label>
      <label className="block min-w-0"><span className="sr-only">{language === "id" ? "Catatan progres" : "Progress note"}</span><textarea name="progress_note" value={value} onChange={(event) => setValue(event.target.value)} maxLength={FEEDBACK_LIMITS.progressNoteMax} rows={3} placeholder={language === "id" ? "Catatan progres" : "Progress note"} className={`${inputClass()} min-h-24 resize-y [overflow-wrap:anywhere]`} /><span className="mt-1 block text-right text-xs text-slate-500">{value.length}/{FEEDBACK_LIMITS.progressNoteMax}</span></label>
      <button disabled={pending} className={buttonClass("primary")}>{pending ? (language === "id" ? "Menyimpan…" : "Saving…") : (language === "id" ? "Simpan progres" : "Save progress")}</button>
    </div>
    {message && <p role={message.error ? "alert" : "status"} className={`mt-3 text-sm ${message.error ? "text-red-700" : "text-emerald-700"}`}>{message.text}</p>}
  </form>;
}
