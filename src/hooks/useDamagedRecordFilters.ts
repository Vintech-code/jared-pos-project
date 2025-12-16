import { useMemo } from 'react';
import { DamagedProduct } from '../services/damagedProductsService';
import { Product as InventoryProduct } from '../services/inventoryService';

export type DamagedRecordView = {
  record: DamagedProduct;
  variantLabel: string;
  productImage?: string;
  formattedDate: string;
  isInternal: boolean;
  actionLabel: string;
  actionBadge: string;
  unitPrice: number;
};

type Params = {
  records: DamagedProduct[];
  inventorySnapshot: InventoryProduct[];
  selectedType: 'all' | 'customer' | 'admin';
  selectedReason: string;
  selectedAction: string;
  searchQuery: string;
};

const getInternalActionLabel = (reason: string | undefined | null): string | null => {
  const r = (reason || '').toLowerCase();
  if (r.includes('other')) return 'N/A';
  if (r.includes('damaged from delivery')) return 'Return to Supplier';
  if (r.includes('defective')) return 'Return to Supplier';
  if (r.includes('near expiration') || r.includes('expiring')) return 'Expiring Soon';
  if (r.includes('warehouse')) return 'Written Off';
  if (r.includes('unusable') || r.includes('broken')) return 'Written Off';
  return null;
};

const formatDisplayDate = (value: string | Date | undefined | null): string => {
  if (!value) return 'N/A';
  const normalized = typeof value === 'string' && value.includes(' ') && !value.toLowerCase().endsWith('z')
    ? value.replace(' ', 'T')
    : value;
  const dateObj = new Date(normalized as string | Date);
  if (Number.isNaN(dateObj.getTime())) return 'N/A';
  return dateObj.toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Manila',
  });
};

const getActionBadgeClasses = (action: string) => {
  switch (action) {
    case 'N/A':
      return 'bg-slate-100 text-slate-600';
    case 'Return to Supplier':
      return 'bg-amber-50 text-amber-700';
    case 'Expiring Soon':
      return 'bg-yellow-50 text-yellow-700';
    case 'Written-off':
    case 'Written Off':
      return 'bg-rose-50 text-rose-700';
    case 'Replacement':
      return 'bg-emerald-50 text-emerald-700';
    case 'Refund Cash':
      return 'bg-blue-50 text-blue-700';
    case 'Pending':
      return 'bg-slate-50 text-slate-600';
    default:
      return 'bg-emerald-50 text-emerald-700';
  }
};

const deriveActionTaken = (product: DamagedProduct, isInternal: boolean): string => {
  const reason = (product.reason || '').toLowerCase();
  if (isInternal) return 'Written-off';
  if (reason.includes('other')) return 'N/A';
  return product.action_taken || 'N/A';
};

export const useDamagedRecordFilters = ({
  records,
  inventorySnapshot,
  selectedType,
  selectedReason,
  selectedAction,
  searchQuery,
}: Params) => {
  const inventoryIndex = useMemo(() => {
    const index = new Map<string, InventoryProduct>();
    inventorySnapshot.forEach((item) => {
      index.set(item.name.toLowerCase(), item);
    });
    return index;
  }, [inventorySnapshot]);

  const searchQueryLower = useMemo(() => searchQuery.toLowerCase(), [searchQuery]);
  const selectedReasonLower = useMemo(() => selectedReason.toLowerCase(), [selectedReason]);

  const filteredProducts = useMemo(() => {
    return records.filter((product) => {
      const inventoryProduct = inventoryIndex.get(product.product_name.toLowerCase());
      const inventoryVariant = inventoryProduct?.variants?.find(
        (variant) => variant.unitLabel?.toLowerCase() === (product.unit_of_measurement || '').toLowerCase()
      );
      const variantSku = inventoryVariant?.sku;
      const matchesSearch =
        product.product_name.toLowerCase().includes(searchQueryLower) ||
        (product.sku && product.sku.toLowerCase().includes(searchQueryLower)) ||
        (variantSku && variantSku.toLowerCase().includes(searchQueryLower)) ||
        product.customer_name.toLowerCase().includes(searchQueryLower);

      const customerNameLower = (product.customer_name || '').toLowerCase();
      const isInternal = customerNameLower.includes('admin') || customerNameLower.includes('internal');
      const derivedAction = deriveActionTaken(product, isInternal);

      const matchesType =
        selectedType === 'all' ? true : selectedType === 'admin' ? isInternal : !isInternal;

      const matchesReason =
        selectedReason === 'all'
          ? true
          : (product.reason || '').toLowerCase().includes(selectedReasonLower);
      const matchesAction = selectedAction === 'all' || derivedAction === selectedAction;

      return matchesSearch && matchesType && matchesReason && matchesAction;
    });
  }, [records, inventoryIndex, searchQueryLower, selectedType, selectedReason, selectedReasonLower, selectedAction]);

  const recordsView: DamagedRecordView[] = useMemo(
    () =>
      filteredProducts.map((product) => {
        const inventoryProduct = inventoryIndex.get(product.product_name.toLowerCase());
        const variantMatch = inventoryProduct?.variants?.find(
          (variant) => variant.unitLabel?.toLowerCase() === (product.unit_of_measurement || '').toLowerCase()
        );
        const variantLabel = product.unit_of_measurement || variantMatch?.unitLabel || '—';
        const productImage = product.image || inventoryProduct?.imageUrl;
        const displayDate = product.logged_at || product.date || product.created_at;
        const formattedDate = formatDisplayDate(displayDate);
        const customerNameLower = (product.customer_name || '').toLowerCase();
        const isInternal = customerNameLower.includes('admin') || customerNameLower.includes('internal');
        const actionLabel = deriveActionTaken(product, isInternal);
        const actionBadge = getActionBadgeClasses(actionLabel);
        const unitPrice = variantMatch?.unitPrice ?? inventoryProduct?.unitPrice ?? 0;

        return {
          record: product,
          variantLabel,
          productImage,
          formattedDate,
          isInternal,
          actionLabel,
          actionBadge,
          unitPrice,
        };
      }),
    [filteredProducts, inventoryIndex]
  );

  return { recordsView, formatDisplayDate, getActionBadgeClasses, deriveActionTaken };
};
