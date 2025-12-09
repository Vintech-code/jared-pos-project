import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { damagedProductsService, DamagedProduct } from '../services/damagedProductsService';
import inventoryService, { Product as InventoryProduct } from '../services/inventoryService';
import { useDamagedRecordFilters } from './useDamagedRecordFilters';

type EnrichedDamagedProduct = DamagedProduct & {
  quantityNumber: number;
  unitPrice: number;
  estimatedLoss: number;
  currentStock: number | null;
  productId?: string;
};

export const useDamagedProducts = () => {
  const navigate = useNavigate();
  const [damagedProducts, setDamagedProducts] = useState<DamagedProduct[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedView, setSelectedView] = useState<"customers" | "products">("customers");
  const [selectedType, setSelectedType] = useState<"all" | "customer" | "admin">("all");
  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refundingItems, setRefundingItems] = useState<Record<string, boolean>>({});
  const [inventorySnapshot, setInventorySnapshot] = useState<InventoryProduct[]>([]);
  const [isInventoryLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  const CACHE_KEYS = {
    damaged: 'damaged-products-cache-v1',
    inventory: 'inventory-snapshot-cache-v1',
  } as const;
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  const loadCache = useCallback(<T,>(key: string): T | null => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed.timestamp || Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
      return parsed.data as T;
    } catch {
      return null;
    }
  }, []);

  const saveCache = useCallback((key: string, data: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), data }));
    } catch {
      /* ignore quota errors */
    }
  }, []);

  const withRetry = useCallback(async <T>(fn: () => Promise<T>, retries = 2, delayMs = 500): Promise<T> => {
    try {
      return await fn();
    } catch (error) {
      if (retries <= 0) throw error;
      await new Promise(res => setTimeout(res, delayMs));
      return withRetry(fn, retries - 1, delayMs * 2);
    }
  }, []);

  const fetchAll = useCallback(async (force = false) => {
    try {
      let cachedDamaged: DamagedProduct[] | null = null;
      let cachedInventory: InventoryProduct[] | null = null;

      if (!force) {
        cachedDamaged = loadCache<DamagedProduct[]>(CACHE_KEYS.damaged);
        cachedInventory = loadCache<InventoryProduct[]>(CACHE_KEYS.inventory);

        if (cachedDamaged) setDamagedProducts(cachedDamaged);
        if (cachedInventory) setInventorySnapshot(cachedInventory);

        if (cachedDamaged || cachedInventory) {
          setIsLoading(false);
          setIsRefreshing(true);
        }
      }

      if (!cachedDamaged || !cachedInventory || force) {
        setIsLoading(!cachedDamaged && !cachedInventory);
        setIsRefreshing(Boolean(cachedDamaged || cachedInventory));
      }

      const [products, inventory] = await Promise.all([
        withRetry(() => damagedProductsService.fetchDamagedProducts()),
        withRetry(() => inventoryService.fetchProducts()),
      ]);

      setDamagedProducts(products);
      setInventorySnapshot(inventory);
      saveCache(CACHE_KEYS.damaged, products);
      saveCache(CACHE_KEYS.inventory, inventory);
    } catch (error) {
      console.error("Error fetching damaged products:", error);
      toast.error("Failed to load damaged products");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [CACHE_KEYS.damaged, CACHE_KEYS.inventory, loadCache, saveCache, withRetry]);

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  // Computed values
  const typeFilteredProducts = useMemo(() => {
    if (selectedType === "all") return damagedProducts;
    const isAdmin = (name: string) => {
      const lower = (name || '').toLowerCase();
      return lower.includes("admin") || lower.includes("internal");
    };
    return damagedProducts.filter((p) => isAdmin(p.customer_name) === (selectedType === "admin"));
  }, [damagedProducts, selectedType]);

  const filteredProducts = useMemo(
    () => damagedProductsService.filterByCustomerName(typeFilteredProducts, searchQuery),
    [searchQuery, typeFilteredProducts]
  );

  const totalDamage = useMemo(
    () => damagedProductsService.calculateTotalDamage(damagedProducts),
    [damagedProducts]
  );

  const groupedCustomers = useMemo(
    () => damagedProductsService.groupProductsByCustomer(filteredProducts),
    [filteredProducts]
  );

  const aggregatedProducts = useMemo(
    () => damagedProductsService.aggregateDamagedProducts(filteredProducts),
    [filteredProducts]
  );

  const customersAffected = useMemo(
    () => damagedProductsService.groupProductsByCustomer(damagedProducts).length,
    [damagedProducts]
  );

  const totalRecords = useMemo(() => damagedProducts.length, [damagedProducts]);

  const uniqueProducts = useMemo(
    () => damagedProductsService.aggregateDamagedProducts(damagedProducts).length,
    [damagedProducts]
  );
  
  // Separate counts for Admin and Customer damages
  const adminDamages = useMemo(() => damagedProducts.filter((p) => {
    const name = (p.customer_name || '').toLowerCase();
    return name.includes('admin') || name.includes('internal');
  }), [damagedProducts]);

  const customerDamages = useMemo(() => damagedProducts.filter((p) => {
    const name = (p.customer_name || '').toLowerCase();
    return !name.includes('admin') && !name.includes('internal');
  }), [damagedProducts]);

  const adminCount = useMemo(() => adminDamages.length, [adminDamages]);
  const customerCount = useMemo(() => customerDamages.length, [customerDamages]);
  const adminTotalQty = useMemo(() => adminDamages.reduce((sum, item) => sum + Number(item.quantity || 0), 0), [adminDamages]);
  const customerTotalQty = useMemo(() => customerDamages.reduce((sum, item) => sum + Number(item.quantity || 0), 0), [customerDamages]);

  const inventoryIndex = useMemo(() => {
    const map = new Map<string, InventoryProduct>();
    inventorySnapshot.forEach((product) => {
      map.set(product.name.toLowerCase(), product);
    });
    return map;
  }, [inventorySnapshot]);

  const enrichedRecords = useMemo<EnrichedDamagedProduct[]>(() => {
    return filteredProducts.map((product) => {
      const quantityNumber = Number(product.quantity || 0);
      const inventoryMatch = inventoryIndex.get(product.product_name.toLowerCase());
      const unitPrice = inventoryMatch?.unitPrice ?? 0;
      const currentStock = inventoryMatch?.quantity ?? null;
      const estimatedLoss = unitPrice * quantityNumber;

      return {
        ...product,
        quantityNumber,
        unitPrice,
        currentStock,
        estimatedLoss,
        productId: inventoryMatch?.id,
      };
    });
  }, [filteredProducts, inventoryIndex]);

  const enrichedAggregatedProducts = useMemo<EnrichedDamagedProduct[]>(() => {
    return aggregatedProducts.map((product) => {
      const quantityNumber = Number(product.quantity || 0);
      const inventoryMatch = inventoryIndex.get(product.product_name.toLowerCase());
      const unitPrice = inventoryMatch?.unitPrice ?? 0;
      const currentStock = inventoryMatch?.quantity ?? null;
      const estimatedLoss = unitPrice * quantityNumber;

      return {
        ...product,
        quantityNumber,
        unitPrice,
        currentStock,
        estimatedLoss,
        productId: inventoryMatch?.id,
      };
    });
  }, [aggregatedProducts, inventoryIndex]);

  const topDamageDrivers = useMemo(
    () => [...enrichedAggregatedProducts].sort((a, b) => b.estimatedLoss - a.estimatedLoss).slice(0, 5),
    [enrichedAggregatedProducts]
  );

  const lowStockImpacts = useMemo(
    () =>
      enrichedAggregatedProducts
        .filter((item) => typeof item.currentStock === "number" && item.currentStock <= 15)
        .sort((a, b) => (a.currentStock || 0) - (b.currentStock || 0))
        .slice(0, 5),
    [enrichedAggregatedProducts]
  );

  const totalDamageValue = useMemo(() => {
    return damagedProducts.reduce((sum, product) => {
      const inventoryMatch = inventoryIndex.get(product.product_name.toLowerCase());
      const unitPrice = inventoryMatch?.unitPrice ?? 0;
      return sum + unitPrice * Number(product.quantity || 0);
    }, 0);
  }, [damagedProducts, inventoryIndex]);

  const { recordsView } = useDamagedRecordFilters({
    records: filteredProducts,
    inventorySnapshot,
    selectedType,
    selectedReason: 'all',
    selectedAction: 'all',
    searchQuery,
  });

  const totalPages = useMemo(() => Math.ceil(recordsView.length / pageSize), [recordsView.length, pageSize]);
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return recordsView.slice(start, start + pageSize);
  }, [currentPage, pageSize, recordsView]);

  const staticMetrics = useMemo(() => ({
    totalDamage,
    totalDamageValue,
    customersAffected,
    totalRecords,
    uniqueProducts,
    adminCount,
    customerCount,
    adminTotalQty,
    customerTotalQty,
  }), [adminCount, adminTotalQty, customerCount, customerTotalQty, customersAffected, totalDamage, totalDamageValue, totalRecords, uniqueProducts]);

  const dynamicMetrics = useMemo(() => ({
    filteredCount: recordsView.length,
    groupedCustomers,
    aggregatedProducts,
    topDamageDrivers,
    lowStockImpacts,
  }), [aggregatedProducts, groupedCustomers, lowStockImpacts, recordsView.length, topDamageDrivers]);

  // Handlers
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
  };

  const handleViewChange = (view: "customers" | "products") => {
    setSelectedView(view);
  };

  const handleTypeChange = (type: "all" | "customer" | "admin") => {
    setSelectedType(type);
    setExpandedCustomer(null); // Reset expanded state when changing type
  };

  const handleToggleCustomer = (customerName: string) => {
    setExpandedCustomer(expandedCustomer === customerName ? null : customerName);
  };

  const handleNavigateToRecord = () => {
    navigate("/damaged-products/record");
  };

  const handleRefundProduct = async (damagedProduct: DamagedProduct) => {
    if (!damagedProduct.id) {
      toast.error("Invalid product ID");
      return;
    }

    // Check if already refunded
    if (damagedProduct.refunded) {
      await Swal.fire({
        title: 'Already Refunded',
        text: 'This product has already been refunded.',
        icon: 'info',
        confirmButtonColor: '#3085d6'
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Confirm Refund',
      text: 'Inventory will be deducted only if stock is available.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Confirm',
      cancelButtonText: 'Cancel'
    });

    if (!result.isConfirmed) return;

    try {
      setRefundingItems(prev => ({ ...prev, [damagedProduct.id!]: true }));

      const refundResult = await damagedProductsService.refundDamagedProduct(
        damagedProduct.id,
        damagedProduct.product_name,
        parseInt(damagedProduct.quantity)
      );

      // Show different modals based on stock availability
      if (refundResult.hasStock) {
        // Sufficient stock - normal success
        await Swal.fire({
          title: 'Refund Successful!',
          html: `<div class="text-center">
            <div class="mb-3">
              <svg class="w-16 h-16 text-green-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
            </div>
            <p class="text-lg mb-2">Successfully refunded <strong>${damagedProduct.product_name}</strong></p>
            <div class="bg-green-50 p-3 rounded mt-3">
              <p class="text-sm text-green-800">✅ Inventory deducted: <strong>${damagedProduct.quantity}</strong> units</p>
              <p class="text-sm text-gray-600 mt-1">Remaining stock: <strong>${refundResult.currentStock - parseInt(damagedProduct.quantity)}</strong> units</p>
            </div>
          </div>`,
          icon: 'success',
          confirmButtonColor: '#10b981',
          confirmButtonText: 'OK'
        });
      } else {
        // Insufficient stock - simple concise modal
        await Swal.fire({
          title: 'No Stock Available',
          text: `Refund recorded. Inventory not deducted due to insufficient stock.`,
          icon: 'error',
          confirmButtonColor: '#dc2626',
          confirmButtonText: 'OK'
        });
      }
      
      // Refresh the damaged products list
      await fetchAll(true);
    } catch (error: any) {
      console.error("Error processing refund:", error);
      
      const errorMessage = error.message || 'Failed to process refund. Please try again.';
      
      await Swal.fire({
        title: 'Refund Failed',
        html: `<div class="text-left">
          <div class="mb-3">
            <svg class="w-16 h-16 text-red-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </div>
          <p class="text-red-600 font-semibold mb-2">❌ Error:</p>
          <div class="bg-red-50 p-3 rounded border-l-4 border-red-500">
            <p class="text-sm text-red-700">${errorMessage}</p>
          </div>
          ${errorMessage.includes('already been refunded') ? 
            '<p class="mt-3 text-sm text-gray-600">This item may have been refunded by another user. The list will be refreshed.</p>' : 
            '<p class="mt-3 text-sm text-gray-600">Please try again or contact support if the problem persists.</p>'}
        </div>`,
        icon: 'error',
        confirmButtonColor: '#dc2626',
        confirmButtonText: 'Close'
      });
      
      // Refresh list in case of already refunded error
      if (errorMessage.includes('already been refunded')) {
        await fetchAll(true);
      }
    } finally {
      setRefundingItems(prev => ({ ...prev, [damagedProduct.id!]: false }));
    }
  };

  return {
    // State
    damagedProducts,
    searchQuery,
    selectedView,
    selectedType,
    expandedCustomer,
    isLoading,
    isRefreshing,
    refundingItems,
    
    // Computed values
    filteredProducts,
    enrichedRecords,
    enrichedAggregatedProducts,
    topDamageDrivers,
    lowStockImpacts,
    inventorySnapshot,
    isInventoryLoading,
    recordsView,
    paginatedRecords,
    totalPages,
    staticMetrics,
    dynamicMetrics,
    currentPage,
    pageSize,
    
    // Handlers
    handleSearchChange,
    handleViewChange,
    handleTypeChange,
    handleToggleCustomer,
    handleNavigateToRecord,
    handleRefundProduct,
    fetchDamagedProducts: () => fetchAll(true),
    fetchInventorySnapshot: () => fetchAll(true),
    refresh: () => fetchAll(true),
    setCurrentPage,
    navigate
  };
};
