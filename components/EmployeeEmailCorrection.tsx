"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { correctEmployeeEmail } from "@/app/employees/actions";
import EmployeeEmailField from "@/components/EmployeeEmailField";
import { employeeEmailForSave } from "@/utils/employee-profile-validation";

interface Props {
  b2RegisterId: string;
  currentEmail: string;
  language: "id" | "en";
  onCorrected: (email: string) => void;
}

export default function EmployeeEmailCorrection({ b2RegisterId, currentEmail, language, onCorrected }: Props) {
  const router = useRouter();
  const [stage, setStage] = useState<"closed" | "edit" | "confirm">("closed");
  const [value, setValue] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const email = employeeEmailForSave(value);
  const id = language === "id";

  async function confirmCorrection() {
    if (!email || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await correctEmployeeEmail(b2RegisterId, currentEmail, email);
      if (!result.employeeId) {
        const errors: Record<string, string> = {
          EMAIL_CORRECTION_UNAVAILABLE: id ? "Koreksi email belum tersedia. Pemeriksaan akun di database belum disiapkan; email tidak diubah." : "Email correction is unavailable. Database account checks are not ready; no email was changed.",
          EMAIL_DOMAIN: id ? "Masukkan email Andima yang valid." : "Enter a valid Andima email.",
          EMAIL_UNCHANGED: id ? "Email baru sama dengan email lama." : "The new email is the same as the current email.",
          "23505": id ? "Email sudah digunakan. Periksa kembali alamat tersebut." : "This email is already in use.",
          "42501": id ? "Anda tidak memiliki izin untuk memperbaiki email." : "You do not have permission to correct this email.",
          P0002: id ? "Data pegawai berubah atau tidak ditemukan. Muat ulang halaman." : "Employee data changed or was not found. Reload the page.",
        };
        setMessage(errors[result.errorCode ?? "UNKNOWN"] ?? (id ? "Email belum dapat diperbaiki. Silakan coba lagi atau hubungi admin akun." : "The email could not be corrected. Try again or contact the account administrator."));
        return;
      }
      onCorrected(email);
      setStage("closed");
      setValue("");
      setSuccess(true);
      setMessage(id ? "Email berhasil diperbaiki." : "The email was corrected.");
      router.refresh();
    } catch {
      setMessage(id ? "Email belum dapat diperbaiki. Silakan coba lagi." : "The email could not be corrected. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      {stage === "closed" ? (
        <button type="button" className="text-sm font-semibold text-blue-700 underline" onClick={() => { setSuccess(false); setMessage(null); setStage("edit"); }}>{id ? "Perbaiki email" : "Correct email"}</button>
      ) : (
        <section className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4" aria-label={id ? "Perbaiki email pegawai" : "Correct employee email"}>
          <p className="break-all text-sm text-slate-700">{id ? "Email saat ini" : "Current email"}: <strong>{currentEmail}</strong></p>
          <EmployeeEmailField id="correct-employee-email" value={value} language={language} onChange={(next) => { setValue(next); setMessage(null); setStage("edit"); }} />
          <p className="text-sm text-amber-800">{id ? "Perubahan ini dapat memengaruhi email login. Pastikan alamat baru benar dan dapat diakses pegawai." : "This change may affect the login email. Make sure the employee can access the new address."}</p>
          <p className="text-xs text-slate-600">{id ? "Koreksi email disimpan terpisah dari perubahan profil lainnya." : "Email corrections are saved separately from other profile changes."}</p>
          {stage === "confirm" && email && <p className="break-all text-sm font-medium text-slate-800">{id ? "Konfirmasi perubahan" : "Confirm change"}: {currentEmail} → {email}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold" onClick={() => { setStage("closed"); setValue(""); setMessage(null); }}>{id ? "Batal" : "Cancel"}</button>
            {stage === "edit" ? <button type="button" disabled={!email || busy} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => { if (email?.toLowerCase() === currentEmail.trim().toLowerCase()) { setMessage(id ? "Email baru sama dengan email lama." : "The new email is the same as the current email."); return; } setMessage(null); setStage("confirm"); }}>{id ? "Tinjau perubahan" : "Review change"}</button> : <button type="button" disabled={busy} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={confirmCorrection}>{busy ? (id ? "Menyimpan…" : "Saving…") : (id ? "Konfirmasi dan simpan" : "Confirm and save")}</button>}
          </div>
        </section>
      )}
      {message && <p className={`mt-2 text-sm ${success ? "text-emerald-700" : "text-red-700"}`} role={success ? "status" : "alert"}>{message}</p>}
    </div>
  );
}
