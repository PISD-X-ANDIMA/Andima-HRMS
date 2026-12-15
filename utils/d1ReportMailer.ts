import nodemailer from 'nodemailer';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getPool } from '@/lib/db/pool';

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

type ParsedRecipient = {
  raw: string;
  email: string;
  explicitName: string | null;
};

function parseRecipient(input: string): ParsedRecipient | null {
  const raw = String(input || '').trim();
  if (!raw) return null;

  const angleMatch = raw.match(/^(.+?)\s*<([^<>@\s]+@[^<>@\s]+)>$/);
  if (angleMatch) {
    const explicitName = angleMatch[1].replace(/^["']|["']$/g, '').trim() || null;
    const email = angleMatch[2].trim().toLowerCase();
    return { raw, email, explicitName };
  }

  return { raw, email: raw.toLowerCase(), explicitName: null };
}

function fallbackNameFromEmail(email: string): string {
  const local = email.split('@')[0] || '';
  const cleaned = local.replace(/[._-]+/g, ' ').replace(/\d+/g, ' ').trim();
  const genericPrefixes = new Set(['hr', 'hrd', 'admin', 'info', 'noreply', 'no reply', 'support', 'team', 'tim', 'office', 'contact']);
  if (!cleaned || cleaned.length < 2 || genericPrefixes.has(cleaned.toLowerCase())) {
    return 'Tim HR & Manajemen';
  }
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

async function resolveRecipientNames(parsed: ParsedRecipient[]): Promise<Map<string, string>> {
  const nameByEmail = new Map<string, string>();
  const emails = [...new Set(parsed.map((p) => p.email))];
  if (emails.length === 0) return nameByEmail;

  try {
    const pool = getPool();
    const [empRes, regRes] = await Promise.all([
      pool.query<{ email: string; full_name: string | null }>(
        `SELECT lower(email) AS email, full_name
         FROM public.d3_employee
         WHERE lower(email) = ANY($1::text[]) AND full_name IS NOT NULL`,
        [emails]
      ),
      pool.query<{ email: string; full_name: string | null }>(
        `SELECT lower(email) AS email, full_name
         FROM public.b2_register
         WHERE lower(email) = ANY($1::text[]) AND full_name IS NOT NULL`,
        [emails]
      ),
    ]);

    for (const row of regRes.rows) {
      if (row.email && row.full_name?.trim()) {
        nameByEmail.set(row.email, row.full_name.trim());
      }
    }
    for (const row of empRes.rows) {
      if (row.email && row.full_name?.trim()) {
        nameByEmail.set(row.email, row.full_name.trim());
      }
    }
  } catch (err) {
    console.warn('[D1 Report Mailer] Gagal lookup nama penerima dari database:', err instanceof Error ? err.message : err);
  }

  return nameByEmail;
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
  const parsedRecipients = (settings.recipients || [])
    .map(parseRecipient)
    .filter((r): r is ParsedRecipient => r !== null);
  if (parsedRecipients.length === 0) {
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
  const [posRes, kpiRes, deptRes, gapRes, dbNames] = await Promise.all([
    pool.query<{
      id: string;
      job_code: string;
      nama_posisi: string;
      departemen: string;
      level_jabatan: string | null;
      status_posisi: string | null;
    }>(
      `SELECT id, job_code, nama_posisi, departemen, level_jabatan, status_posisi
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
    resolveRecipientNames(parsedRecipients),
  ]);

  const positions = posRes.rows;
  const kpis = kpiRes.rows;
  const departments = deptRes.rows;
  const gaps = gapRes.rows;

  const activePosList = positions.filter((p) => (p.status_posisi || 'Active') === 'Active');
  const activePositions = activePosList.length;
  const inactivePositions = positions.length - activePositions;

  const weightByPos = new Map<string, number>();
  for (const k of kpis) {
    weightByPos.set(k.position_id, (weightByPos.get(k.position_id) || 0) + Number(k.kpi_weight || 0));
  }
  const compliantPositions = Array.from(weightByPos.values()).filter((w) => w === 100).length;
  const nonCompliantPositions = activePosList
    .map((p) => ({ nama_posisi: p.nama_posisi, totalWeight: weightByPos.get(p.id) || 0 }))
    .filter((p) => p.totalWeight !== 100);

  const gapStatusCounts = new Map<string, number>();
  let attentionGapCount = 0;
  for (const g of gaps) {
    const statusLabel = String(g.status || 'Unknown').trim() || 'Unknown';
    gapStatusCounts.set(statusLabel, (gapStatusCounts.get(statusLabel) || 0) + 1);
    const numGap = Number(g.gap);
    if ((!Number.isNaN(numGap) && numGap < 0) || /below|need|critical|kurang|buruk|warning/i.test(statusLabel)) {
      attentionGapCount += 1;
    }
  }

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
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, '');
  const dashboardUrl = `${appUrl}/manajemen-posisi-dan-kompetensi`;

  const infoRows: Array<[string, string]> = [
    ['Waktu Dibuat', `${nowStr} WIB`],
    ['Jadwal Pengiriman', scheduleLabel],
    ['Total Departemen Aktif', `${departments.length} Departemen`],
  ];
  if (selectedTypes.includes('POSITIONS')) {
    infoRows.push(['Total Posisi / Jabatan', `${positions.length} (${activePositions} Aktif, ${inactivePositions} Nonaktif)`]);
  }
  if (selectedTypes.includes('KPI')) {
    infoRows.push(['Total Definisi KPI Aktif', `${kpis.length} KPI (${compliantPositions} posisi 100% patuh)`]);
  }
  if (selectedTypes.includes('GAP')) {
    infoRows.push(['Total Karyawan Gap Analysis', `${gaps.length} Karyawan`]);
  }
  infoRows.push(['Jenis Laporan Terpilih', selectedTypes.map((t) => typeLabels[t]).join(', ')]);
  infoRows.push(['Format Lampiran', `${selectedFormats.join(', ')} (${attachments.length} file terlampir)`]);

  const infoRowsHtml = infoRows
    .map(([label, val], idx) => {
      const bg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
      return `<tr style="background: ${bg};">
        <td style="padding: 9px 12px; border-bottom: 1px solid #e2e8f0; color: #475569; width: 42%; font-size: 13px;">${escapeHtml(label)}</td>
        <td style="padding: 9px 12px; border-bottom: 1px solid #e2e8f0; color: #0f172a; font-weight: 600; font-size: 13px;">${escapeHtml(val)}</td>
      </tr>`;
    })
    .join('');

  const alertItems: string[] = [];
  if (selectedTypes.includes('KPI') && nonCompliantPositions.length > 0) {
    alertItems.push(`<b>${nonCompliantPositions.length} posisi aktif</b> memiliki total bobot KPI belum 100%`);
  }
  if (selectedTypes.includes('GAP') && attentionGapCount > 0) {
    alertItems.push(`<b>${attentionGapCount} karyawan</b> memiliki hasil Gap Analysis yang perlu ditindaklanjuti`);
  }

  const topAlertHtml = alertItems.length > 0
    ? `<div style="margin: 16px 0; padding: 12px 16px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; color: #991b1b; font-size: 13px; line-height: 1.5; text-align: center;">
        ⚠️ <b>Perhatian:</b> ${alertItems.join(' dan ')}.
      </div>`
    : '';

  const nonCompliantListHtml = nonCompliantPositions
    .slice(0, 5)
    .map((p) => `<li style="margin: 3px 0;">${escapeHtml(p.nama_posisi)} (${p.totalWeight === 0 ? 'belum ada KPI' : `${p.totalWeight}%`})</li>`)
    .join('');
  const extraNonCompliant = nonCompliantPositions.length > 5 ? `<li style="margin: 3px 0; color: #64748b;">...dan ${nonCompliantPositions.length - 5} posisi lainnya</li>` : '';

  const sectionBHtml = (selectedTypes.includes('POSITIONS') || selectedTypes.includes('KPI'))
    ? `<div style="margin-top: 18px; padding: 16px 18px; background: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid #1e3765; border-radius: 8px;">
        <h3 style="margin: 0 0 8px; font-size: 15px; color: #0f172a;">B. Status Kepatuhan Posisi &amp; KPI</h3>
        <p style="margin: 0 0 10px; font-size: 13px; color: #475569; line-height: 1.5;">
          Saat ini terdapat <b>${activePositions} posisi aktif</b> (${inactivePositions} nonaktif) dengan <b>${compliantPositions} posisi</b> yang total bobot KPI-nya sudah mencapai 100%.
        </p>
        ${nonCompliantPositions.length > 0
          ? `<div style="padding: 10px 14px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; font-size: 12.5px; color: #991b1b;">
              <b>⚠️ Catatan — Posisi dengan bobot KPI ≠ 100%:</b>
              <ul style="margin: 6px 0 0; padding-left: 18px;">${nonCompliantListHtml}${extraNonCompliant}</ul>
            </div>`
          : `<div style="padding: 10px 14px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; font-size: 12.5px; color: #166534;">
              ✅ Seluruh posisi aktif sudah memiliki total bobot KPI 100%.
            </div>`
        }
      </div>`
    : '';

  const gapRowsHtml = Array.from(gapStatusCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([status, count], idx) => {
      const bg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
      return `<tr style="background: ${bg};">
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #334155;">${escapeHtml(status)}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #0f172a; font-weight: 600; text-align: right;">${count} karyawan</td>
      </tr>`;
    })
    .join('');

  const sectionCHtml = selectedTypes.includes('GAP')
    ? `<div style="margin-top: 16px; padding: 16px 18px; background: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid #1e3765; border-radius: 8px;">
        <h3 style="margin: 0 0 10px; font-size: 15px; color: #0f172a;">${selectedTypes.includes('POSITIONS') || selectedTypes.includes('KPI') ? 'C' : 'B'}. Sorotan Gap Analysis Karyawan</h3>
        ${gaps.length > 0
          ? `<table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;">
              <tr style="background: #1e3765; color: #ffffff;">
                <th style="padding: 9px 12px; text-align: left; font-size: 12.5px;">Status Gap Analysis</th>
                <th style="padding: 9px 12px; text-align: right; font-size: 12.5px;">Jumlah</th>
              </tr>
              ${gapRowsHtml}
            </table>`
          : `<p style="margin: 0; font-size: 13px; color: #64748b;">Belum ada data Gap Analysis yang tercatat.</p>`
        }
      </div>`
    : '';

  const nextSectionLetter = (() => {
    let idx = 1; // A is always present
    if (sectionBHtml) idx += 1;
    if (sectionCHtml) idx += 1;
    return String.fromCharCode(65 + idx);
  })();

  const attachmentListHtml = attachments
    .map((att) => `<li style="margin: 3px 0; color: #334155;">${escapeHtml(att.filename)}</li>`)
    .join('');

  const buildEmailHtml = (recipientName: string) => `
    <div style="background-color: #f1f5f9; padding: 24px 12px; font-family: Arial, Helvetica, sans-serif; color: #1e293b;">
      <div style="max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #0f2347 0%, #1e3765 65%, #2b4c8c 100%); color: #ffffff; padding: 24px 26px; text-align: center;">
          <div style="font-size: 11px; letter-spacing: 1.4px; text-transform: uppercase; color: #93c5fd; font-weight: 700;">
            ANDIMA HRMS • PT. ANDIMA TRANSPORTINDO
          </div>
          <h1 style="margin: 8px 0 6px; font-size: 20px; line-height: 1.3; color: #ffffff;">
            Laporan Berkala Manajemen Posisi &amp; Kompetensi
          </h1>
          <p style="margin: 0; font-size: 12px; color: #cbd5e1;">
            ${escapeHtml(nowStr)} WIB • Jadwal: ${escapeHtml(scheduleLabel)}
          </p>
        </div>

        <div style="padding: 24px;">
          <p style="margin: 0 0 10px; font-size: 14px; color: #0f172a;">
            Halo <b>${escapeHtml(recipientName)}</b>,
          </p>
          <p style="margin: 0 0 16px; font-size: 13.5px; color: #475569; line-height: 1.6;">
            Berikut adalah ringkasan laporan terbaru dari sistem <b>ANDIMA HRMS</b> berdasarkan data aktif di database.
          </p>

          <div style="margin: 14px 0; padding: 12px 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; text-align: center; font-size: 14px; font-weight: 700; color: #1e3765;">
            📊 Ringkasan Laporan Periode ${escapeHtml(dateLabel)}
          </div>

          ${topAlertHtml}

          <div style="margin-top: 18px;">
            <h3 style="margin: 0 0 10px; font-size: 15px; color: #0f172a;">A. Informasi &amp; Ringkasan Laporan</h3>
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
              <tr>
                <th colspan="2" style="background: #1e3765; color: #ffffff; padding: 10px 12px; text-align: left; font-size: 13px;">
                  Metadata &amp; Ringkasan Eksekutif
                </th>
              </tr>
              ${infoRowsHtml}
            </table>
          </div>

          ${sectionBHtml}
          ${sectionCHtml}

          <div style="margin-top: 16px; padding: 16px 18px; background: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid #1e3765; border-radius: 8px;">
            <h3 style="margin: 0 0 8px; font-size: 15px; color: #0f172a;">${nextSectionLetter}. Lampiran &amp; Tindak Lanjut</h3>
            <p style="margin: 0 0 8px; font-size: 13px; color: #475569;">File berikut terlampir pada email ini:</p>
            <ul style="margin: 0 0 16px; padding-left: 18px; font-size: 12.5px;">
              ${attachmentListHtml}
            </ul>
            <div style="text-align: center; margin-top: 12px;">
              <a href="${escapeHtml(dashboardUrl)}" style="display: inline-block; background: #1e3765; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; padding: 10px 20px; border-radius: 6px;">
                Buka Dashboard ANDIMA HRMS
              </a>
            </div>
          </div>

          <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12.5px; color: #64748b; line-height: 1.6;">
            <p style="margin: 0 0 10px;">
              Email ini dikirim secara otomatis sesuai jadwal laporan D1. Untuk mengubah penerima atau jadwal, silakan buka menu Pengaturan Laporan pada dashboard.
            </p>
            <p style="margin: 0; color: #334155;">
              Salam hangat,<br/>
              <b>Sistem ANDIMA HRMS — PT. Andima Transportindo</b>
            </p>
          </div>
        </div>
      </div>
    </div>
  `;

  const transporter = getTransporter();
  const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || 'hrms@andima.co.id';
  const subject = `[ANDIMA HRMS] Laporan ${dateLabel}`;

  const sentTo: string[] = [];
  const messageIds: string[] = [];
  for (const recipient of parsedRecipients) {
    const recipientName =
      recipient.explicitName ||
      dbNames.get(recipient.email) ||
      fallbackNameFromEmail(recipient.email);

    const info = await transporter.sendMail({
      from,
      to: recipient.raw,
      subject,
      html: buildEmailHtml(recipientName),
      attachments,
    });
    sentTo.push(recipient.raw);
    if (info.messageId) messageIds.push(info.messageId);
  }

  return { sentTo, messageId: messageIds[0] || '', attachmentCount: attachments.length };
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
