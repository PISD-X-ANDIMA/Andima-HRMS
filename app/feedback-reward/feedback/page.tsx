import { EARLIEST_DATE } from "@/lib/input-limits";
import Link from "next/link";
import Select from "@/components/ui/Select";
import { Filter, MessageSquarePlus } from "lucide-react";
import ResetFilters from "@/components/feedback-reward/ResetFilters";
import { FeedbackRewardHeader, FeedbackRewardTabs } from "@/components/feedback-reward/FeedbackRewardChrome";
import FeedbackTablePagination from "@/components/feedback-reward/FeedbackTablePagination";
import { FeedbackListView } from "@/components/feedback-reward/FeedbackListView";
import { getFeedbackContext, getRecords, getEmployeeOptions, param, queryFrom, type SearchParams } from "@/utils/feedback-reward";
import { pageMetadata } from "@/lib/page-metadata";
import { LocalizedText } from "@/components/i18n/LocalizedText";
import { localizedCopy } from "@/lib/i18n-copy";
import { buttonClass, cardClass, inputClass } from "@/components/ui/styles";
import DatePicker from "@/components/ui/DatePicker";
import EmployeeFilter from "@/components/feedback-reward/EmployeeFilter";

export const generateMetadata = () => pageMetadata("feedbackList");

const types = ["APPRECIATION", "IMPROVEMENT", "PERFORMANCE_NOTE"] as const;
const statuses = ["NEW", "READ", "IN_PROGRESS", "COMPLETED"] as const;

export default async function FeedbackListPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { canCreate } = await getFeedbackContext();
  const copyText = { id: { title: "Daftar feedback", desc: "Temukan, tinjau, dan tindak lanjuti perkembangan pegawai dalam satu alur yang jelas.", create: "Beri feedback", search: "Cari nama atau ID pegawai", type: "Tipe", status: "Tindak lanjut", all: "Semua", from: "Dari tanggal", until: "Sampai tanggal", apply: "Terapkan", reset: "Reset", found: "feedback ditemukan", previous: "Sebelumnya", next: "Berikutnya", typeLabels: ["Apresiasi", "Coaching / Perbaikan", "Catatan kinerja"], statusLabels: ["Baru", "Sudah dibaca", "Ditindaklanjuti", "Selesai"] }, en: { title: "Feedback list", desc: "Find, review, and follow up on employee development through one clear workflow.", create: "Give feedback", search: "Search name or employee ID", type: "Type", status: "Follow-up", all: "All", from: "From date", until: "Until date", apply: "Apply", reset: "Reset", found: "feedback records found", previous: "Previous", next: "Next", typeLabels: ["Appreciation", "Coaching / improvement", "Performance note"], statusLabels: ["New", "Read", "In progress", "Completed"] } }; const copy = localizedCopy(copyText);
  const params = await searchParams; const [data, employees] = await Promise.all([getRecords("feedback", params), canCreate ? getEmployeeOptions() : Promise.resolve([])]); const footer = <FeedbackTablePagination page={data.page} pageSize={data.pageSize} totalItems={data.count} basePath="/feedback-reward/feedback" query={queryFrom(params, ["search", "employee_id", "feedback_type", "follow_up_status", "date_from", "date_to", "page_size"])} itemLabel={{ id: "feedback", en: "feedback" }} rowHint={{ id: "Klik baris untuk membuka detailnya.", en: "Click a row to open its details." }} />;
  const field = inputClass("font-normal"); const filterLabel = "grid gap-1.5 text-xs font-semibold text-slate-700";
  if (!canCreate) return (
    <section className="space-y-5">
      <FeedbackRewardHeader title={<LocalizedText id="Feedback saya" en="My feedback" />} description={<LocalizedText id="Lihat feedback dan tindak lanjut yang ditujukan kepada Anda." en="View feedback and follow-ups addressed to you." />} />
      <FeedbackRewardTabs active="feedback" />
      <p className="text-sm font-semibold text-slate-500"><strong className="text-slate-900">{data.count}</strong> {copy.found}</p>
      <FeedbackListView records={data.records as never[]} footer={footer} viewer="employee" />
    </section>
  );
  return <section className="space-y-5"><FeedbackRewardHeader title={copy.title} description={copy.desc} action={<Link href="/feedback-reward/feedback/new" className={buttonClass("primary")}><MessageSquarePlus size={16} />{copy.create}</Link>} /><FeedbackRewardTabs active="feedback" /><form key={JSON.stringify(["search", "employee_id", "feedback_type", "follow_up_status", "date_from", "date_to"].map((key) => param(params, key)))} className={`grid gap-4 ${cardClass} p-4 sm:grid-cols-2 xl:grid-cols-6`}><label className={`${filterLabel} xl:col-span-2`}>{copy.search}<EmployeeFilter employees={employees} initialEmployeeId={param(params, "employee_id")} initialSearch={param(params, "search")} /></label><label className={filterLabel}>{copy.type}<Select name="feedback_type" defaultValue={param(params, "feedback_type")} options={[{ value: "", label: <LocalizedText id={copyText.id.all} en={copyText.en.all} /> }, ...types.map((value, index) => ({ value, label: <LocalizedText id={copyText.id.typeLabels[index]} en={copyText.en.typeLabels[index]} /> }))]} /></label><label className={filterLabel}>{copy.status}<Select name="follow_up_status" defaultValue={param(params, "follow_up_status")} options={[{ value: "", label: <LocalizedText id={copyText.id.all} en={copyText.en.all} /> }, ...statuses.map((value, index) => ({ value, label: <LocalizedText id={copyText.id.statusLabels[index]} en={copyText.en.statusLabels[index]} /> }))]} /></label><label className={filterLabel}>{copy.from}<DatePicker name="date_from" min={EARLIEST_DATE} defaultValue={param(params, "date_from")} triggerClassName={field} /></label><label className={filterLabel}>{copy.until}<DatePicker name="date_to" min={EARLIEST_DATE} defaultValue={param(params, "date_to")} triggerClassName={field} /></label><div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2 xl:col-span-6"><ResetFilters href="/feedback-reward/feedback" /><button className={buttonClass("primary")}><Filter size={15} />{copy.apply}</button></div></form><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500"><strong className="text-slate-900">{data.count}</strong> {copy.found}</p></div><FeedbackListView records={data.records as never[]} footer={footer} /></section>;
}
