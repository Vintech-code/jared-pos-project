import { useState, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { useQuery } from '@tanstack/react-query';
import { 
  reportsService, 
  ActiveTab,
  TimeFilter,
  StockStatusFilter
} from '../services/reportsService';

interface DateRange {
  start: Date | null;
  end: Date | null;
}

export const useReports = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>("inventory");
  const [dateRange, setDateRange] = useState<DateRange>({ start: null, end: null });
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  const [reportTitle, setReportTitle] = useState("Inventory Report");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stockStatusFilter, setStockStatusFilter] = useState<StockStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");



  const withTimeout = useCallback(<T,>(promise: Promise<T>, timeoutMs = 8000): Promise<T> => {
    const timeout = new Promise<never>((_, reject) => {
      const id = setTimeout(() => reject(new Error('Request timed out')), timeoutMs);
      // Clear timeout when promise resolves/rejects
      promise.finally(() => clearTimeout(id));
    });
    return Promise.race([promise, timeout]);
  }, []);

  const inventoryQuery = useQuery({
    queryKey: ['reports', 'inventory'],
    queryFn: () => withTimeout(reportsService.fetchInventoryData()),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const salesQuery = useQuery({
    queryKey: ['reports', 'sales'],
    queryFn: () => withTimeout(reportsService.fetchSalesData()),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const damagedQuery = useQuery({
    queryKey: ['reports', 'damaged'],
    queryFn: () => withTimeout(reportsService.fetchDamagedData()),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const customersQuery = useQuery({
    queryKey: ['reports', 'customers'],
    queryFn: () => withTimeout(reportsService.fetchCustomersData()),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const loading =
    inventoryQuery.isFetching ||
    salesQuery.isFetching ||
    damagedQuery.isFetching ||
    customersQuery.isFetching;

  const anyError = inventoryQuery.error || salesQuery.error || damagedQuery.error || customersQuery.error;
  if (anyError) {
    console.error('Reports data load error', anyError);
    toast.error('Failed to load reports data');
  }

  const inventoryData = useMemo(() => inventoryQuery.data || [], [inventoryQuery.data]);
  const salesData = useMemo(() => salesQuery.data || [], [salesQuery.data]);
  const damagedData = useMemo(() => damagedQuery.data || [], [damagedQuery.data]);
  const customersData = useMemo(() => customersQuery.data || [], [customersQuery.data]);

  const [page, setPage] = useState(1);
  const pageSize = 15;

  // Filter inventory data
  const filteredInventoryData = useMemo(() =>
    reportsService.filterByTime(
      inventoryData.filter(item => {
        const lowerSearch = searchQuery.toLowerCase();
        const matchesSearch = item.name.toLowerCase().includes(lowerSearch) || 
                             item.category?.toLowerCase().includes(lowerSearch);
        const matchesCategory = categoryFilter === "" || item.category === categoryFilter;
        const matchesStockStatus = 
          stockStatusFilter === "all" || 
          reportsService.getStockStatus(item.quantity) === stockStatusFilter;
        
        return !item.hidden && matchesCategory && matchesStockStatus && matchesSearch;
      }),
      timeFilter
    ),
  [inventoryData, searchQuery, categoryFilter, stockStatusFilter, timeFilter]);

  // Filter sales data
  const filteredSalesData = useMemo(() =>
    reportsService.filterByTime(
      salesData.filter(sale => {
        const saleDate = new Date(sale.purchaseDate);
        const startDate = dateRange.start;
        const endDate = dateRange.end;
        const lowerSearch = searchQuery.toLowerCase();
        
        const matchesSearch = 
          sale.customerName.toLowerCase().includes(lowerSearch) || 
          sale.productName.toLowerCase().includes(lowerSearch);
        const matchesCategory = categoryFilter === "" || sale.productName.includes(categoryFilter);
        const matchesDateRange = 
          (!startDate || saleDate >= startDate) &&
          (!endDate || saleDate <= endDate);
        
        return matchesCategory && matchesDateRange && matchesSearch;
      }),
      timeFilter
    ),
  [salesData, dateRange.start, dateRange.end, searchQuery, categoryFilter, timeFilter]);

  // Filter damaged data
  const filteredDamagedData = useMemo(() =>
    reportsService.filterByTime(
      damagedData.filter(item => {
        const damageDate = new Date(item.date);
        const startDate = dateRange.start;
        const endDate = dateRange.end;
        const lowerSearch = searchQuery.toLowerCase();
        
        const matchesSearch = 
          item.customer_name.toLowerCase().includes(lowerSearch) || 
          item.product_name.toLowerCase().includes(lowerSearch) ||
          item.reason.toLowerCase().includes(lowerSearch);
        const matchesCategory = categoryFilter === "" || item.product_name.includes(categoryFilter);
        const matchesDateRange = 
          (!startDate || damageDate >= startDate) &&
          (!endDate || damageDate <= endDate);
        
        return matchesCategory && matchesDateRange && matchesSearch;
      }),
      timeFilter
    ),
  [damagedData, dateRange.start, dateRange.end, searchQuery, categoryFilter, timeFilter]);

  // Filter new customers
  const filteredNewCustomers = useMemo(() =>
    reportsService.filterByTime(
      customersData.filter(customer => {
        const lowerSearch = searchQuery.toLowerCase();
        return customer.name.toLowerCase().includes(lowerSearch) ||
               customer.phone.toLowerCase().includes(lowerSearch);
      }),
      timeFilter
    ),
  [customersData, searchQuery, timeFilter]);

  // Filter new products
  const filteredNewProducts = useMemo(() =>
    reportsService.filterByTime(
      inventoryData.filter(item => {
        const lowerSearch = searchQuery.toLowerCase();
        const matchesSearch = item.name.toLowerCase().includes(lowerSearch) ||
                             item.category?.toLowerCase().includes(lowerSearch);
        const matchesCategory = categoryFilter === "" || item.category === categoryFilter;
        return matchesSearch && matchesCategory;
      }),
      timeFilter
    ),
  [inventoryData, searchQuery, categoryFilter, timeFilter]);

  // Get categories
  const categories = useMemo(
    () => reportsService.getCategories(activeTab, inventoryData, salesData, damagedData),
    [activeTab, inventoryData, salesData, damagedData]
  );

  // Get stock status counts
  const stockStatusCounts = useMemo(() => reportsService.getStockStatusCounts(inventoryData), [inventoryData]);

  // Calculate metrics
  const inventoryValue = useMemo(() => reportsService.calculateInventoryValue(filteredInventoryData), [filteredInventoryData]);
  const totalSales = useMemo(() => reportsService.calculateTotalSales(filteredSalesData), [filteredSalesData]);
  const totalDamaged = useMemo(() => reportsService.calculateTotalDamaged(filteredDamagedData), [filteredDamagedData]);
  const groupedDamaged = useMemo(() => reportsService.groupDamagedByCustomer(filteredDamagedData), [filteredDamagedData]);
  const aggregatedDamaged = useMemo(() => reportsService.aggregateDamagedProducts(filteredDamagedData), [filteredDamagedData]);

  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;

    switch (activeTab) {
      case 'inventory':
        return filteredInventoryData.slice(start, end);
      case 'sales':
        return filteredSalesData.slice(start, end);
      case 'damaged':
        return filteredDamagedData.slice(start, end);
      case 'newProducts':
        return filteredNewProducts.slice(start, end);
      case 'newCustomers':
      default:
        return filteredNewCustomers.slice(start, end);
    }
  }, [activeTab, filteredInventoryData, filteredSalesData, filteredDamagedData, filteredNewProducts, filteredNewCustomers, page, pageSize]);

  const totalItems = useMemo(() => {
    switch (activeTab) {
      case 'inventory':
        return filteredInventoryData.length;
      case 'sales':
        return filteredSalesData.length;
      case 'damaged':
        return filteredDamagedData.length;
      case 'newProducts':
        return filteredNewProducts.length;
      case 'newCustomers':
      default:
        return filteredNewCustomers.length;
    }
  }, [activeTab, filteredInventoryData, filteredSalesData, filteredDamagedData, filteredNewProducts, filteredNewCustomers]);

  // Generate PDF
  const generatePDF = () => {
    const input = document.getElementById("report-content");
    if (!input) return;

    toast.dismiss();
    toast.info('Preparing PDF...', { autoClose: 1200 });
    
    html2canvas(input, {
      scale: 2,
      logging: false,
      useCORS: true
    }).then((canvas) => {
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = canvas.height * imgWidth / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`${reportTitle.replace(" ", "_")}_${new Date().toISOString().split("T")[0]}.pdf`);
    }).catch(error => {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF");
    });
  };

  // Handle tab change
  const handleTabChange = (tab: ActiveTab, title: string) => {
    setActiveTab(tab);
    setReportTitle(title);
    setPage(1);
  };

  // Get time filter label
  const getTimeFilterLabel = () => {
    switch (timeFilter) {
      case "today": return "Today";
      case "week": return "This Week";
      case "month": return "This Month";
      case "year": return "This Year";
      default: return "All Time";
    }
  };

  return {
    // State
    activeTab,
    loading,
    page,
    pageSize,
    totalItems,
    dateRange,
    timeFilter,
    reportTitle,
    categoryFilter,
    stockStatusFilter,
    searchQuery,
    
    // Data
    inventoryData,
    salesData,
    damagedData,
    customersData,
    
    // Filtered Data
    filteredInventoryData,
    filteredSalesData,
    filteredDamagedData,
    filteredNewCustomers,
    filteredNewProducts,
    paginatedData,
    anyError,
    
    // Computed Values
    categories,
    stockStatusCounts,
    inventoryValue,
    totalSales,
    totalDamaged,
    groupedDamaged,
    aggregatedDamaged,
    
    // Setters
    setDateRange,
    setTimeFilter,
    setCategoryFilter,
    setStockStatusFilter,
    setSearchQuery,
    setPage,
    
    // Handlers
    handleTabChange,
    generatePDF,
    getTimeFilterLabel,
    getStockStatus: reportsService.getStockStatus,
  };
};
