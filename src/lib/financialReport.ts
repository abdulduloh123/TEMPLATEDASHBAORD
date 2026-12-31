import { brandConfig } from './brandConfig';
import { downloadCsv } from './csv';
import {
    calcSaleBaseCommission,
    formatBonusRuleLabel,
    formatCommissionRuleLabel,
    getSaleMapelCount,
    type CommissionSettings,
} from '../features/marketing/commissionLedger';

export type FinancialSale = {
    id: string;
    date: string;
    staffName?: string;
    customer?: string;
    product?: string;
    mapelCount?: number;
    amount: number;
    source?: string | null;
    campaign?: string | null;
    noCommission?: boolean;
    notes?: string;
};

export type FinancialExpense = {
    id: string;
    date: string;
    category?: string;
    notes?: string;
    amount: number;
    recurring?: boolean;
};

export type CashFlowRow = {
    key: string;
    label: string;
    revenue: number;
    opExpenses: number;
    commissionExpenses: number;
    expenses: number;
    profit: number;
};

export type FinancialReportContext = {
    subTab: 'cash_flow' | 'sales' | 'expenses';
    cashFlowPeriod: 'daily' | 'monthly';
    monthFilter: string;
    staffFilter: string;
    expenseCategoryFilter: string;
    sales: FinancialSale[];
    expenses: FinancialExpense[];
    cashFlowRows: CashFlowRow[];
    commissionSettings: CommissionSettings;
};

const safeNum = (value: unknown): number => {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
};

const formatRp = (value: number): string => {
    const rounded = Math.round(safeNum(value));
    const sign = rounded < 0 ? '-' : '';
    return `${sign}Rp ${Math.abs(rounded).toLocaleString('id-ID')}`;
};

const formatPct = (profit: number, revenue: number): string => {
    if (!revenue) return '0,0%';
    return `${((profit / revenue) * 100).toFixed(1).replace('.', ',')}%`;
};

const escapeHtml = (value: unknown): string =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

