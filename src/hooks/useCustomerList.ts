import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useReactToPrint } from 'react-to-print';
import { 
  customerService, 
  Customer, 
  InventoryItem, 
  Product 
} from '../services/customerService';
import { showSuccess, showError } from '../utils/sweetalert';

export const useCustomerList = () => {
  const receiptRef = useRef<HTMLDivElement>(null);
  
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');
  const [newlyAddedProducts, setNewlyAddedProducts] = useState<Product[]>([]);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);
  const [isProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;
  const CACHE_KEYS = {
    customers: 'customers-cache-v1',
    inventory: 'customers-inventory-cache-v1'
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

  // Print handler
  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
    documentTitle: `Receipt-${selectedCustomer?.name}-${Date.now()}`,
    onAfterPrint: async () => {
      await showSuccess("Receipt Printed Successfully", "The receipt has been printed.");
      setTimeout(() => {
        setShowReceipt(false);
      }, 100);
    },
  });

  const fetchAll = useCallback(async (force = false) => {
    try {
      let cachedCustomers: Customer[] | null = null;
      let cachedInventory: InventoryItem[] | null = null;

      if (!force) {
        cachedCustomers = loadCache<Customer[]>(CACHE_KEYS.customers);
        cachedInventory = loadCache<InventoryItem[]>(CACHE_KEYS.inventory);

        if (cachedCustomers) setCustomers(cachedCustomers);
        if (cachedInventory) setInventoryItems(cachedInventory);

        if (cachedCustomers || cachedInventory) {
          setIsLoading(false);
          setIsRefreshing(true);
        }
      }

      if (!cachedCustomers || !cachedInventory || force) {
        setIsLoading(!cachedCustomers && !cachedInventory);
        setIsRefreshing(Boolean(cachedCustomers || cachedInventory));
      }

      const [customersData, inventoryData] = await Promise.all([
        customerService.fetchCustomers(),
        customerService.fetchInventory(),
      ]);

      setCustomers(customersData);
      setInventoryItems(inventoryData);
      saveCache(CACHE_KEYS.customers, customersData);
      saveCache(CACHE_KEYS.inventory, inventoryData);
    } catch (error: unknown) {
      console.error("Error fetching data:", error);
      const message = error instanceof Error ? error.message : 'Failed to fetch customers or inventory.';
      await showError("Failed to Load Data", message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [CACHE_KEYS.customers, CACHE_KEYS.inventory, loadCache, saveCache]);

  // Fetch customers and inventory
  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  // Previously this hook handled modal-based adding of products to customers.
  // Modal flow has been removed in favor of a dedicated page component. If needed,
  // product-adding logic can be centralized here in the future.

  // Back to list
  const handleBackToList = () => {
    setViewMode("list");
    setSelectedCustomer(null);
    setNewlyAddedProducts([]);
    setShowReceipt(false);
    setReceiptData(null);
  };

  const inventoryIndex = useMemo(() => {
    const map = new Map<string, InventoryItem>();
    inventoryItems.forEach((item) => {
      map.set(item.name.toLowerCase(), item);
      map.set(String(item.id), item);
    });
    return map;
  }, [inventoryItems]);

  const generateReceiptData = useCallback(() => {
    if (!selectedCustomer) return null;

    const receiptProducts = selectedCustomer.products.map((product: Product) => {
      const key = product.product_name.toLowerCase();
      const inventoryItem = inventoryIndex.get(key) || inventoryIndex.get(String(product.product_id || ''));
      const unitPrice = inventoryItem?.unit_price ?? "0";
      const total = customerService.calculatePrice(product.quantity, unitPrice);

      return {
        product_name: product.product_name,
        category: product.category,
        unit: product.unit,
        quantity: product.quantity,
        unit_price: unitPrice,
        total: total,
        purchase_date: product.purchase_date || selectedCustomer.purchase_date || '',
      };
    });

    const calculatedGrandTotal = receiptProducts.reduce((sum, p) => sum + p.total, 0);

    return {
      customer: {
        name: selectedCustomer.name,
        phone: selectedCustomer.phone,
        purchase_date: selectedCustomer.purchase_date || '',
      },
      products: receiptProducts,
      grandTotal: calculatedGrandTotal,
      receiptNumber: `RCP-${selectedCustomer.id}-${Date.now()}`,
    };
  }, [inventoryIndex, selectedCustomer]);

  // Print receipt
  const handlePrintReceipt = () => {
    if (!selectedCustomer) return;
    
    const receiptData = generateReceiptData();
    setReceiptData(receiptData);
    
    setShowReceipt(true);
    setTimeout(() => {
      handlePrint();
    }, 1500);
  };

  // View customer details
  const handleViewCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setNewlyAddedProducts([]);
    setViewMode("detail");
  };

  // NOTE: modal-based open handler removed; navigation to the standalone page
  // should be performed by the calling component.

  const totalCustomers = useMemo(() => customers.length, [customers]);
  const totalPurchasedItems = useMemo(() => customers.reduce((sum, c) => sum + (c.products?.length || 0), 0), [customers]);
  const categoryCount = useMemo(() => {
    const map = new Map<string, number>();
    customers.forEach((c) => {
      c.products?.forEach((p) => {
        if (!map.has(p.category)) map.set(p.category, 0);
        map.set(p.category, (map.get(p.category) || 0) + 1);
      });
    });
    return map.size;
  }, [customers]);

  const staticMetrics = useMemo(() => ({
    totalCustomers,
    totalPurchasedItems,
    categoryCount,
  }), [categoryCount, totalCustomers, totalPurchasedItems]);

  const customersMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customers.forEach((c) => map.set(String(c.id), c));
    return map;
  }, [customers]);

  return {
    // Refs
    receiptRef,
    
    // State
    customers,
    inventoryItems,
    selectedCustomer,
    viewMode,
    newlyAddedProducts,
    showReceipt,
    setShowReceipt,
    receiptData,
    isProcessing,
    isLoading,
    isRefreshing,
    currentPage,
    pageSize,
    customersMap,
    staticMetrics,
    setCurrentPage,
    
    // Handlers
    handleBackToList,
    handlePrintReceipt,
    handleViewCustomer,
    refresh: () => fetchAll(true),
    fetchAll,
    // handleOpenAddProducts removed
    handlePrint
  };
};
