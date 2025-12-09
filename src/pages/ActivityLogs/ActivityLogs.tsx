import { useCallback, useEffect, useMemo, useState, lazy, Suspense } from 'react';
import AdvancedDateRangePicker from '../../components/ui/AdvancedDateRangePicker';
import Select from 'react-select';
import { endOfDay, startOfDay } from 'date-fns';
import PageLayout from '../../components/PageLayout';
import { notificationService, type Notification } from '../../services/notificationService';
import {
  formatNotificationDate
} from '../../utils/notificationHelpers';

const typeLabels: Record<string, string> = {
  product_added: 'Product Added',
  inventory_update: 'Inventory Updated',
  customer_added: 'Customer Added',
  damaged_product_reported: 'Damaged Report',
  product_received: 'Stock Received',
  product_deducted: 'Stock Deducted',
  product_archived: 'Product Archived',
  product_configured: 'Product Configured',
  product_unhidden: 'Product Unhidden',
  customer_product_added: 'Customer Purchase',
  out_of_stock: 'Out of Stock',
  critical_stock: 'Critical Stock',
  low_stock: 'Low Stock',
  product_refunded: 'Product Refunded',
  inventory_deducted: 'Inventory Deducted'
};

const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'unread', label: 'Unread only' },
  { value: 'read', label: 'Read only' }
];

const typeOptions = Object.entries(typeLabels).map(([value, label]) => ({ value, label }));

type NotificationType = keyof typeof typeLabels | string;

const PAGE_SIZE = 20;
const CACHE_KEY = 'activityLogsCache_v1';

const LogList = lazy(() => import('./LogList.tsx')); // defer heavier list rendering

