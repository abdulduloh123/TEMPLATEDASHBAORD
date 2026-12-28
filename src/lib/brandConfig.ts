import rawConfig from '../../brand.config.json';

function cleanPlaceholder(value: string, fallback: string): string {
  if (!value || /\{\{[A-Z0-9_]+\}\}/.test(value)) return fallback;
  return value;
}

function cleanList(values: string[], fallback: string[]): string[] {
  const cleaned = values.filter((v) => v && !/\{\{[A-Z0-9_]+\}\}/.test(v));
  return cleaned.length > 0 ? cleaned : fallback;
}

export const brandConfig = {
  brand: {
    name: import.meta.env.VITE_BRAND_NAME || cleanPlaceholder(rawConfig.brand.name, 'Dashboard Brand'),
    shortName: cleanPlaceholder(rawConfig.brand.shortName, 'BRAND'),
    tagline: cleanPlaceholder(rawConfig.brand.tagline, 'Internal Sales & Operations Dashboard'),
    niche: cleanPlaceholder(rawConfig.brand.niche, 'Digital Products'),
    toneOfVoice: cleanPlaceholder(rawConfig.brand.toneOfVoice, 'Profesional & Ramah'),
    domain: cleanPlaceholder(rawConfig.brand.domain, 'https://dashboard.example.com'),
    crmSourceName: cleanPlaceholder(rawConfig.brand.crmSourceName, 'DashboardCRM'),
    sessionStorageKey: cleanPlaceholder(rawConfig.brand.sessionStorageKey, 'whitelabel_dashboard_session'),
    faviconUrl: cleanPlaceholder(rawConfig.brand.faviconUrl, '/favicon.svg'),
  },
  theme: {
    primaryColor: cleanPlaceholder(rawConfig.theme.primaryColor, '#1e3a8a'),
    accentColor: cleanPlaceholder(rawConfig.theme.accentColor, '#fbbf24'),
    fontFamily: cleanPlaceholder(rawConfig.theme.fontFamily, 'Poppins'),
    googleFontUrl: cleanPlaceholder(
      rawConfig.theme.googleFontUrl,
      'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap',
    ),
  },
  contact: {
    adminEmail: cleanPlaceholder(rawConfig.contact.adminEmail, 'admin@example.com'),
    whatsappNumbers: cleanList(rawConfig.contact.whatsappNumbers, ['+6280000000000']),
    defaultWaMessage: cleanPlaceholder(rawConfig.contact.defaultWaMessage, 'Halo Admin, saya tertarik dengan produk Anda'),
    leadFollowUpTemplate: cleanPlaceholder(
      rawConfig.contact.leadFollowUpTemplate,
      'Halo Bpk/Ibu {nama}, terima kasih sudah menghubungi kami. Apakah ada produk/layanan yang sedang dibutuhkan saat ini?',
    ),
  },
  invoice: {
    headerTitle: cleanPlaceholder(rawConfig.invoice.headerTitle, 'INVOICE PEMBAYARAN'),
    subtitle: cleanPlaceholder(rawConfig.invoice.subtitle, 'BUKTI PEMBAYARAN RESMI'),
    prefix: cleanPlaceholder(rawConfig.invoice.prefix, 'INV'),
    customerLabel: cleanPlaceholder(rawConfig.invoice.customerLabel, 'Nama Pelanggan'),
    productFormatLabel: cleanPlaceholder(rawConfig.invoice.productFormatLabel, 'Digital / Paket Produk'),
  },
  catalog: {
    categoryLabel: cleanPlaceholder(rawConfig.catalog.categoryLabel, 'Kategori'),
    itemNameLabel: cleanPlaceholder(rawConfig.catalog.itemNameLabel, 'Nama Produk / Paket'),
    customerPlaceholder: cleanPlaceholder(rawConfig.catalog.customerPlaceholder, 'Masukkan nama pelanggan / instansi'),
    notesPlaceholder: cleanPlaceholder(rawConfig.catalog.notesPlaceholder, 'Contoh: Pembayaran via transfer bank, pengiriman ke WA utama'),
    categories: cleanList(rawConfig.catalog.categories, ['Kategori A', 'Kategori B', 'Kategori C', 'Umum/Custom']),
    salesItemGroups: cleanList(rawConfig.catalog.salesItemGroups, ['Tier 1', 'Tier 2', 'Tier 3', 'Paket Lengkap', 'Kustom / Lainnya']),
    defaultPrices: rawConfig.catalog.defaultPrices,
  },
  businessLogic: {
    currency: rawConfig.businessLogic.currency || 'IDR',
    locale: rawConfig.businessLogic.locale || 'id-ID',
    commissionStartDate: cleanPlaceholder(rawConfig.businessLogic.commissionStartDate, '2026-01-01'),
    commissionRate: Number(rawConfig.businessLogic.commissionRate) || 0.1,
    dailyBonusThreshold: Number(rawConfig.businessLogic.dailyBonusThreshold) || 1000000,
    dailyBonusAmount: Number(rawConfig.businessLogic.dailyBonusAmount) || 50000,
    adCostStartDate: cleanPlaceholder(rawConfig.businessLogic.adCostStartDate, '2026-01-01'),
    adCostCategory: rawConfig.businessLogic.adCostCategory || 'Iklan Meta',
    saleSources: rawConfig.businessLogic.saleSources || ['Meta', 'TikTok', 'WA langsung', 'Referensi', 'Pelanggan lama', 'Lainnya'],
  },
  driveSamples: {
    explorerTitle: cleanPlaceholder(rawConfig.driveSamples.explorerTitle, 'Live File Explorer'),
    searchExamples: cleanList(rawConfig.driveSamples.searchExamples, ['paket utama', 'katalog terbaru', 'sampel produk']),
  },
};
