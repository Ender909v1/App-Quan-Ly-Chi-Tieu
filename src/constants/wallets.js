// Danh sách nguồn tiền mặc định (Tiền mặt, Tài khoản ngân hàng, Ví điện tử)
export const DEFAULT_WALLETS = [
  {
    id: 'cash',
    name: 'Tiền mặt',
    type: 'cash',
    icon: 'cash-outline',
    color: '#16A34A',
    initialBalance: 0,
  },
  {
    id: 'bank',
    name: 'Tài khoản ngân hàng',
    type: 'bank',
    icon: 'card-outline',
    color: '#2563EB',
    initialBalance: 0,
  },
  {
    id: 'ewallet',
    name: 'Ví điện tử',
    type: 'ewallet',
    icon: 'wallet-outline',
    color: '#9333EA',
    initialBalance: 0,
  },
];

// Các loại nguồn tiền dùng khi người dùng thêm ví mới
export const WALLET_TYPES = [
  { type: 'cash', label: 'Tiền mặt', icon: 'cash-outline', color: '#16A34A' },
  { type: 'bank', label: 'Ngân hàng', icon: 'card-outline', color: '#2563EB' },
  { type: 'ewallet', label: 'Ví điện tử', icon: 'wallet-outline', color: '#9333EA' },
];

// Tìm thông tin nguồn tiền theo walletId (mặc định trả về Tiền mặt nếu không tìm thấy)
export function getWalletInfo(wallets, walletId) {
  const list = Array.isArray(wallets) && wallets.length > 0 ? wallets : DEFAULT_WALLETS;
  return (
    list.find((w) => w.id === walletId) ||
    DEFAULT_WALLETS.find((w) => w.id === walletId) ||
    list[0]
  );
}
