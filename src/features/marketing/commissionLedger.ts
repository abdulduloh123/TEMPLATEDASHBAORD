import { brandConfig } from '../../lib/brandConfig';

export const COMMISSION_START = brandConfig.businessLogic.commissionStartDate;

export type CommissionMode = 'per_mapel' | 'percent';
export type BonusMode = 'per_mapel' | 'omzet';

export type CommissionSettings = {
    commissionMode: CommissionMode;
    commissionPerMapel: number;
    commissionRate: number;
    bonusMode: BonusMode;
    dailyBonusThreshold: number;
    dailyBonusAmount: number;
    commissionStartDate: string;
};

export const DEFAULT_COMMISSION_SETTINGS: CommissionSettings = {
    commissionMode: 'per_mapel',
    commissionPerMapel: 5000,
    commissionRate: brandConfig.businessLogic.commissionRate,
    bonusMode: 'per_mapel',
    dailyBonusThreshold: 10,
    dailyBonusAmount: brandConfig.businessLogic.dailyBonusAmount,
    commissionStartDate: brandConfig.businessLogic.commissionStartDate,
};

export function resolveCommissionSettings(appSettings?: Record<string, unknown> | null): CommissionSettings {
    const modeRaw = appSettings?.commissionMode;
    const perMapelRaw = appSettings?.commissionPerMapel;
    const rateRaw = appSettings?.commissionRate;
    const bonusModeRaw = appSettings?.bonusMode;
    const thresholdRaw = appSettings?.dailyBonusThreshold;
    const bonusRaw = appSettings?.dailyBonusAmount;
    const startRaw = appSettings?.commissionStartDate;

    const commissionMode: CommissionMode = modeRaw === 'percent' ? 'percent' : 'per_mapel';
    const commissionPerMapel =
        perMapelRaw !== undefined && perMapelRaw !== '' && Number.isFinite(Number(perMapelRaw)) && Number(perMapelRaw) >= 0
            ? Number(perMapelRaw)
            : DEFAULT_COMMISSION_SETTINGS.commissionPerMapel;
    const commissionRate =
        rateRaw !== undefined && rateRaw !== '' && Number.isFinite(Number(rateRaw)) && Number(rateRaw) >= 0
            ? Number(rateRaw)
            : DEFAULT_COMMISSION_SETTINGS.commissionRate;
    const bonusMode: BonusMode = bonusModeRaw === 'omzet' ? 'omzet' : 'per_mapel';
    const dailyBonusThreshold =
        thresholdRaw !== undefined && thresholdRaw !== '' && Number.isFinite(Number(thresholdRaw)) && Number(thresholdRaw) >= 0
            ? Number(thresholdRaw)
            : (bonusMode === 'omzet' ? brandConfig.businessLogic.dailyBonusThreshold : DEFAULT_COMMISSION_SETTINGS.dailyBonusThreshold);
    const dailyBonusAmount =
        bonusRaw !== undefined && bonusRaw !== '' && Number.isFinite(Number(bonusRaw)) && Number(bonusRaw) >= 0
            ? Number(bonusRaw)
            : DEFAULT_COMMISSION_SETTINGS.dailyBonusAmount;
    const commissionStartDate =
        typeof startRaw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(startRaw)
            ? startRaw
            : DEFAULT_COMMISSION_SETTINGS.commissionStartDate;

    return {
        commissionMode,
        commissionPerMapel,
        commissionRate,
        bonusMode,
        dailyBonusThreshold,
        dailyBonusAmount,
        commissionStartDate,
    };
}

export type Sale = {
    date: string;
    amount: number;
    product?: string;
    mapelCount?: number;
    staffName?: string;
    paymentStatus?: string;
    noCommission?: boolean;
};
type Payout = { staffName?: string; amount: number; payoutDate?: string; note?: string; ledger?: boolean };

export type LedgerEntry = { date: string; label: string; amount: number; balance: number };

/** Sales an admin enters for the business itself carry noCommission: no commission and no daily bonus. */
export const earnsCommission = (sale: { noCommission?: boolean }) => !sale.noCommission;

/** Counts how many mapel/items were sold in a transaction (falls back to counting [item] blocks in product string). */
export function getSaleMapelCount(sale: { mapelCount?: number; product?: string }): number {
    if (typeof sale.mapelCount === 'number' && Number.isFinite(sale.mapelCount) && sale.mapelCount > 0) {
        return Math.round(sale.mapelCount);
    }
    if (typeof sale.product === 'string' && sale.product.trim()) {
        const bracketMatches = sale.product.match(/\[[^\]]+\]/g);
        if (bracketMatches && bracketMatches.length > 0) return bracketMatches.length;
    }
    return 1;
}

