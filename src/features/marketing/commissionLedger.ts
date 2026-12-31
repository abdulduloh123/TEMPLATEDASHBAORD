import { brandConfig } from '../../lib/brandConfig';

export const COMMISSION_START = brandConfig.businessLogic.commissionStartDate;

export type CommissionSettings = {
    commissionRate: number;
    dailyBonusThreshold: number;
    dailyBonusAmount: number;
    commissionStartDate: string;
};

export const DEFAULT_COMMISSION_SETTINGS: CommissionSettings = {
    commissionRate: brandConfig.businessLogic.commissionRate,
    dailyBonusThreshold: brandConfig.businessLogic.dailyBonusThreshold,
    dailyBonusAmount: brandConfig.businessLogic.dailyBonusAmount,
    commissionStartDate: brandConfig.businessLogic.commissionStartDate,
};

export function resolveCommissionSettings(appSettings?: Record<string, unknown> | null): CommissionSettings {
    const rateRaw = appSettings?.commissionRate;
    const thresholdRaw = appSettings?.dailyBonusThreshold;
    const bonusRaw = appSettings?.dailyBonusAmount;
    const startRaw = appSettings?.commissionStartDate;

    const commissionRate =
        rateRaw !== undefined && rateRaw !== '' && Number.isFinite(Number(rateRaw)) && Number(rateRaw) >= 0
            ? Number(rateRaw)
            : DEFAULT_COMMISSION_SETTINGS.commissionRate;
    const dailyBonusThreshold =
        thresholdRaw !== undefined && thresholdRaw !== '' && Number.isFinite(Number(thresholdRaw)) && Number(thresholdRaw) >= 0
            ? Number(thresholdRaw)
            : DEFAULT_COMMISSION_SETTINGS.dailyBonusThreshold;
    const dailyBonusAmount =
        bonusRaw !== undefined && bonusRaw !== '' && Number.isFinite(Number(bonusRaw)) && Number(bonusRaw) >= 0
            ? Number(bonusRaw)
            : DEFAULT_COMMISSION_SETTINGS.dailyBonusAmount;
    const commissionStartDate =
        typeof startRaw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(startRaw)
            ? startRaw
            : DEFAULT_COMMISSION_SETTINGS.commissionStartDate;

    return { commissionRate, dailyBonusThreshold, dailyBonusAmount, commissionStartDate };
}

type Sale = { date: string; amount: number; staffName?: string; paymentStatus?: string; noCommission?: boolean };
type Payout = { staffName?: string; amount: number; payoutDate?: string; note?: string; ledger?: boolean };

export type LedgerEntry = { date: string; label: string; amount: number; balance: number };

/** Sales an admin enters for the business itself carry noCommission: no commission and no daily bonus. */
export const earnsCommission = (sale: { noCommission?: boolean }) => !sale.noCommission;

export function calcDailyBonus(total: number, settings: CommissionSettings = DEFAULT_COMMISSION_SETTINGS) {
    const { dailyBonusThreshold: threshold, dailyBonusAmount: bonus } = settings;
    return threshold > 0 && bonus > 0 && total >= threshold ? bonus * Math.floor(total / threshold) : 0;
}

function commissionByDay(sales: Sale[], settings: CommissionSettings) {
    const days = new Map<string, number>();
    for (const sale of sales) days.set(sale.date, (days.get(sale.date) ?? 0) + sale.amount);
    return [...days].map(([date, total]) => ({
        date,
        amount: total * settings.commissionRate + calcDailyBonus(total, settings),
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
