export type Sale = { id: string; date: string; amount: number; product?: string; mapelCount?: number; noCommission?: boolean; staffName?: string; leadId?: string | null; source?: string | null; campaign?: string | null };
export type Lead = { id: string; date?: string; source?: string | null; campaign?: string | null };
export type AdDay = { date: string; campaigns: { id: string; name: string; spend: number; impressions: number; clicks: number; chats?: number }[] };

// Meta spend counts as an expense from this day on; earlier ad costs stay as the manual Marketing records.
import { brandConfig } from '../../lib/brandConfig';
import { calcDailyBonusFromDay, calcSaleBaseCommission, DEFAULT_COMMISSION_SETTINGS, getSaleMapelCount, type CommissionSettings } from './commissionLedger';

export const AD_COST_START = brandConfig.businessLogic.adCostStartDate;
export const AD_COST_CATEGORY = brandConfig.businessLogic.adCostCategory;

export type AdExpense = { id: string; date: string; amount: number; category: string; notes: string };

export function adExpenseRows(days: AdDay[]): AdExpense[] {
    return days
        .filter((day) => day.date >= AD_COST_START)
        .map((day) => ({ id: `meta_${day.date}`, date: day.date, amount: day.campaigns.reduce((total, item) => total + item.spend, 0), category: AD_COST_CATEGORY, notes: 'Otomatis dari Meta' }))
        .filter((row) => row.amount > 0);
}

export const SALE_SOURCES = brandConfig.businessLogic.saleSources;
const UNKNOWN = 'Belum diisi';
const NO_CAMPAIGN = 'Kampanye tidak diketahui';

export type Row = { label: string; spend: number; impressions: number; clicks: number; chats: number; leads: number; closings: number; revenue: number; commission: number };

const blank = (label: string): Row => ({ label, spend: 0, impressions: 0, clicks: 0, chats: 0, leads: 0, closings: 0, revenue: 0, commission: 0 });

const leadSource = (source?: string | null) => {
    const value = (source ?? '').toLowerCase();
    if (value === 'facebook' || value === 'instagram') return 'Meta';
    if (value === 'tiktok') return 'TikTok';
    if (value === 'whatsapp') return 'WA langsung';
    return value && value !== 'direct' ? value : 'Lainnya';
};

/** Uses the active commission rule (per mapel or percent + daily bonus, dynamically configurable by Admin). */
export function saleCommissions(sales: Sale[], settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS) {
    const perDay = new Map<string, { amount: number; mapels: number }>();
    const key = (sale: Sale) => `${sale.staffName}_${sale.date}`;
    for (const sale of sales) {
        if (sale.noCommission) continue;
        const cur = perDay.get(key(sale)) ?? { amount: 0, mapels: 0 };
        cur.amount += sale.amount;
        cur.mapels += getSaleMapelCount(sale);
        perDay.set(key(sale), cur);
    }
    return new Map(sales.map((sale) => {
        if (sale.noCommission) return [sale.id, 0];
        const totals = perDay.get(key(sale)) ?? { amount: 0, mapels: 0 };
        const bonus = calcDailyBonusFromDay(totals, settings);
        const share = settings.bonusMode === 'per_mapel'
            ? (totals.mapels ? getSaleMapelCount(sale) / totals.mapels : 0)
            : (totals.amount ? sale.amount / totals.amount : 0);
        return [sale.id, calcSaleBaseCommission(sale, settings) + bonus * share];
    }));
}

const localDay = (iso?: string) => {
    if (!iso) return '';
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-CA');
};

const norm = (value: string) => value.trim().toLowerCase();

export function buildReport(days: AdDay[], allSales: Sale[], allLeads: Lead[], from: string, to: string, settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS) {
    const inRange = (day: string) => day >= from && day <= to;
    const sales = allSales.filter((sale) => inRange(sale.date));
    const commissions = saleCommissions(allSales, settings);
    const leadsById = new Map(allLeads.map((lead) => [lead.id, lead]));

    const sources = new Map<string, Row>();
    const campaigns = new Map<string, Row>();
    const row = (map: Map<string, Row>, label: string, key = label) => {
        if (!map.has(key)) map.set(key, blank(label));
        return map.get(key)!;
    };

    for (const day of days) {
        for (const campaign of day.campaigns) {
            for (const target of [row(sources, 'Meta'), row(campaigns, campaign.name, norm(campaign.name))]) {
                target.spend += campaign.spend;
                target.impressions += campaign.impressions;
                target.clicks += campaign.clicks;
                target.chats += campaign.chats ?? 0;
            }
        }
    }

    for (const lead of allLeads) {
        if (!inRange(localDay(lead.date))) continue;
        const source = leadSource(lead.source);
        row(sources, source).leads++;
        if (source === 'Meta' && lead.campaign) row(campaigns, lead.campaign, norm(lead.campaign)).leads++;
    }

    for (const sale of sales) {
        const lead = sale.leadId ? leadsById.get(sale.leadId) : undefined;
        const source = lead ? leadSource(lead.source) : sale.source || UNKNOWN;
        const targets = [row(sources, source)];
        const campaign = lead?.campaign || sale.campaign;
        if (source === 'Meta') targets.push(campaign ? row(campaigns, campaign, norm(campaign)) : row(campaigns, NO_CAMPAIGN, '\0'));
        for (const target of targets) {
            target.closings++;
            target.revenue += sale.amount;
            target.commission += commissions.get(sale.id) ?? 0;
        }
    }

    const byRevenue = (a: Row, b: Row) => b.spend - a.spend || b.revenue - a.revenue;
    return { sources: [...sources.values()].sort(byRevenue), campaigns: [...campaigns.values()].sort(byRevenue) };
}

export const profit = (row: Row) => row.revenue - row.commission - row.spend;
export const roas = (row: Row) => (row.spend ? row.revenue / row.spend : null);