export function calcSaleBaseCommission(
    sale: { amount: number; product?: string; mapelCount?: number; noCommission?: boolean },
    settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS,
): number {
    if (sale.noCommission) return 0;
    if (settings.commissionMode === 'per_mapel') {
        return getSaleMapelCount(sale) * settings.commissionPerMapel;
    }
    return sale.amount * settings.commissionRate;
}

export function calcDailyMultipliers(
    dayTotals: { amount: number; mapels: number },
    settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS,
): number {
    const { dailyBonusThreshold: threshold, dailyBonusAmount: bonus, bonusMode } = settings;
    if (threshold <= 0 || bonus <= 0) return 0;
    const metric = bonusMode === 'per_mapel' ? dayTotals.mapels : dayTotals.amount;
    return metric >= threshold ? Math.floor(metric / threshold) : 0;
}

export function calcDailyBonusFromDay(
    dayTotals: { amount: number; mapels: number },
    settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS,
): number {
    return calcDailyMultipliers(dayTotals, settings) * settings.dailyBonusAmount;
}

export function calcDailyBonus(total: number, settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS) {
    return calcDailyBonusFromDay({ amount: total, mapels: total }, settings);
}

export function formatCommissionRuleLabel(settings: CommissionSettings): string {
    if (settings.commissionMode === 'per_mapel') {
        return `Rp ${settings.commissionPerMapel.toLocaleString('id-ID')}/mapel`;
    }
    return `${Number((settings.commissionRate * 100).toFixed(2))}%`;
}

export function formatBonusRuleLabel(settings: CommissionSettings): string {
    if (settings.dailyBonusThreshold <= 0 || settings.dailyBonusAmount <= 0) return 'Nonaktif';
    if (settings.bonusMode === 'per_mapel') {
        return `Kelipatan ${settings.dailyBonusThreshold.toLocaleString('id-ID')} mapel/hari`;
    }
    return `Kelipatan Rp ${settings.dailyBonusThreshold.toLocaleString('id-ID')}/hari`;
}

function commissionByDay(sales: Sale[], settings: CommissionSettings) {
    const days = new Map<string, { amount: number; mapels: number; base: number }>();
    for (const sale of sales) {
        const cur = days.get(sale.date) ?? { amount: 0, mapels: 0, base: 0 };
        cur.amount += sale.amount;
        cur.mapels += getSaleMapelCount(sale);
        cur.base += calcSaleBaseCommission(sale, settings);
        days.set(sale.date, cur);
    }
    return [...days].map(([date, totals]) => ({
        date,
        amount: totals.base + calcDailyBonusFromDay(totals, settings),
    }));
}

/** Balance = what was unpaid before the start date, plus commission earned since, minus balance payouts. Nothing is stored. */
export function staffLedger(
    staffName: string,
    allSales: Sale[],
    allPayouts: Payout[],
    settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS,
) {
    const startDate = settings.commissionStartDate || COMMISSION_START;
    const sales = allSales.filter((sale) => sale.staffName === staffName && earnsCommission(sale));
    const before = sales.filter((sale) => sale.date < startDate && sale.paymentStatus !== 'paid');
    const opening = commissionByDay(before, settings).reduce((total, day) => total + day.amount, 0);
    const days = commissionByDay(sales.filter((sale) => sale.date >= startDate), settings);
    const payouts = allPayouts.filter((payout) => payout.ledger && payout.staffName === staffName);

    const items = [
        ...days.map((day) => ({ date: day.date, label: 'Komisi dan bonus', amount: day.amount })),
        ...payouts.map((payout) => ({ date: payout.payoutDate ?? '', label: payout.note ? `Pencairan: ${payout.note}` : 'Pencairan', amount: -payout.amount })),
    ].sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);

    let balance = opening;
    const entries: LedgerEntry[] = items.map((item) => {
        balance += item.amount;
        return { ...item, balance };
    });
    return {
        opening,
        earned: days.reduce((total, day) => total + day.amount, 0),
        paid: payouts.reduce((total, payout) => total + payout.amount, 0),
        balance,
        entries: entries.reverse(),
    };
}

export function staffNames(sales: Sale[]) {
    return [...new Set(sales.map((sale) => sale.staffName).filter((name): name is string => Boolean(name)))].sort();
}