function formatPeriodLabel(monthFilter: string): string {
    if (!monthFilter) return 'Semua Periode';
    const [year, month] = monthFilter.split('-');
    if (!year || !month) return monthFilter;
    const date = new Date(Number(year), Number(month) - 1, 1);
    return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

function buildSummary(ctx: FinancialReportContext) {
    const totalRevenue = ctx.sales.reduce((acc, s) => acc + safeNum(s.amount), 0);
    const totalMapels = ctx.sales.reduce((acc, s) => acc + getSaleMapelCount(s), 0);
    const totalOpExpenses = ctx.expenses.reduce((acc, e) => acc + safeNum(e.amount), 0);
    const totalCommission = ctx.cashFlowRows.reduce((acc, r) => acc + safeNum(r.commissionExpenses), 0);
    const totalExpenses = totalOpExpenses + totalCommission;
    const netProfit = totalRevenue - totalExpenses;
    const marginPct = formatPct(netProfit, totalRevenue);
    return { totalRevenue, totalMapels, totalOpExpenses, totalCommission, totalExpenses, netProfit, marginPct };
}

export function exportCorporateFinancialCsv(ctx: FinancialReportContext) {
    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10);
    const printedAt = now.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });
    const periodLabel = formatPeriodLabel(ctx.monthFilter);
    const summary = buildSummary(ctx);
    const brandName = brandConfig.brand.name.toUpperCase();
    const ruleText = `${formatCommissionRuleLabel(ctx.commissionSettings)} | Bonus: ${formatBonusRuleLabel(ctx.commissionSettings)}`;

    const commonHeader: (string | number | null | undefined)[][] = [
        [brandName, 'LAPORAN KEUANGAN KORPORAT'],
        ['Periode Laporan', periodLabel],
        ['Tanggal Cetak', printedAt],
        ['Aturan Komisi Aktif', ruleText],
        ['Filter Staff', ctx.staffFilter || 'Semua Staff'],
        [],
        ['RINGKASAN EKSEKUTIF', 'NILAI (IDR)'],
        ['Total Pemasukan (Omzet)', Math.round(summary.totalRevenue)],
        ['Total Pengeluaran Operasional & Iklan', Math.round(summary.totalOpExpenses)],
        ['Total Komisi & Bonus Staff', Math.round(summary.totalCommission)],
        ['Total Pengeluaran Keseluruhan', Math.round(summary.totalExpenses)],
        ['Laba Bersih (Net Profit)', Math.round(summary.netProfit)],
        ['Margin Laba Bersih', summary.marginPct],
        [],
    ];

    if (ctx.subTab === 'sales') {
        const totalCommBase = ctx.sales.reduce((acc, s) => acc + calcSaleBaseCommission(s, ctx.commissionSettings), 0);
        const rows: (string | number | null | undefined)[][] = [
            ...commonHeader,
            ['RINCIAN TRANSAKSI PEMASUKAN (SALES)'],
            ['No', 'Tanggal', 'Staff Sales', 'Kustomer / Instansi', 'Produk / Mapel', 'Jml Mapel', 'Nominal (Rp)', 'Est. Komisi Dasar (Rp)', 'Sumber', 'Kampanye', 'Status Komisi', 'Catatan'],
            ...ctx.sales.map((s, idx) => [
                idx + 1,
                s.date,
                s.staffName || '-',
                s.customer || '-',
                s.product || '-',
                getSaleMapelCount(s),
                Math.round(safeNum(s.amount)),
                Math.round(calcSaleBaseCommission(s, ctx.commissionSettings)),
                s.source || '-',
                s.campaign || '-',
                s.noCommission ? 'Tanpa Komisi (Admin)' : 'Berhak Komisi',
                s.notes || '-',
            ]),
            [
                'TOTAL',
                '',
                `${ctx.sales.length} Transaksi`,
                '',
                '',
                summary.totalMapels,
                Math.round(summary.totalRevenue),
                Math.round(totalCommBase),
                '',
                '',
                '',
                '',
            ],
        ];
        downloadCsv(`Laporan-Pemasukan-${brandConfig.brand.shortName}-${ctx.monthFilter || dateStamp}.csv`, rows);
        return;
    }

    if (ctx.subTab === 'expenses') {
        const rows: (string | number | null | undefined)[][] = [
            ...commonHeader,
            ['RINCIAN PENGELUARAN OPERASIONAL & IKLAN'],
            ['No', 'Tanggal', 'Kategori', 'Tipe', 'Keterangan', 'Nominal (Rp)'],
            ...ctx.expenses.map((e, idx) => [
                idx + 1,
                e.date,
                e.category || 'Lain-lain',
                String(e.id).startsWith('meta_') ? 'Otomatis (Meta Ads)' : e.recurring ? 'Berulang Bulanan' : 'Manual',
                e.notes || '-',
                Math.round(safeNum(e.amount)),
            ]),
            ['TOTAL', '', `${ctx.expenses.length} Item`, '', '', Math.round(summary.totalOpExpenses)],
        ];
        downloadCsv(`Laporan-Pengeluaran-${brandConfig.brand.shortName}-${ctx.monthFilter || dateStamp}.csv`, rows);
        return;
    }

    const cfRevenue = ctx.cashFlowRows.reduce((acc, r) => acc + r.revenue, 0);
    const cfOp = ctx.cashFlowRows.reduce((acc, r) => acc + r.opExpenses, 0);
    const cfComm = ctx.cashFlowRows.reduce((acc, r) => acc + r.commissionExpenses, 0);
    const cfTotalExp = ctx.cashFlowRows.reduce((acc, r) => acc + r.expenses, 0);
    const cfProfit = ctx.cashFlowRows.reduce((acc, r) => acc + r.profit, 0);

    const rows: (string | number | null | undefined)[][] = [
        ...commonHeader,
        [`BUKU ARUS KAS (${ctx.cashFlowPeriod === 'monthly' ? 'BULANAN' : 'HARIAN'})`],
        ['No', ctx.cashFlowPeriod === 'monthly' ? 'Bulan' : 'Tanggal', 'Pemasukan / Omzet (Rp)', 'Operasional & Iklan (Rp)', 'Komisi & Bonus Staff (Rp)', 'Total Pengeluaran (Rp)', 'Laba Bersih (Rp)', 'Margin (%)', 'Status'],
        ...ctx.cashFlowRows.map((r, idx) => [
            idx + 1,
            r.label,
            Math.round(r.revenue),
            Math.round(r.opExpenses),
            Math.round(r.commissionExpenses),
            Math.round(r.expenses),
            Math.round(r.profit),
            formatPct(r.profit, r.revenue),
            r.profit >= 0 ? 'UNTUNG' : 'RUGI',
        ]),
        [
            'TOTAL',
            `${ctx.cashFlowRows.length} Periode`,
            Math.round(cfRevenue),
            Math.round(cfOp),
            Math.round(cfComm),
            Math.round(cfTotalExp),
            Math.round(cfProfit),
            formatPct(cfProfit, cfRevenue),
            cfProfit >= 0 ? 'UNTUNG' : 'RUGI',
        ],
    ];
    downloadCsv(
        `Laporan-Arus-Kas-${ctx.cashFlowPeriod === 'monthly' ? 'Bulanan' : 'Harian'}-${brandConfig.brand.shortName}-${ctx.monthFilter || dateStamp}.csv`,
        rows,
    );
}

