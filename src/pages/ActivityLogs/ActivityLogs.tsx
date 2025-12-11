import { useCallback, useEffect, useMemo, useState, lazy, Suspense } from 'react';
import { 
  Bell, 
  Search, 
  RefreshCcw, 
  X,
  CheckCircle2,
  AlertCircle,
  FileText
} from 'lucide-react';
import AdvancedDateRangePicker from '../../components/ui/AdvancedDateRangePicker';
import { endOfDay, startOfDay } from 'date-fns';
import PageLayout from '../../components/PageLayout';
import Breadcrumb from '../../components/breadcrumbs';
import FilterDropdown from '../../components/FilterDropdown';
import { notificationService, type Notification } from '../../services/notificationService';
import { formatNotificationDate } from '../../utils/notificationHelpers';

// --- Constants & Types ---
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

const typeOptions = Object.entries(typeLabels).map(([value, label]) => ({ value, label }));
type NotificationType = keyof typeof typeLabels | string;

const PAGE_SIZE = 10;
const CACHE_KEY = 'activityLogsCache_v1';

// Lazy load the inner list to keep interaction snappy
const LogList = lazy(() => import('./LogList.tsx'));

const ActivityLogs = () => {
  // --- State ---
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [, setError] = useState<string | null>(null);
  
  // Filters
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [selectedType, setSelectedType] = useState<NotificationType | null>(null);
  
  // "View" Mode (Replaces the old sidebar quick access)
  const [activeView, setActiveView] = useState<'all' | 'unread' | 'alerts' | 'purchases'>('all');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  // --- Caching & Data Logic ---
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
    } catch { /* ignore quota */ }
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
    try {
      const [response] = await Promise.all([notificationService.getNotifications()]);
      const normalized = normalizeNotifications(response.notifications || []);
      setNotifications(normalized);
      persistToCache(normalized);
    } catch (err: any) {
      const cached = hydrateFromCache();
      if (cached) setNotifications(normalizeNotifications(cached));
      setError('Using cached data.');
    } finally {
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

  // --- Filtering Logic ---
  const filteredLogs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    
    return notifications.filter((notification) => {
      const createdAt = notification.created_at ? new Date(notification.created_at) : null;

      // 1. Date Range
      if (startDate && createdAt && createdAt < startOfDay(startDate)) return false;
      if (endDate && createdAt && createdAt > endOfDay(endDate)) return false;

      // 2. Type Dropdown
      if (selectedType && notification.type !== selectedType) return false;

      // 3. View/Tabs Filter
      if (activeView === 'unread' && notification.read) return false;
      if (activeView === 'alerts') {
        if (!['out_of_stock', 'critical_stock', 'low_stock', 'damaged_product_reported'].includes(notification.type)) return false;
      }
      if (activeView === 'purchases' && notification.type !== 'customer_product_added') return false;

      // 4. Search
      if (term) {
        const haystack = `${notification.message} ${notification.product_name} ${typeLabels[notification.type] || ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      return true;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [notifications, startDate, endDate, selectedType, activeView, searchTerm]);

  // --- Pagination Logic ---
  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, page]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE)), [filteredLogs.length]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) setPage(newPage);
  };

  const handleReset = () => {
    setStartDate(null);
    setEndDate(null);
    setSelectedType(null);
    setActiveView('all');
    setSearchTerm('');
    setPage(1);
  };

  const hasActiveFilters = startDate || selectedType || activeView !== 'all' || searchTerm;

  return (
    <PageLayout className="p-0 bg-slate-50 min-h-screen animate-slideInUp animate-once">
      <div className="max-w-[1920px] mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Breadcrumb
              title="Activity Logs"
              links={[{ text: "Dashboard", link: "/dashboard" }]}
              active="System Events"
            />
            <p className="mt-1 text-sm text-slate-500">
              Track inventory movements, system alerts, and user actions.
            </p>
          </div>
          <div className="flex items-center gap-3">
             <span className="text-xs font-medium text-slate-500 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
               Total Records: {notifications.length}
             </span>
             <button
              onClick={refetch}
              disabled={loading}
              className="inline-flex items-center justify-center p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-100 transition shadow-sm"
              title="Refresh Data"
            >
              <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[600px]">
          
          {/* 1. Toolbar: Tabs & Search & Filters */}
          <div className="border-b border-slate-100 p-4">
            
              {/* Single Row Container */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                
                {/* LEFT SIDE: Quick Tabs + Filters */}
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    
                    {/* Quick View Tabs */}
                    <div className="flex p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
                    {[
                        { id: 'all', label: 'All Activity', icon: FileText },
                        { id: 'unread', label: 'Unread', icon: Bell },
                        { id: 'alerts', label: 'Alerts', icon: AlertCircle },
                        { id: 'purchases', label: 'Sales', icon: CheckCircle2 },
                    ].map((tab) => (
                        <button
                        key={tab.id}
                        onClick={() => { setActiveView(tab.id as any); setPage(1); }}
                        className={`
                            flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md transition-all
                            ${activeView === tab.id 
                            ? 'bg-white text-slate-900 shadow-sm' 
                            : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'}
                        `}
                        >
                        <tab.icon className="w-3.5 h-3.5" />
                        {tab.label}
                        </button>
                    ))}
                    </div>

                    {/* Filters (Moved Here) */}
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="w-full sm:w-auto">
                        <AdvancedDateRangePicker
                            startDate={startDate}
                            endDate={endDate}
                            onChange={([from, to]) => { setStartDate(from); setEndDate(to); setPage(1); }}
                        />
                        </div>
                        
                        <div className="w-48">
                        <FilterDropdown
                            value={selectedType || ''}
                            onChange={(val) => { setSelectedType(val || null); setPage(1); }}
                            options={[{ value: '', label: 'All Event Types' }, ...typeOptions]}
                            minWidth="w-full"
                        />
                        </div>

                        {hasActiveFilters && (
                        <button
                            onClick={handleReset}
                            className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
                        >
                            <X className="w-3.5 h-3.5" />
                            Clear
                        </button>
                        )}
                    </div>
                </div>

                {/* RIGHT SIDE: Search Bar */}
                <div className="relative w-full lg:w-72 group">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 group-focus-within:text-indigo-500 transition-colors" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search logs..."
                    className="login-input w-full pl-9 pr-4 py-2 bg-slate-50 border-transparent rounded-lg text-sm focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-300 transition-all outline-none"
                  />
                </div>

              </div>
          </div>

          {/* 2. The List Content */}
          <div className="flex-1 overflow-y-auto relative bg-white">
            {loading && notifications.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm font-medium text-indigo-900">Loading activity...</p>
                </div>
              </div>
            ) : paginatedLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                  <Search className="w-8 h-8 text-slate-300" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">No activity found</h3>
                <p className="mt-1 text-sm text-slate-500 max-w-xs mx-auto">
                  {hasActiveFilters 
                    ? "We couldn't find any logs matching your current filters. Try resetting them." 
                    : "There are no activity logs in the system yet."}
                </p>
                {hasActiveFilters && (
                  <button 
                    onClick={handleReset}
                    className="mt-4 px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Rendering list...</div>}>
                <div className="divide-y divide-slate-50">
                   <LogList
                     logs={paginatedLogs}
                     typeLabels={typeLabels}
                     formatDate={formatNotificationDate}
                   />
                </div>
              </Suspense>
            )}
          </div>

          {/* 4. Footer & Pagination */}
          <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Showing <span className="font-medium text-slate-900">{(page - 1) * PAGE_SIZE + 1}</span> to <span className="font-medium text-slate-900">{Math.min(page * PAGE_SIZE, filteredLogs.length)}</span> of {filteredLogs.length}
            </span>
            
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Previous
              </button>
              
              <div className="hidden sm:flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pNum = i + 1;
                  if (page > 3 && totalPages > 5) pNum = page - 2 + i;
                  if (pNum > totalPages) return null;
                  
                  return (
                    <button
                      key={pNum}
                      onClick={() => handlePageChange(pNum)}
                      className={`
                        w-8 h-8 flex items-center justify-center text-xs rounded-md font-medium transition
                        ${page === pNum 
                          ? 'bg-indigo-600 text-white shadow-sm' 
                          : 'bg-transparent text-slate-600 hover:bg-slate-200/50'}
                      `}
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Next
              </button>
            </div>
          </div>

        </div>
      </div>
    </PageLayout>
  );
};

export default ActivityLogs;