import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import inventoryService, { Product, ProductVariant } from '../services/inventoryService';
import { addProductService } from '../services/addProductService';

interface LoadingStates {
  receive: { [key: string]: boolean };
  deduct: { [key: string]: boolean };
  hide: { [key: string]: boolean };
  edit: { [key: string]: boolean };
  unhide: { [key: string]: boolean };
}

export const useInventory = () => {
  const navigate = useNavigate();
  // State management
  const [inventoryItems, setInventoryItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "quantity">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [showHidden, setShowHidden] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  
  // Modal states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ url: string; name: string } | null>(null);
  
  // Quantity states
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [refundQuantities, setRefundQuantities] = useState<{ [key: string]: number }>({});
  const [selectedVariants, setSelectedVariants] = useState<{ [key: string]: string | undefined }>({});
  
  // Loading states
  const [loadingStates, setLoadingStates] = useState<LoadingStates>({
    receive: {},
    deduct: {},
    hide: {},
    edit: {},
    unhide: {},
  });

  const CACHE_KEY = 'inventory-cache-v1';
  const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

  const loadFromCache = () => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) return null;
      const parsed = JSON.parse(cached);
      if (!parsed.timestamp || Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
      return parsed.data as Product[];
    } catch {
      return null;
    }
  };

  const saveToCache = (data: Product[]) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }));
    } catch {
      /* ignore quota errors */
    }
  };

  const pageSize = 12;

  const hydrateVariantSelections = useCallback((items: Product[]) => {
    setSelectedVariants((prev) => {
      const next: Record<string, string | undefined> = { ...prev };
      const seenIds = new Set(items.map((item) => item.id));

      items.forEach((item) => {
        if (!item.hasVariants || item.variants.length === 0) {
          delete next[item.id];
          return;
        }

        const existingSelection = prev[item.id];
        const stillValid = existingSelection && item.variants.some((variant) => variant.id === existingSelection);
        const fallback = stillValid ? existingSelection : (item.defaultVariantId ?? item.variants[0]?.id);

        if (fallback) {
          next[item.id] = fallback;
        }
      });

      Object.keys(next).forEach((key) => {
        if (!seenIds.has(key)) {
          delete next[key];
        }
      });

      return next;
    });
  }, []);

  // Fetch products
  const fetchProducts = useCallback(async (force = false) => {
    try {
      let cached: Product[] | null = null;
      if (!force) {
        cached = loadFromCache();
        if (cached) {
          setInventoryItems(cached);
          hydrateVariantSelections(cached);
          setLoading(false);
        }
      }

      setLoading(!cached || force);
      const items = await inventoryService.fetchProducts();
      setInventoryItems(items);
      hydrateVariantSelections(items);
      saveToCache(items);
      // fire and forget stock level notifications
      inventoryService.checkStockLevels(items).catch(() => undefined);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      toast.error("Failed to fetch products.");
    }
     finally {
      setLoading(false);
    }
  }, [hydrateVariantSelections]);

  useEffect(() => {
    fetchProducts(false);
  }, [fetchProducts]);

  useEffect(() => {
    const handler = () => fetchProducts(true);
    window.addEventListener('inventoryUpdate', handler as EventListener);
    return () => window.removeEventListener('inventoryUpdate', handler as EventListener);
  }, [fetchProducts]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, showHidden]);

  // Quantity handlers
  const handleQuantityChange = (productId: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setQuantities((prev) => ({
      ...prev,
      [productId]: numValue >= 0 ? numValue : 0,
    }));
  };

  const handleRefundQuantityChange = (productId: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setRefundQuantities((prev) => ({
      ...prev,
      [productId]: numValue >= 0 ? numValue : 0,
    }));
  };

  // Navigation handlers
  const handleUpdateProduct = (productId: string) => {
    navigate(`/inventory/edit/${productId}`);
  };

  const handleImageClick = (imageUrl: string, productName: string) => {
    setSelectedImage({ url: imageUrl, name: productName });
    setImageModalOpen(true);
  };

  const handleCloseImageModal = () => {
    setImageModalOpen(false);
    setSelectedImage(null);
  };

  // Product actions
  const handleHideProduct = async (productId: string) => {
    try {
      setLoadingStates(prev => ({
        ...prev,
        hide: { ...prev.hide, [productId]: true }
      }));

      await inventoryService.hideProduct(productId);

      setInventoryItems(prevItems =>
        prevItems.map(item =>
          item.id === productId ? { ...item, hidden: true } : item
        )
      );

      inventoryService.sendNotification({
        type: 'product_archived',
        message: `Archived product: ${productId}`,
        product_id: productId,
        product_name: productId
      });

      toast.success("Product archived successfully!");
    } catch (error) {
      console.error("Error hiding product:", error);
      toast.error("Failed to archive product.");
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        hide: { ...prev.hide, [productId]: false }
      }));
    }
  };

  const handleUnhideProduct = async (productId: string) => {
    try {
      setLoadingStates(prev => ({
        ...prev,
        unhide: { ...prev.unhide, [productId]: true }
      }));

      await inventoryService.unhideProduct(productId);

      setInventoryItems(prevItems =>
        prevItems.map(item =>
          item.id === productId ? { ...item, hidden: false } : item
        )
      );

      inventoryService.sendNotification({
        type: 'product_unhidden',
        message: `Restored product: ${productId}`,
        product_id: productId,
        product_name: productId
      });

      toast.success("Product restored successfully!");
    } catch (error) {
      console.error("Error restoring product:", error);
      toast.error("Failed to restore product.");
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        unhide: { ...prev.unhide, [productId]: false }
      }));
    }
  };

  const resolveActiveVariant = useCallback((product: Product): ProductVariant | undefined => {
    if (!product.hasVariants || product.variants.length === 0) {
      return undefined;
    }

    const selection = selectedVariants[product.id];
    return (
      product.variants.find((variant) => variant.id === selection) ||
      product.variants.find((variant) => variant.isDefault) ||
      product.variants[0]
    );
  }, [selectedVariants]);

  const handleVariantSelect = (productId: string, variantId: string) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: variantId,
    }));
  };

  const handleReceiveProduct = async (productId: string) => {
    try {
      setLoadingStates(prev => ({
        ...prev,
        receive: { ...prev.receive, [productId]: true }
      }));

      const quantityToAdd = quantities[productId] || 0;
      if (quantityToAdd <= 0) {
        toast.error("Please enter a valid quantity to receive.");
        return;
      }

      const product = inventoryItems.find(item => item.id === productId);
      if (!product) {
        toast.error("Product not found.");
        return;
      }

      const activeVariant = resolveActiveVariant(product);
      if (product.hasVariants && !activeVariant) {
        toast.error("Please select a variant first.");
        return;
      }

      const updatedProduct = await inventoryService.receiveProduct(productId, quantityToAdd, activeVariant?.id);

      await inventoryService.sendNotification({
        type: 'product_received',
        message: `Received ${quantityToAdd} units of ${product.hasVariants ? `${updatedProduct.name} (${activeVariant?.unitLabel})` : updatedProduct.name}`,
        product_id: productId,
        product_name: updatedProduct.name,
        quantity: quantityToAdd
      });

      const updatedItems = inventoryItems.map(item =>
        item.id === productId ? updatedProduct : item
      );

      await inventoryService.checkStockLevels(updatedItems);
      setInventoryItems(updatedItems);
      hydrateVariantSelections(updatedItems);
      setQuantities((prev) => ({ ...prev, [productId]: 0 }));

      toast.success("Product quantity updated successfully!");
    } catch (error) {
      console.error("Error receiving product:", error);
      toast.error("Failed to update product quantity.");
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        receive: { ...prev.receive, [productId]: false }
      }));
    }
  };

  const handleRefundProduct = async (productId: string) => {
    try {
      setLoadingStates(prev => ({
        ...prev,
        deduct: { ...prev.deduct, [productId]: true }
      }));

      const quantityToRefund = refundQuantities[productId] || 0;
      if (quantityToRefund <= 0) {
        toast.error("Please enter a valid quantity to refund.");
        return;
      }

      const product = inventoryItems.find(item => item.id === productId);
      if (!product) {
        toast.error("Product not found.");
        return;
      }

      const activeVariant = resolveActiveVariant(product);
      const availableStock = product.hasVariants ? activeVariant?.quantity ?? 0 : product.quantity;

      if (availableStock < quantityToRefund) {
        toast.error(`Cannot deduct more than current stock (${availableStock}).`);
        return;
      }

      const updatedProduct = await inventoryService.deductProduct(productId, quantityToRefund, activeVariant?.id);

      await inventoryService.sendNotification({
        type: 'product_deducted',
        message: `Deducted ${quantityToRefund} units of ${product.hasVariants ? `${updatedProduct.name} (${activeVariant?.unitLabel})` : updatedProduct.name}`,
        product_id: productId,
        product_name: updatedProduct.name,
        quantity: quantityToRefund
      });

      const updatedItems = inventoryItems.map(item =>
        item.id === productId ? updatedProduct : item
      );

      await inventoryService.checkStockLevels(updatedItems);
      setInventoryItems(updatedItems);
      hydrateVariantSelections(updatedItems);
      setRefundQuantities((prev) => ({ ...prev, [productId]: 0 }));

      toast.success("Product deduction processed successfully!");
    } catch (error) {
      console.error("Error refunding product:", error);
      toast.error("Failed to process product refund.");
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        deduct: { ...prev.deduct, [productId]: false }
      }));
    }
  };

  const filteredItems = useMemo(() => inventoryItems.filter((item) => {
    const query = searchTerm.toLowerCase();
    const matchesSearch = item.name.toLowerCase().includes(query) ||
      (item.category && item.category.toLowerCase().includes(query));
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  }), [inventoryItems, searchTerm, selectedCategory]);

  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      let comparison = 0;
      if (sortBy === "name") {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === "quantity") {
        comparison = a.quantity - b.quantity;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [filteredItems, sortBy, sortOrder]);

  const filteredByHidden = useMemo(() => sortedItems.filter(item => 
    showHidden ? item.hidden : !item.hidden
  ), [sortedItems, showHidden]);

  const totalPages = useMemo(() => Math.ceil(filteredByHidden.length / pageSize), [filteredByHidden.length, pageSize]);
  const startIndex = (currentPage - 1) * pageSize;
  const visibleItems = useMemo(() => filteredByHidden.slice(startIndex, startIndex + pageSize), [filteredByHidden, startIndex]);

  const categories: string[] = useMemo(() => {
    const inventoryCategories = inventoryItems
      .map((item) => item.category)
      .filter((cat): cat is string => Boolean(cat && cat.trim()));

    // Include categories created in the Add Product page (stored locally)
    const customCategories = addProductService
      .getCategories()
      .map((cat) => cat.trim())
      .filter(Boolean);

    return [
      'All',
      ...Array.from(new Set([...inventoryCategories, ...customCategories])).sort((a, b) =>
        a.localeCompare(b)
      ),
    ];
  }, [inventoryItems]);

  const totalProducts = useMemo(() => filteredByHidden.length, [filteredByHidden.length]);
  const outOfStock = useMemo(() => filteredByHidden.filter(item => item.quantity === 0).length, [filteredByHidden]);
  const lowStock = useMemo(() => filteredByHidden.filter(item => 
    item.quantity > 0 && item.quantity < 20
  ).length, [filteredByHidden]);
  const totalValue = useMemo(() => filteredByHidden.reduce((sum, item) => 
    sum + (item.quantity * item.unitPrice), 0
  ), [filteredByHidden]);

  // Sort toggle handler
  const handleSortToggle = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    setSortBy((prev) => (prev === "name" ? "quantity" : "name"));
  };

  return {
    // State
    inventoryItems,
    loading,
    searchTerm,
    sortBy,
    sortOrder,
    selectedCategory,
    showHidden,
    currentPage,
    viewMode,
    imageModalOpen,
    selectedImage,
    quantities,
    refundQuantities,
    selectedVariants,
    loadingStates,
    
    // Computed values
    visibleItems,
    categories,
    totalPages,
    totalProducts,
    outOfStock,
    lowStock,
    totalValue,
    refresh: () => fetchProducts(true),
    pageSize,
    
    // Setters
    setSearchTerm,
    setSelectedCategory,
    setShowHidden,
    setCurrentPage,
    setViewMode,
    
    // Handlers
    handleQuantityChange,
    handleRefundQuantityChange,
    handleUpdateProduct,
    handleImageClick,
    handleCloseImageModal,
    handleHideProduct,
    handleUnhideProduct,
    handleReceiveProduct,
    handleRefundProduct,
    handleSortToggle,
    handleVariantSelect,

    // Helpers
    resolveActiveVariant,
  };
};