export function printCorporateFinancialPdf(ctx: FinancialReportContext) {
    const now = new Date();
    const docNo = `FIN-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const printedAt = now.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });
    const periodLabel = formatPeriodLabel(ctx.monthFilter);
    const summary = buildSummary(ctx);
    const ruleText = `${formatCommissionRuleLabel(ctx.commissionSettings)} · Bonus: ${formatBonusRuleLabel(ctx.commissionSettings)}`;

    const reportTitle =
        ctx.subTab === 'sales'
            ? 'LAPORAN RINCIAN PEMASUKAN (SALES)'
            : ctx.subTab === 'expenses'
                ? 'LAPORAN RINCIAN PENGELUARAN OPERASIONAL'
                : `LAPORAN ARUS KAS & LABA RUGI (${ctx.cashFlowPeriod === 'monthly' ? 'BULANAN' : 'HARIAN'})`;

    const cfRevenue = ctx.cashFlowRows.reduce((acc, r) => acc + r.revenue, 0);
    const cfOp = ctx.cashFlowRows.reduce((acc, r) => acc + r.opExpenses, 0);
    const cfComm = ctx.cashFlowRows.reduce((acc, r) => acc + r.commissionExpenses, 0);
    const cfTotalExp = ctx.cashFlowRows.reduce((acc, r) => acc + r.expenses, 0);
    const cfProfit = ctx.cashFlowRows.reduce((acc, r) => acc + r.profit, 0);

    const cashFlowSection = `
        <section class="section">
            <h2 class="section-title">Ringkasan Arus Kas (${ctx.cashFlowPeriod === 'monthly' ? 'Bulanan' : 'Harian'})</h2>
            <table>
                <thead>
                    <tr>
                        <th class="col-no">No</th>
                        <th>${ctx.cashFlowPeriod === 'monthly' ? 'Periode Bulan' : 'Tanggal'}</th>
                        <th class="num">Pemasukan</th>
                        <th class="num">Operasional &amp; Iklan</th>
                        <th class="num">Komisi &amp; Bonus</th>
                        <th class="num">Total Keluar</th>
                        <th class="num">Laba Bersih</th>
                        <th class="num">Margin</th>
                        <th class="center">Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${ctx.cashFlowRows.length === 0
            ? '<tr><td colspan="9" class="empty">Belum ada data arus kas pada periode ini.</td></tr>'
            : ctx.cashFlowRows.map((r, idx) => `
                        <tr>
                            <td class="col-no">${idx + 1}</td>
                            <td class="bold">${escapeHtml(r.label)}</td>
                            <td class="num sky">${formatRp(r.revenue)}</td>
                            <td class="num">${formatRp(r.opExpenses)}</td>
                            <td class="num gold">${formatRp(r.commissionExpenses)}</td>
                            <td class="num rose">${formatRp(r.expenses)}</td>
                            <td class="num bold ${r.profit >= 0 ? 'emerald' : 'rose'}">${formatRp(r.profit)}</td>
                            <td class="num">${formatPct(r.profit, r.revenue)}</td>
                            <td class="center"><span class="badge ${r.profit >= 0 ? 'badge-ok' : 'badge-loss'}">${r.profit >= 0 ? 'UNTUNG' : 'RUGI'}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
                ${ctx.cashFlowRows.length > 0 ? `
                <tfoot>
                    <tr>
                        <td colspan="2">GRAND TOTAL (${ctx.cashFlowRows.length} Periode)</td>
                        <td class="num">${formatRp(cfRevenue)}</td>
                        <td class="num">${formatRp(cfOp)}</td>
                        <td class="num">${formatRp(cfComm)}</td>
                        <td class="num">${formatRp(cfTotalExp)}</td>
                        <td class="num ${cfProfit >= 0 ? 'emerald' : 'rose'}">${formatRp(cfProfit)}</td>
                        <td class="num">${formatPct(cfProfit, cfRevenue)}</td>
                        <td class="center">${cfProfit >= 0 ? 'UNTUNG' : 'RUGI'}</td>
                    </tr>
                </tfoot>` : ''}
            </table>
        </section>
    `;

    const salesSection = `
        <section class="section">
            <h2 class="section-title">Rincian Transaksi Pemasukan (${ctx.sales.length} Transaksi · ${summary.totalMapels} Mapel)</h2>
            <table>
                <thead>
                    <tr>
                        <th class="col-no">No</th>
                        <th>Tanggal</th>
                        <th>Staff</th>
                        <th>Kustomer / Instansi</th>
                        <th>Produk / Mapel</th>
                        <th class="center">Mapel</th>
                        <th class="num">Nominal</th>
                        <th class="num">Est. Komisi</th>
                    </tr>
                </thead>
                <tbody>
                    ${ctx.sales.length === 0
            ? '<tr><td colspan="8" class="empty">Tidak ada transaksi pemasukan pada periode/filter ini.</td></tr>'
            : ctx.sales.map((s, idx) => `
                        <tr>
                            <td class="col-no">${idx + 1}</td>
                            <td class="nowrap">${escapeHtml(s.date)}</td>
                            <td class="bold">${escapeHtml(s.staffName || '-')}</td>
                            <td>${escapeHtml(s.customer || '-')}</td>
                            <td class="small">${escapeHtml(s.product || '-')}</td>
                            <td class="center">${getSaleMapelCount(s)}</td>
                            <td class="num bold emerald">${formatRp(safeNum(s.amount))}</td>
                            <td class="num gold">${s.noCommission ? 'Rp 0 (Admin)' : formatRp(calcSaleBaseCommission(s, ctx.commissionSettings))}</td>
                        </tr>
                    `).join('')}
                </tbody>
                ${ctx.sales.length > 0 ? `
                <tfoot>
                    <tr>
                        <td colspan="5">GRAND TOTAL PEMASUKAN (${ctx.sales.length} Transaksi)</td>
                        <td class="center">${summary.totalMapels}</td>
                        <td class="num">${formatRp(summary.totalRevenue)}</td>
                        <td class="num">${formatRp(ctx.sales.reduce((acc, s) => acc + calcSaleBaseCommission(s, ctx.commissionSettings), 0))}</td>
                    </tr>
                </tfoot>` : ''}
            </table>
        </section>
    `;

    const expensesSection = `
        <section class="section">
            <h2 class="section-title">Rincian Pengeluaran Operasional &amp; Iklan (${ctx.expenses.length} Item)</h2>
            <table>
                <thead>
                    <tr>
                        <th class="col-no">No</th>
                        <th>Tanggal</th>
                        <th>Kategori</th>
                        <th>Tipe</th>
                        <th>Keterangan</th>
                        <th class="num">Nominal</th>
                    </tr>
                </thead>
                <tbody>
                    ${ctx.expenses.length === 0
            ? '<tr><td colspan="6" class="empty">Tidak ada pengeluaran operasional pada periode/filter ini.</td></tr>'
            : ctx.expenses.map((e, idx) => `
                        <tr>
                            <td class="col-no">${idx + 1}</td>
                            <td class="nowrap">${escapeHtml(e.date)}</td>
                            <td class="bold">${escapeHtml(e.category || 'Lain-lain')}</td>
                            <td>${String(e.id).startsWith('meta_') ? 'Otomatis Meta' : e.recurring ? 'Berulang' : 'Manual'}</td>
                            <td class="small">${escapeHtml(e.notes || '-')}</td>
                            <td class="num bold rose">${formatRp(safeNum(e.amount))}</td>
                        </tr>
                    `).join('')}
                </tbody>
                ${ctx.expenses.length > 0 ? `
                <tfoot>
                    <tr>
                        <td colspan="5">GRAND TOTAL PENGELUARAN OPERASIONAL &amp; IKLAN</td>
                        <td class="num">${formatRp(summary.totalOpExpenses)}</td>
                    </tr>
                </tfoot>` : ''}
            </table>
        </section>
    `;

    const bodySections =
        ctx.subTab === 'sales'
            ? salesSection
            : ctx.subTab === 'expenses'
                ? expensesSection
                : `${cashFlowSection}${salesSection}${expensesSection}`;

    const html = `<!doctype html>
<html lang="id">
<head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(reportTitle)} — ${escapeHtml(brandConfig.brand.name)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    <style>
        @page { size: A4 portrait; margin: 14mm 12mm 16mm 12mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body {
            margin: 0;
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            color: #0f172a;
            background: #ffffff;
            font-size: 10.5px;
            line-height: 1.45;
        }
        .accent-bar {
            height: 5px;
            background: linear-gradient(90deg, #0284c7 0%, #0369a1 60%, #b45309 100%);
            border-radius: 999px;
            margin-bottom: 14px;
        }
        .letterhead {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 16px;
            padding-bottom: 12px;
            border-bottom: 1.5px solid #e2e8f0;
            margin-bottom: 14px;
        }
        .brand-name { font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: -0.02em; margin: 0; }
        .brand-sub { font-size: 10px; color: #0284c7; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; margin: 2px 0 0; }
        .doc-meta { text-align: right; font-size: 9.5px; color: #475569; }
        .doc-meta strong { color: #0f172a; }
        .report-banner {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-left: 4px solid #0284c7;
            border-radius: 8px;
            padding: 10px 14px;
            margin-bottom: 14px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
        }
        .report-banner h1 { margin: 0; font-size: 13px; font-weight: 800; color: #0f172a; letter-spacing: 0.01em; }
        .report-banner .rule { font-size: 9px; color: #92400e; font-weight: 700; background: #fffbeb; border: 1px solid #fde68a; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }
        .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 16px;
        }
        .kpi {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 10px 12px;
        }
        .kpi-label { font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 4px; }
        .kpi-val { font-size: 13.5px; font-weight: 800; font-variant-numeric: tabular-nums; }
        .kpi-note { font-size: 8.5px; color: #64748b; margin-top: 2px; }
        .sky { color: #0284c7; }
        .gold { color: #b45309; }
        .emerald { color: #059669; }
        .rose { color: #e11d48; }
        .section { margin-bottom: 18px; page-break-inside: auto; }
        .section-title {
            font-size: 11px;
            font-weight: 800;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            margin: 0 0 8px;
            padding-left: 8px;
            border-left: 3px solid #b45309;
        }
        table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
        thead { display: table-header-group; }
        tfoot { display: table-row-group; }
        tr { page-break-inside: avoid; }
        th {
            background: #f0f9ff;
            color: #0c4a6e;
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.03em;
            text-align: left;
            padding: 7px 8px;
            border-top: 1px solid #bae6fd;
            border-bottom: 1.5px solid #0284c7;
        }
        td {
            padding: 6px 8px;
            border-bottom: 1px solid #e2e8f0;
            vertical-align: top;
            font-size: 9.5px;
        }
        tbody tr:nth-child(even) { background: #f8fafc; }
        tfoot td {
            background: #fffbeb;
            color: #0f172a;
            font-weight: 800;
            border-top: 1.5px solid #b45309;
            border-bottom: 1.5px solid #b45309;
            padding: 7px 8px;
        }
        .num { text-align: right; white-space: nowrap; }
        .center { text-align: center; }
        .col-no { width: 28px; text-align: center; color: #64748b; }
        .bold { font-weight: 700; }
        .small { font-size: 8.8px; color: #334155; }
        .nowrap { white-space: nowrap; }
        .empty { text-align: center; color: #94a3b8; padding: 14px; font-style: italic; }
        .badge { display: inline-block; padding: 2px 6px; border-radius: 999px; font-size: 8px; font-weight: 800; }
        .badge-ok { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
        .badge-loss { background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; }
        .signatures {
            margin-top: 26px;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            page-break-inside: avoid;
        }
        .sig-box { text-align: center; font-size: 9.5px; color: #475569; }
        .sig-line { margin: 48px auto 6px; width: 180px; border-bottom: 1px solid #64748b; }
        .sig-name { font-weight: 800; color: #0f172a; }
        .doc-footer {
            margin-top: 18px;
            padding-top: 8px;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            font-size: 8.5px;
            color: #94a3b8;
        }
    </style>
</head>
<body>
    <div class="accent-bar"></div>
    <header class="letterhead">
        <div>
            <h2 class="brand-name">${escapeHtml(brandConfig.brand.name)}</h2>
            <p class="brand-sub">${escapeHtml(brandConfig.brand.tagline)}</p>
        </div>
        <div class="doc-meta">
            <div>No. Dokumen: <strong>${escapeHtml(docNo)}</strong></div>
            <div>Periode: <strong>${escapeHtml(periodLabel)}</strong></div>
            <div>Dicetak: <strong>${escapeHtml(printedAt)}</strong></div>
        </div>
    </header>

    <div class="report-banner">
        <h1>${escapeHtml(reportTitle)}</h1>
        <span class="rule">Komisi: ${escapeHtml(ruleText)}</span>
    </div>

    <div class="kpi-grid">
        <div class="kpi">
            <div class="kpi-label">Total Pemasukan</div>
            <div class="kpi-val sky">${formatRp(summary.totalRevenue)}</div>
            <div class="kpi-note">${ctx.sales.length} transaksi · ${summary.totalMapels} mapel</div>
        </div>
        <div class="kpi">
            <div class="kpi-label">Operasional &amp; Iklan</div>
            <div class="kpi-val rose">${formatRp(summary.totalOpExpenses)}</div>
            <div class="kpi-note">${ctx.expenses.length} catatan biaya</div>
        </div>
        <div class="kpi">
            <div class="kpi-label">Komisi &amp; Bonus Staff</div>
            <div class="kpi-val gold">${formatRp(summary.totalCommission)}</div>
            <div class="kpi-note">Terhitung otomatis dari closing</div>
        </div>
        <div class="kpi">
            <div class="kpi-label">Laba Bersih (Net Profit)</div>
            <div class="kpi-val ${summary.netProfit >= 0 ? 'emerald' : 'rose'}">${formatRp(summary.netProfit)}</div>
            <div class="kpi-note">Margin Laba: <strong>${summary.marginPct}</strong></div>
        </div>
    </div>

    ${bodySections}

    <div class="signatures">
        <div class="sig-box">
            <div>Disiapkan Oleh,</div>
            <div class="sig-line"></div>
            <div class="sig-name">Admin Keuangan</div>
            <div>${escapeHtml(brandConfig.brand.name)}</div>
        </div>
        <div class="sig-box">
            <div>Disetujui Oleh,</div>
            <div class="sig-line"></div>
            <div class="sig-name">Pimpinan / Owner</div>
            <div>${escapeHtml(brandConfig.brand.name)}</div>
        </div>
    </div>

    <footer class="doc-footer">
        <span>Dokumen internal resmi ${escapeHtml(brandConfig.brand.name)} — Dihasilkan otomatis dari sistem keuangan.</span>
        <span>${escapeHtml(docNo)}</span>
    </footer>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document;
    if (!frameDoc || !iframe.contentWindow) {
        iframe.remove();
        window.print();
        return;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    const triggerPrint = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 1500);
    };

    if (frameDoc.readyState === 'complete') {
        setTimeout(triggerPrint, 350);
    } else {
        iframe.onload = () => setTimeout(triggerPrint, 350);
    }
}
