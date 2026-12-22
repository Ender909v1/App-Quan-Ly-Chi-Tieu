// Danh sách danh mục Chi tiêu kèm tên icon Ionicons và màu sắc phân biệt
export const EXPENSE_CATEGORIES = [
  { name: 'Ăn uống', icon: 'restaurant-outline', color: '#F97316' },
  { name: 'Di chuyển', icon: 'bicycle-outline', color: '#0EA5E9' },
  { name: 'Nhà ở & Hóa đơn', icon: 'home-outline', color: '#8B5CF6' },
  { name: 'Mua sắm', icon: 'bag-handle-outline', color: '#EC4899' },
  { name: 'Học tập', icon: 'book-outline', color: '#2563EB' },
  { name: 'Giải trí', icon: 'film-outline', color: '#14B8A6' },
  { name: 'Khác', icon: 'ellipsis-horizontal-circle-outline', color: '#6B7280' },
];

// Danh sách danh mục Thu nhập kèm tên icon Ionicons và màu sắc
export const INCOME_CATEGORIES = [
  { name: 'Lương', icon: 'briefcase-outline', color: '#16A34A' },
  { name: 'Thưởng', icon: 'gift-outline', color: '#EAB308' },
  { name: 'Làm thêm', icon: 'laptop-outline', color: '#059669' },
  { name: 'Thu nhập khác', icon: 'cash-outline', color: '#10B981' },
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

// Lấy danh sách danh mục theo loại giao dịch (income | expense | all)
export function getCategoriesByType(type) {
  if (type === 'income') return INCOME_CATEGORIES;
  if (type === 'expense') return EXPENSE_CATEGORIES;
  return ALL_CATEGORIES;
}

// Tìm thông tin icon và màu sắc theo tên danh mục
export function getCategoryInfo(categoryName) {
  const found = ALL_CATEGORIES.find((cat) => cat.name === categoryName);
  return (
    found || {
      name: categoryName || 'Khác',
      icon: 'pricetag-outline',
      color: '#6B7280',
    }
  );
}
