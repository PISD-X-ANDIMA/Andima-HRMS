import { EARLIEST_DATE } from "@/lib/input-limits";
import Link from "next/link";
import Select from "@/components/ui/Select";
import { Filter, Gift } from "lucide-react";
import ResetFilters from "@/components/feedback-reward/ResetFilters";
import { FeedbackRewardHeader, FeedbackRewardTabs } from "@/components/feedback-reward/FeedbackRewardChrome";
import FeedbackTablePagination from "@/components/feedback-reward/FeedbackTablePagination";
import { RewardList } from "@/components/feedback-reward/RecordList";
import { getEmployeeOptions, getFeedbackContext, getRecords, param, queryFrom, type SearchParams } from "@/utils/feedback-reward";
import { pageMetadata } from "@/lib/page-metadata";
import { LocalizedText } from "@/components/i18n/LocalizedText";
import { localizedCopy } from "@/lib/i18n-copy";
import { badgeClass, buttonClass, cardClass, inputClass } from "@/components/ui/styles";
import DatePicker from "@/components/ui/DatePicker";
import EmployeeFilter from "@/components/feedback-reward/EmployeeFilter";

export const generateMetadata = () => pageMetadata("rewardList");

const types = ["EMPLOYEE_OF_THE_MONTH", "SAFETY_CHAMPION", "SERVICE_EXCELLENCE", "BEST_ATTENDANCE", "SPECIAL_CONTRIBUTION", "OTHER"] as const;
const statuses = ["SUBMITTED", "APPROVED", "PUBLISHED", "REJECTED"] as const;

export default async function RewardListPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { access, canCreate } = await getFeedbackContext(); const params = await searchParams;
  const [data, employees] = await Promise.all([getRecords("reward", params), canCreate ? getEmployeeOptions() : Promise.resolve([])]); 
  const copyText = { id: { title: "Daftar reward", desc: "Tinjau setiap usulan apresiasi dan pantau statusnya dalam satu tampilan yang rapi.", create: "Ajukan apresiasi", employee: "Pegawai", allEmployees: "Semua pegawai", type: "Jenis reward", status: "Status", all: "Semua", from: "Dari tanggal", until: "Sampai tanggal", apply: "Terapkan", reset: "Reset", found: "reward ditemukan", mine: "Menampilkan reward saya", previous: "Sebelumnya", next: "Berikutnya", types: ["Karyawan teladan", "Safety Champion", "Service Excellence", "Kehadiran terbaik", "Kontribusi khusus", "Lainnya"], statuses: ["Diajukan", "Disetujui", "Dipublikasikan", "Ditolak"] }, en: { title: "Reward list", desc: "Review each recognition proposal and track its status in one clear view.", create: "Submit recognition", employee: "Employee", allEmployees: "All employees", type: "Reward type", status: "Status", all: "All", from: "From date", until: "Until date", apply: "Apply", reset: "Reset", found: "rewards found", mine: "Showing my rewards", previous: "Previous", next: "Next", types: ["Employee of the month", "Safety champion", "Service excellence", "Best attendance", "Special contribution", "Other"], statuses: ["Submitted", "Approved", "Published", "Rejected"] } }; const copy = localizedCopy(copyText);
  const footer = <FeedbackTablePagination page={data.page} pageSize={data.pageSize} totalItems={data.count} basePath="/feedback-reward/reward" query={queryFrom(params, ["employee_id", "search", "reward_type", "status", "date_from", "date_to", "page_size"])} itemLabel={{ id: "reward", en: "rewards" }} rowHint={{ id: "Klik baris untuk membuka detailnya.", en: "Click a row to open its details." }} />;
  const field = inputClass("font-normal"); const filterLabel = "grid gap-1.5 text-xs font-semibold text-slate-700";
  return <section className="space-y-5"><FeedbackRewardHeader title={copy.title} description={copy.desc} action={canCreate ? <Link href="/feedback-reward/reward/new" className={buttonClass("primary")}><Gift size={16} />{copy.create}</Link> : undefined} /><FeedbackRewardTabs active="reward" />{canCreate && <form key={JSON.stringify(["employee_id", "search", "reward_type", "status", "date_from", "date_to"].map((key) => param(params, key)))} className={`grid gap-4 ${cardClass} p-4 sm:grid-cols-2 xl:grid-cols-5`}><label className={filterLabel}>{copy.employee}<EmployeeFilter employees={employees} initialEmployeeId={param(params, "employee_id")} initialSearch={param(params, "search")} /></label><label className={filterLabel}>{copy.type}<Select name="reward_type" defaultValue={param(params, "reward_type")} options={[{ value: "", label: <LocalizedText id={copyText.id.all} en={copyText.en.all} /> }, ...types.map((value, index) => ({ value, label: <LocalizedText id={copyText.id.types[index]} en={copyText.en.types[index]} /> }))]} /></label><label className={filterLabel}>{copy.status}<Select name="status" defaultValue={param(params, "status")} options={[{ value: "", label: <LocalizedText id={copyText.id.all} en={copyText.en.all} /> }, ...statuses.map((value, index) => ({ value, label: <LocalizedText id={copyText.id.statuses[index]} en={copyText.en.statuses[index]} /> }))]} /></label><label className={filterLabel}>{copy.from}<DatePicker name="date_from" min={EARLIEST_DATE} defaultValue={param(params, "date_from")} triggerClassName={field} /></label><label className={filterLabel}>{copy.until}<DatePicker name="date_to" min={EARLIEST_DATE} defaultValue={param(params, "date_to")} triggerClassName={field} /></label><div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2 xl:col-span-5"><ResetFilters href="/feedback-reward/reward" /><button className={buttonClass("primary")}><Filter size={15} />{copy.apply}</button></div></form>}<div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500"><strong className="text-slate-900">{data.count}</strong> {copy.found}</p>{access.app_role === "EMPLOYEE" && <span className={badgeClass("blue")}>{copy.mine}</span>}</div><RewardList records={data.records as never[]} footer={footer} /></section>;
}
