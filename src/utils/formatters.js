// Định dạng số tiền VND đồng nhất trên cả Android và iOS (ví dụ: 45.000 đ)
export function formatCurrency(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return '0 đ';
  }
  const rounded = Math.round(numeric);
  const sign = rounded < 0 ? '-' : '';
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${formatted} đ`;
}

// Định dạng số tiền kèm dấu +/- theo loại giao dịch
export function formatSignedCurrency(amount, type) {
  const prefix = type === 'income' ? '+' : '-';
  return `${prefix}${formatCurrency(Math.abs(Number(amount) || 0))}`;
}

// Định dạng ngày từ chuẩn YYYY-MM-DD sang DD/MM/YYYY để hiển thị
export function formatDateDisplay(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// Lấy ngày hôm nay theo chuẩn YYYY-MM-DD (giờ địa phương)
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Lấy chuỗi ngày cách hôm nay N ngày theo chuẩn YYYY-MM-DD
export function getDateDaysAgoString(daysAgo) {
  const target = new Date();
  target.setDate(target.getDate() - daysAgo);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Lấy khóa tháng YYYY-MM từ chuỗi ngày (mặc định là tháng hiện tại)
export function getMonthKey(dateStr) {
  if (dateStr && typeof dateStr === 'string' && dateStr.length >= 7) {
    return dateStr.slice(0, 7);
  }
  return getTodayDateString().slice(0, 7);
}

// Chuyển khóa tháng YYYY-MM sang nhãn "Tháng MM/YYYY"
export function formatMonthLabel(monthKey) {
  if (!monthKey || typeof monthKey !== 'string') return '';
  const [year, month] = monthKey.split('-');
  if (!year || !month) return monthKey;
  return `Tháng ${Number(month)}/${year}`;
}

// Tăng hoặc giảm tháng từ khóa YYYY-MM (delta = +1 hoặc -1)
export function shiftMonthKey(monthKey, delta) {
  const [yearStr, monthStr] = (monthKey || getMonthKey()).split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1 + delta, 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Kiểm tra chuỗi ngày có đúng định dạng YYYY-MM-DD và tồn tại trên lịch không
export function isValidDateString(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const testDate = new Date(year, month - 1, day);
  return (
    testDate.getFullYear() === year &&
    testDate.getMonth() === month - 1 &&
    testDate.getDate() === day
  );
}

// Chuyển chuỗi người dùng nhập thành số nguyên dương sạch (loại bỏ dấu chấm, phẩy, khoảng trắng)
export function parseAmountInput(rawValue) {
  if (typeof rawValue === 'number') {
    return Number.isFinite(rawValue) ? Math.round(rawValue) : NaN;
  }
  if (!rawValue || typeof rawValue !== 'string') return NaN;
  const cleaned = rawValue.replace(/[^0-9]/g, '');
  if (!cleaned) return NaN;
  return Number(cleaned);
}

// Tạo chuỗi ngày YYYY-MM-DD cho một ngày cụ thể trong tháng YYYY-MM
export function buildDateInMonth(monthKey, dayOfMonth) {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const maxDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(1, Number(dayOfMonth) || 1), maxDay);
  return `${yearStr}-${monthStr}-${String(safeDay).padStart(2, '0')}`;
}
