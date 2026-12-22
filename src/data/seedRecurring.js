// Danh sách khoản chi định kỳ hằng tháng mẫu (tiền trọ, cước mạng)
export const SEED_RECURRING_ITEMS = [
  {
    id: 'rec_001',
    title: 'Tiền thuê trọ',
    amount: 2200000,
    type: 'expense',
    category: 'Nhà ở & Hóa đơn',
    walletId: 'bank',
    dayOfMonth: 2,
    note: 'Khoản định kỳ hằng tháng (bao gồm điện nước và wifi)',
    active: true,
    lastGeneratedMonth: '2026-12',
  },
  {
    id: 'rec_002',
    title: 'Cước mạng & 4G',
    amount: 90000,
    type: 'expense',
    category: 'Nhà ở & Hóa đơn',
    walletId: 'ewallet',
    dayOfMonth: 17,
    note: 'Gia hạn gói cước mạng định kỳ hằng tháng',
    active: true,
    lastGeneratedMonth: '2026-12',
  },
];