const ActivityLogs = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedType, setSelectedType] = useState<NotificationType | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const hydrateFromCache = useCallback(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) return null;
      const parsed = JSON.parse(cached) as { ts: number; data: Notification[] };
      if (!parsed?.data) return null;
      return parsed.data;
    } catch {
      return null;
    }
  }, []);

  const persistToCache = useCallback((data: Notification[]) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
    } catch {
      /* ignore quota */
    }
  }, []);

  const normalizeNotifications = useCallback((items: Notification[]) => (
    items.map((n) => ({
      ...n,
      message: n.message || '',
      product_name: n.product_name || '',
      type: n.type || 'inventory_update'
    }))
  ), []);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
      const [response] = await Promise.all([
        notificationService.getNotifications()
      ]);
      const normalized = normalizeNotifications(response.notifications || []);
      setNotifications(normalized);
      persistToCache(normalized);
    } catch (err: any) {
      const cached = hydrateFromCache();
      if (cached) {
        setNotifications(normalizeNotifications(cached));
      }
      setError('Unable to load activity right now. Using cached data when available.');
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [hydrateFromCache, normalizeNotifications, persistToCache]);

  useEffect(() => {
    const cached = hydrateFromCache();
    if (cached) {
      setNotifications(normalizeNotifications(cached));
      setLoading(false);
    }
    refetch();
  }, [hydrateFromCache, normalizeNotifications, refetch]);

  const filteredLogs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return notifications
      .filter((notification) => {
        const createdAt = notification.created_at ? new Date(notification.created_at) : null;

        if (startDate && createdAt && createdAt < startOfDay(startDate)) return false;
        if (endDate && createdAt && createdAt > endOfDay(endDate)) return false;

        if (selectedType && notification.type !== selectedType) return false;

        if (statusFilter === 'unread' && notification.read) return false;
        if (statusFilter === 'read' && !notification.read) return false;

        if (term) {
          const haystack = `${notification.message} ${notification.product_name}`.toLowerCase();
          if (!haystack.includes(term)) return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [notifications, startDate, endDate, selectedType, statusFilter, searchTerm]);

  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, page]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE)), [filteredLogs.length]);

  const handlePageChange = useCallback((direction: 'prev' | 'next') => {
    setPage((prev) => {
      if (direction === 'prev') return Math.max(1, prev - 1);
      return Math.min(totalPages, prev + 1);
    });
  }, [totalPages]);

  return (
    <PageLayout>
      <div className="min-h-screen bg-slate-50 px-4 py-6 md:px-8 md:py-10">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">System activity</p>
              <h1 className="mt-1 text-3xl font-bold text-white">Activity Logs</h1>
              <p className="mt-2 text-sm text-white/80">Review every notification with clear filters and quick metrics.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={refetch}
                className="rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white/60"
              >
                Refresh
              </button>
              <span className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-500">{filteredLogs.length} showing</span>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-4 text-white shadow-sm backdrop-blur">
              <p className="text-xs uppercase tracking-wide text-white/70">Total logs</p>
              <p className="mt-1 text-2xl font-semibold">{notifications.length}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-4 text-white shadow-sm backdrop-blur">
              <p className="text-xs uppercase tracking-wide text-white/70">Unread</p>
              <p className="mt-1 text-2xl font-semibold text-amber-200">{notifications.filter(n => !n.read).length}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-4 text-white shadow-sm backdrop-blur">
              <p className="text-xs uppercase tracking-wide text-white/70">Filtered view</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-200">{filteredLogs.length}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-4 text-white shadow-sm backdrop-blur">
              <p className="text-xs uppercase tracking-wide text-white/70">Last updated</p>
              <p className="mt-1 text-sm font-semibold text-white/90">Live refresh</p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Filters</h2>
            <p className="text-xs text-slate-500">Narrow down results by date, type, status, or keywords.</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">Date range</label>
                <AdvancedDateRangePicker
                  startDate={startDate}
                  endDate={endDate}
                  onChange={([from, to]) => { setStartDate(from); setEndDate(to); }}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Type</label>
                <Select
                  options={[{ value: '', label: 'All types' }, ...typeOptions]}
                  value={selectedType ? { value: selectedType, label: typeLabels[selectedType] || selectedType } : { value: '', label: 'All types' }}
                  onChange={(option) => setSelectedType(option?.value || null)}
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({ ...base, borderColor: '#e2e8f0', boxShadow: 'none', borderRadius: 12 }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected ? '#e0f2fe' : state.isFocused ? '#f8fafc' : 'white',
                      color: '#0f172a'
                    })
                  }}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Status</label>
                <Select
                  options={statusOptions}
                  value={statusOptions.find(s => s.value === statusFilter)}
                  onChange={(option) => setStatusFilter((option?.value as 'all' | 'unread' | 'read') || 'all')}
                  classNamePrefix="react-select"
                  styles={{ control: (base) => ({ ...base, borderColor: '#e2e8f0', boxShadow: 'none', borderRadius: 12 }) }}
                />
              </div>
              <div className="space-y-2 md:col-span-2 xl:col-span-1">
                <label className="text-sm font-medium text-slate-700">Search</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Message or product..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900">Quick filters</h3>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                <button
                  onClick={() => { setStartDate(null); setEndDate(null); setSelectedType(null); setStatusFilter('all'); setSearchTerm(''); }}
                  className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 transition hover:bg-slate-200"
                >
                  Clear all
                </button>
                <button
                  onClick={() => setStatusFilter('unread')}
                  className="rounded-full bg-amber-100 px-3 py-1 text-amber-800 transition hover:bg-amber-200"
                >
                  Unread only
                </button>
                <button
                  onClick={() => setSelectedType('inventory_update')}
                  className="rounded-full bg-blue-100 px-3 py-1 text-blue-800 transition hover:bg-blue-200"
                >
                  Inventory updates
                </button>
                <button
                  onClick={() => setSelectedType('customer_product_added')}
                  className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 transition hover:bg-emerald-200"
                >
                  Customer purchases
                </button>
              </div>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900">Tips</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                <li>• Use start/end dates to audit a specific window.</li>
                <li>• Status filter isolates unread confirmations.</li>
                <li>• Type filter narrows to inventory or customer actions.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <p className="text-sm font-semibold text-slate-800">Log entries</p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                onClick={() => handlePageChange('prev')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50"
                disabled={page === 1}
              >
                Prev
              </button>
              <span className="text-[11px]">Page {page} / {totalPages}</span>
              <button
                onClick={() => handlePageChange('next')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50"
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="px-5 py-4">
                <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-48 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-24 animate-pulse rounded bg-slate-100" />
              </div>
            ) : paginatedLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-12 text-sm text-slate-500">
                <span>No activity matches your filters.</span>
              </div>
            ) : (
              <Suspense fallback={<div className="px-5 py-4 text-sm text-slate-500">Loading entries...</div>}>
                <LogList
                  logs={paginatedLogs}
                  typeLabels={typeLabels}
                  formatDate={formatNotificationDate}
                />
              </Suspense>
            )}
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default ActivityLogs;
