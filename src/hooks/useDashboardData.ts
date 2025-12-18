import { useEffect, useMemo, useRef, useState } from "react";
import dashboardService, { DashboardRaw } from "../services/dashboardService";

const CACHE_KEY = "dashboard-cache-v2";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type DashboardFilters = {
  startDate: Date | null;
  endDate: Date | null;
  salesPeriod: string;
  categoryFilter: string;
};

export const useDashboardData = () => {
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [rawData, setRawData] = useState<DashboardRaw | null>(null);
  const [filters, setFilters] = useState<DashboardFilters>({
    startDate: null,
    endDate: null,
    salesPeriod: "7days",
    categoryFilter: "all",
  });
  const isFetchingRef = useRef(false);

  const loadFromCache = (): DashboardRaw | null => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) return null;
      const parsed = JSON.parse(cached);
      if (!parsed.timestamp || Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
      return parsed.data as DashboardRaw;
    } catch {
      return null;
    }
  };

  const saveToCache = (data: DashboardRaw) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }));
    } catch {
      /* ignore quota errors */
    }
  };

  const fetchData = async (force = false) => {
    if (isFetchingRef.current) return;
    // Use cache when available and not forced
    if (!force) {
      const cached = loadFromCache();
      if (cached) {
        setRawData(cached);
        setLastUpdated(new Date().toLocaleTimeString());
        setLoading(false);
        return;
      }
    }

    try {
      isFetchingRef.current = true;
      setIsRefreshing(true);
      const data = await dashboardService.fetchAll();
      setRawData(data);
      saveToCache(data);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      console.error("Failed to fetch dashboard data", err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      isFetchingRef.current = false;
    }
  };

  useEffect(() => {
    fetchData(false);
    const handler = () => fetchData(true);
    window.addEventListener("dashboardUpdate", handler as EventListener);
    return () => window.removeEventListener("dashboardUpdate", handler as EventListener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setDateRange = (start: Date | null, end: Date | null) => {
    setFilters((prev) => ({ ...prev, startDate: start, endDate: end }));
  };

  const setSalesPeriod = (value: string) => setFilters((prev) => ({ ...prev, salesPeriod: value }));
  const setCategoryFilter = (value: string) => setFilters((prev) => ({ ...prev, categoryFilter: value }));

  // Derived data (placeholder; actual metrics stay in Dashboard for now)
  const memoizedRaw = useMemo(() => rawData, [rawData]);

  return {
    loading,
    isRefreshing,
    lastUpdated,
    rawData: memoizedRaw,
    filters,
    setDateRange,
    setSalesPeriod,
    setCategoryFilter,
    refresh: () => fetchData(true),
  };
};

export default useDashboardData;
