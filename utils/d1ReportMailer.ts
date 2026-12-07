import nodemailer from 'nodemailer';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getPool } from '@/lib/neon/db';

export type D1ReportType = 'POSITIONS' | 'KPI' | 'GAP';
export type D1ExportFormat = 'CSV' | 'EXCEL' | 'PDF';

export type D1ReportSettingsRecord = {
  id?: number;
  enabled: boolean;
  frequency: 'HARIAN' | 'MINGGUAN' | 'BULANAN' | string;
  day_of_week: number;
  day_of_month: number;
  send_time: string;
  recipients: string[];
  report_types?: string[];
  export_formats?: string[];
};

type ReportDataset = {
  filenameBase: string;
  title: string;
  headers: string[];
  rows: (string | number)[][];
};

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!host || !user || !pass) {
    throw new Error('Konfigurasi SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS) belum lengkap di .env.local.');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function formatScheduleLabel(settings: D1ReportSettingsRecord): string {
  const time = String(settings.send_time || '08:00').slice(0, 5);
  const days = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  if (settings.frequency === 'HARIAN') return `Harian pukul ${time} WIB`;
  if (settings.frequency === 'MINGGUAN') return `Mingguan (${days[settings.day_of_week] || 'Senin'}) pukul ${time} WIB`;
  return `Bulanan (Tanggal ${settings.day_of_month}) pukul ${time} WIB`;
}

function buildCsvAttachment(dataset: ReportDataset) {
  const csv = [
    dataset.headers.map(csvCell).join(','),
    ...dataset.rows.map((row) => row.map(csvCell).join(',')),
  ].join('\n');
  return {
    filename: `${dataset.filenameBase}.csv`,
    content: `\uFEFF${csv}`,
    contentType: 'text/csv; charset=utf-8',
  };
}

function buildExcelAttachment(dataset: ReportDataset) {
  const aoa = [dataset.headers, ...dataset.rows];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return {
    filename: `${dataset.filenameBase}.xlsx`,
    content: buffer,
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  };
}

function buildPdfAttachment(dataset: ReportDataset) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFontSize(14);
  doc.setTextColor(30, 55, 101);
  doc.text(`ANDIMA HRMS - ${dataset.title}`, 40, 40);
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Dicetak: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB | Total Baris: ${dataset.rows.length}`,
    40,
    56
  );

  autoTable(doc, {
    startY: 70,
    head: [dataset.headers],
    body: dataset.rows.map((row) => row.map((cell) => String(cell ?? ''))),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [30, 55, 101], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 40, right: 40 },
  });

  const arrayBuffer = doc.output('arraybuffer');
  return {
    filename: `${dataset.filenameBase}.pdf`,
    content: Buffer.from(arrayBuffer),
    contentType: 'application/pdf',
  };
}

export async function sendD1ReportEmail(settings: D1ReportSettingsRecord): Promise<{ sentTo: string[]; messageId: string; attachmentCount: number }> {
  const recipients = (settings.recipients || []).map((r) => String(r).trim()).filter(Boolean);
  if (recipients.length === 0) {
    throw new Error('Tidak ada email penerima yang terdaftar.');
  }

  const reportTypes = (settings.report_types?.length ? settings.report_types : ['POSITIONS', 'KPI', 'GAP'])
    .map((t) => String(t).toUpperCase())
    .filter((t): t is D1ReportType => t === 'POSITIONS' || t === 'KPI' || t === 'GAP');
  const exportFormats = (settings.export_formats?.length ? settings.export_formats : ['CSV'])
    .map((f) => String(f).toUpperCase())
    .filter((f): f is D1ExportFormat => f === 'CSV' || f === 'EXCEL' || f === 'PDF');

  const selectedTypes: D1ReportType[] = reportTypes.length ? [...new Set(reportTypes)] : ['POSITIONS', 'KPI', 'GAP'];
  const selectedFormats: D1ExportFormat[] = exportFormats.length ? [...new Set(exportFormats)] : ['CSV'];

  const pool = getPool();
  const [posRes, kpiRes, deptRes, gapRes] = await Promise.all([
    pool.query<{
      job_code: string;
      nama_posisi: string;
      departemen: string;
      level_jabatan: string | null;
      status_posisi: string | null;
    }>(
      `SELECT job_code, nama_posisi, departemen, level_jabatan, status_posisi
       FROM public.d1_job_positions
       WHERE COALESCE(status_posisi, 'Active') <> 'Deleted'
       ORDER BY departemen ASC, nama_posisi ASC`
    ),
    pool.query<{
      position_id: string;
      nama_posisi: string;
      departemen: string;
      kpi_name: string;
      kpi_target: string;
      kpi_weight: number;
    }>(
      `SELECT k.position_id, p.nama_posisi, p.departemen, k.kpi_name, k.kpi_target, k.kpi_weight
       FROM public.d1_kpi_definitions k
       JOIN public.d1_job_positions p ON p.id = k.position_id
       WHERE COALESCE(k.is_active, true) = true
         AND k.deleted_at IS NULL
         AND COALESCE(p.status_posisi, 'Active') <> 'Deleted'
       ORDER BY p.departemen ASC, p.nama_posisi ASC, k.kpi_name ASC`
    ),
    pool.query<{ nama_departemen: string }>(
      `SELECT nama_departemen FROM public.d1_departments WHERE deleted_at IS NULL ORDER BY nama_departemen ASC`
    ),
    pool.query<{
      employee_name: string;
      position_name: string | null;
      department: string | null;
      kpi_target: string | null;
      kpi_score: string | null;
      gap: string | null;
      status: string;
      period: Date | string;
    }>(
      `SELECT DISTINCT ON (employee_ref, is_dummy)
         employee_name, position_name, department, kpi_target, kpi_score, gap, status, period
       FROM public.d1_gap_analysis_history
       ORDER BY employee_ref, is_dummy, period DESC, captured_at DESC`
    ),
  ]);

  const positions = posRes.rows;
  const kpis = kpiRes.rows;
  const departments = deptRes.rows;
  const gaps = gapRes.rows;

  const activePositions = positions.filter((p) => (p.status_posisi || 'Active') === 'Active').length;
  const inactivePositions = positions.length - activePositions;

  const weightByPos = new Map<string, number>();
  for (const k of kpis) {
    weightByPos.set(k.position_id, (weightByPos.get(k.position_id) || 0) + Number(k.kpi_weight || 0));
  }
  const compliantPositions = Array.from(weightByPos.values()).filter((w) => w === 100).length;

  const dateLabel = new Date().toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const dateSlug = dateLabel.toLowerCase().replace(/\s+/g, '-');

  const datasets: Record<D1ReportType, ReportDataset> = {
    POSITIONS: {
      filenameBase: `laporan-posisi-${dateSlug}`,
      title: 'Laporan Posisi Pekerjaan',
      headers: ['Kode Jabatan', 'Nama Posisi', 'Departemen', 'Level Jabatan', 'Status'],
      rows: positions.map((p) => [
        p.job_code,
        p.nama_posisi,
        p.departemen,
        p.level_jabatan || '-',
        p.status_posisi || 'Active',
      ]),
    },
    KPI: {
      filenameBase: `laporan-kpi-${dateSlug}`,
      title: 'Laporan Definisi KPI',
      headers: ['Departemen', 'Nama Posisi', 'Nama KPI', 'Target KPI', 'Bobot (%)'],
      rows: kpis.map((k) => [k.departemen, k.nama_posisi, k.kpi_name, k.kpi_target, k.kpi_weight]),
    },
    GAP: {
      filenameBase: `laporan-gap-analysis-${dateSlug}`,
      title: 'Laporan Gap Analysis',
      headers: ['Nama Karyawan', 'Posisi', 'Departemen', 'Target KPI', 'Skor KPI', 'Gap', 'Status'],
      rows: gaps.map((g) => [
        g.employee_name,
        g.position_name || '-',
        g.department || '-',
        g.kpi_target ?? '-',
        g.kpi_score ?? '-',
        g.gap ?? '-',
        g.status,
      ]),
    },
  };

  const attachments: { filename: string; content: string | Buffer; contentType: string }[] = [];
  for (const rType of selectedTypes) {
    const ds = datasets[rType];
    for (const fmt of selectedFormats) {
      if (fmt === 'CSV') attachments.push(buildCsvAttachment(ds));
      else if (fmt === 'EXCEL') attachments.push(buildExcelAttachment(ds));
      else if (fmt === 'PDF') attachments.push(buildPdfAttachment(ds));
    }
  }

  const typeLabels: Record<D1ReportType, string> = {
    POSITIONS: 'Posisi Pekerjaan',
    KPI: 'Laporan KPI',
    GAP: 'Gap Analysis',
  };
  const nowStr = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'full', timeStyle: 'short' });
  const scheduleLabel = formatScheduleLabel(settings);

  const summaryRows: string[] = [
    `<tr><td style="padding: 8px 10px; border: 1px solid #e2e8f0; background: #f8fafc;"><b>Total Departemen Aktif</b></td><td style="padding: 8px 10px; border: 1px solid #e2e8f0;">${departments.length}</td></tr>`,
  ];
  if (selectedTypes.includes('POSITIONS')) {
    summaryRows.push(
      `<tr><td style="padding: 8px 10px; border: 1px solid #e2e8f0; background: #f8fafc;"><b>Total Posisi / Jabatan</b></td><td style="padding: 8px 10px; border: 1px solid #e2e8f0;">${positions.length} (${activePositions} Aktif, ${inactivePositions} Nonaktif)</td></tr>`
    );
  }
  if (selectedTypes.includes('KPI')) {
    summaryRows.push(
      `<tr><td style="padding: 8px 10px; border: 1px solid #e2e8f0; background: #f8fafc;"><b>Total Definisi KPI Aktif</b></td><td style="padding: 8px 10px; border: 1px solid #e2e8f0;">${kpis.length} (${compliantPositions} posisi 100% patuh)</td></tr>`
    );
  }
  if (selectedTypes.includes('GAP')) {
    summaryRows.push(
      `<tr><td style="padding: 8px 10px; border: 1px solid #e2e8f0; background: #f8fafc;"><b>Total Karyawan Gap Analysis</b></td><td style="padding: 8px 10px; border: 1px solid #e2e8f0;">${gaps.length} karyawan</td></tr>`
    );
  }

  const html = `
    <div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
      <div style="background: #1e3765; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Laporan HRMS — Manajemen Posisi &amp; Kompetensi</h2>
        <p style="margin: 6px 0 0; font-size: 12px; color: #cbd5e1;">Dibuat pada ${escapeHtml(nowStr)} WIB • Jadwal: ${escapeHtml(scheduleLabel)}</p>
      </div>
      <div style="padding: 20px 24px;">
        <p style="margin-top: 0; font-size: 14px;">Berikut ringkasan laporan terbaru dari sistem <b>ANDIMA HRMS</b>:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px;">
          ${summaryRows.join('')}
        </table>
        <p style="font-size: 12px; color: #475569; margin-bottom: 6px;">
          <b>Laporan terpilih:</b> ${escapeHtml(selectedTypes.map((t) => typeLabels[t]).join(', '))}<br/>
          <b>Format lampiran:</b> ${escapeHtml(selectedFormats.join(', '))} (${attachments.length} file terlampir)
        </p>
      </div>
    </div>
  `;

  const transporter = getTransporter();
  const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || 'hrms@andima.co.id';
  const info = await transporter.sendMail({
    from,
    to: recipients.join(', '),
    subject: `[ANDIMA HRMS] Laporan ${dateLabel}`,
    html,
    attachments,
  });

  return { sentTo: recipients, messageId: info.messageId, attachmentCount: attachments.length };
}

function getJakartaClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  }).formatToParts(now);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const weekdayMap: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    hhmm: `${map.hour}:${map.minute}`,
    dayOfMonth: Number(map.day),
    dayOfWeek: weekdayMap[map.weekday] || 1,
  };
}

export function startD1ReportScheduler() {
  const g = globalThis as typeof globalThis & { __d1ReportSchedulerStarted?: boolean; __d1ReportLastSentKey?: string };
  if (g.__d1ReportSchedulerStarted) return;
  g.__d1ReportSchedulerStarted = true;

  setInterval(async () => {
    try {
      const pool = getPool();
      const res = await pool.query<D1ReportSettingsRecord>(
        `SELECT enabled, frequency, day_of_week, day_of_month, send_time::text as send_time, recipients, report_types, export_formats
         FROM public.d1_report_settings
         WHERE id = 1
         LIMIT 1`
      );
      const settings = res.rows[0];
      if (!settings || !settings.enabled || !settings.recipients?.length) return;

      const clock = getJakartaClock();
      const targetTime = String(settings.send_time || '').slice(0, 5);
      if (clock.hhmm !== targetTime) return;

      if (settings.frequency === 'MINGGUAN' && Number(settings.day_of_week) !== clock.dayOfWeek) return;
      if (settings.frequency === 'BULANAN' && Number(settings.day_of_month) !== clock.dayOfMonth) return;

      const minuteKey = `${clock.dateKey} ${clock.hhmm}`;
      if (g.__d1ReportLastSentKey === minuteKey) return;
      g.__d1ReportLastSentKey = minuteKey;

      await sendD1ReportEmail(settings);
      console.log(`[D1 Report Scheduler] Laporan otomatis terkirim ke ${settings.recipients.join(', ')} pada ${minuteKey} WIB.`);
    } catch (err) {
      console.warn('[D1 Report Scheduler] Gagal mengirim laporan terjadwal:', err instanceof Error ? err.message : err);
    }
  }, 60_000);
}
