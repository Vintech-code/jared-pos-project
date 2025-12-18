import API from '../api';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  purchase_date?: string;
  products?: {
    product_name: string;
    unit: string;
    quantity?: number;
    purchase_date?: string;
  }[];
  purchased_products?: {
    product_name: string;
    unit: string;
    quantity?: number;
    purchase_date?: string;
  }[];
  customer_products?: {
    product_name: string;
    unit: string;
    quantity?: number;
    purchase_date?: string;
  }[];
}

export interface VariantOption {
  id: string;
  label: string;
  price?: number;
  quantity?: number;
  unit?: string;
  isDefault?: boolean;
  sku?: string;
}

export interface DamagedItem {
  productId: string;
  productName: string;
  quantity: number | string;
  reason: string;
  unit_of_measurement: string;
  maxQuantity?: number;
  refundType?: 'CASH' | 'PRODUCT';
  variantId?: string;
  variantLabel?: string;
}

export interface ProductOption {
  value: string;
  label: string;
  unit: string;
  maxQuantity?: number;
  price?: number;
  variants?: VariantOption[];
  hasVariants?: boolean;
  defaultVariantId?: string;
  productId?: string;
  image?: string;
}

export interface DamagedProductData {
  customer_name: string;
  product_name: string;
  quantity: number;
  reason: string;
  date: string;
  logged_at?: string;
  unit_of_measurement: string;
  action_taken?: string | null;
  variant_id?: string;
}

class RecordDamagedService {
  // --- Helpers ---
  private resolveImageUrl(image?: string | null): string | undefined {
    if (!image) return undefined;
    if (image.startsWith('data:image') || image.startsWith('http')) {
      return image;
    }
    return `http://localhost:8000/storage/${image}`;
  }

  private async getWithRetry<T>(fn: () => Promise<T>, retries = 1, delayMs = 500): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (retries <= 0) throw error;
      await new Promise((res) => setTimeout(res, delayMs));
      return this.getWithRetry(fn, retries - 1, delayMs * 2);
    }
  }

  private async postWithRetry(url: string, data: any, retries = 1): Promise<void> {
    try {
      await API.post(url, data, { timeout: 20000 });
    } catch (error) {
      if (retries > 0) {
        return this.postWithRetry(url, data, retries - 1);
      }
      throw error;
    }
  }

  // --- Fetchers ---
  async fetchCustomers(): Promise<Customer[]> {
    const response = await this.getWithRetry(() => API.get<Customer[]>("/customers", { timeout: 40000 }));
    return response.data || [];
  }

  async fetchAllProducts(): Promise<ProductOption[]> {
    try {
      const response = await this.getWithRetry(() => API.get("/products", { timeout: 40000 }));
      const products = response.data || [];

      return products.map((product: any) => {
        const variants: VariantOption[] = Array.isArray(product.variants)
          ? product.variants
              .filter((variant: any) => !variant.hidden)
              .map((variant: any): VariantOption => ({
                id: String(variant.id),
                label: variant.unit_label,
                price: parseFloat(variant.unit_price || '0'),
                quantity: variant.quantity,
                unit: variant.unit_label,
                isDefault: Boolean(variant.is_default),
                sku: variant.sku || undefined,
              }))
          : [];

        const defaultVariant = variants.find((variant: VariantOption) => variant.isDefault) || variants[0];

        return {
          value: String(product.id || product.name || product.product_name),
          label: product.name || product.product_name,
          unit: defaultVariant?.unit || product.unit_of_measurement || product.unit,
          maxQuantity: defaultVariant?.quantity ?? product.quantity ?? product.stock_quantity,
          price: defaultVariant?.price ?? parseFloat(product.unit_price || product.price || '0'),
          variants,
          hasVariants: variants.length > 0,
          defaultVariantId: defaultVariant?.id,
          productId: String(product.id || product.product_id || product.name),
          image: this.resolveImageUrl(product.image_url),
        } as ProductOption;
      });
    } catch (error) {
      console.error('Error fetching all products:', error);
      return [];
    }
  }

  // --- Recording / validation ---
  async recordDamagedProducts(items: DamagedProductData[], isAdmin: boolean = false, customerId?: string): Promise<void> {
    // For customer damages, validate total damaged quantity doesn't exceed purchased quantity
    if (!isAdmin && customerId && customerId !== 'ADMIN') {
      await this.validateTotalDamagedQuantity(items, customerId);
    }

    // Record all damaged products
    const promises = items.map((item) => this.postWithRetry('/damaged-products', item));
    await Promise.all(promises);

    // Inventory deduction rules:
    // - Internal/Admin damage: always deduct (stock is physically lost)
    // - Customer damage: deduct ONLY when action_taken is 'Replacement'
    const itemsToDeduct = isAdmin
      ? items
      : items.filter((item) => (item.action_taken || '').toLowerCase() === 'replacement');

    if (itemsToDeduct.length > 0) {
      const deductPromises = itemsToDeduct.map((item) =>
        this.postWithRetry('/inventory/deduct-from-damage', {
          product_name: item.product_name,
          quantity: item.quantity,
          variant_id: item.variant_id,
        })
      );
      await Promise.all(deductPromises);
    }

    // Invalidate UI caches and notify listeners (Inventory/Dashboard pages)
    try {
      localStorage.removeItem('inventory-cache-v1');
      localStorage.removeItem('inventory-cache-v2');
    } catch {
      /* ignore */
    }
    try {
      window.dispatchEvent(new Event('dashboardUpdate'));
      if (itemsToDeduct.length > 0) {
        window.dispatchEvent(new Event('inventoryUpdate'));
      }
    } catch {
      /* ignore */
    }
  }

  async validateTotalDamagedQuantity(items: DamagedProductData[], customerId: string): Promise<void> {
    try {
      const damagedResponse = await API.get('/damaged-products');
      const allDamagedProducts = damagedResponse.data || [];

      const customerResponse = await API.get(`/customers/${customerId}`);
      const customer = customerResponse.data;

      if (!customer) {
        throw new Error('Customer not found');
      }

      const purchasedProducts =
        (customer.products || customer.purchased_products || customer.customer_products || []) as Array<{
          product_name: string;
          quantity?: number;
        }>;

      for (const item of items) {
        const purchasedProduct = purchasedProducts.find((p) => p.product_name === item.product_name);

        if (!purchasedProduct) {
          throw new Error(`Product "${item.product_name}" was not purchased by this customer`);
        }

        const purchasedQty = purchasedProduct.quantity || 0;

        const existingDamagedQty = allDamagedProducts
          .filter((dp: any) => dp.customer_name === customer.name && dp.product_name === item.product_name)
          .reduce((sum: number, dp: any) => sum + parseInt(dp.quantity || 0), 0);

        const newDamagedQty = item.quantity;
        const totalDamagedQty = existingDamagedQty + newDamagedQty;

        if (totalDamagedQty > purchasedQty) {
          throw new Error(
            `Cannot record ${item.product_name}: Total damaged quantity (${totalDamagedQty}) would exceed purchased quantity (${purchasedQty}). Already damaged: ${existingDamagedQty}, Attempting to add: ${newDamagedQty}`
          );
        }
      }
    } catch (error: any) {
      throw new Error(error.message || 'Failed to validate damaged quantities');
    }
  }

  /**
   * Get products purchased by customer within last 2 days and adjust max quantity by already recorded damages
   */
  async getCustomerProducts(
    customer: Customer
  ): Promise<{ products: ProductOption[]; status: 'ok' | 'exhausted' | 'expired' }> {
    const products =
      (customer.products || customer.purchased_products || customer.customer_products || []) as Array<{
        product_name: string;
        unit: string;
        quantity?: number;
        purchase_date?: string;
        unit_price?: string | number;
      }>;

    if (products.length === 0) {
      return { products: [], status: 'expired' };
    }

    const now = new Date();
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    const validProducts = products.filter((product) => {
      if (!product.purchase_date) {
        if (!customer.purchase_date) return false;
        const purchaseDate = new Date(customer.purchase_date);
        return purchaseDate >= twoDaysAgo;
      }
      const productPurchaseDate = new Date(product.purchase_date);
      return productPurchaseDate >= twoDaysAgo;
    });

    if (validProducts.length === 0) {
      return { products: [], status: 'expired' };
    }

    // Fetch existing damaged records for this customer to compute remaining quantities
    let damagedTotals: Record<string, number> = {};
    try {
      const damagedResponse = await API.get('/damaged-products');
      const allDamagedProducts = damagedResponse.data || [];
      const customerName = customer.name?.toLowerCase();

      damagedTotals = allDamagedProducts.reduce((acc: Record<string, number>, dp: any) => {
        if (!dp?.customer_name || !dp?.product_name) return acc;
        if (customerName && dp.customer_name.toLowerCase() === customerName) {
          const key = dp.product_name.toLowerCase();
          acc[key] = (acc[key] || 0) + Number(dp.quantity || 0);
        }
        return acc;
      }, {});
    } catch (error) {
      console.error('Error fetching damaged products for remaining quantity calc:', error);
    }

    try {
      const inventoryResponse = await API.get('/products');
      const inventoryProducts = inventoryResponse.data || [];

      const productsWithRemaining = validProducts
        .map((product) => {
          const inventoryProduct = inventoryProducts.find(
            (p: any) => (p.name || p.product_name) === product.product_name
          );

          const variants: VariantOption[] = Array.isArray(inventoryProduct?.variants)
            ? inventoryProduct.variants
                .filter((variant: any) => !variant.hidden)
                .map((variant: any): VariantOption => ({
                  id: String(variant.id),
                  label: variant.unit_label,
                  price: parseFloat(variant.unit_price || '0'),
                  quantity: variant.quantity,
                  unit: variant.unit_label,
                  isDefault: Boolean(variant.is_default),
                }))
            : [];

          const matchingVariant = variants.find(
            (variant: VariantOption) => variant.label?.toLowerCase() === (product.unit || '').toLowerCase()
          );

          const variantsForResponse = matchingVariant
            ? [{ ...matchingVariant }]
            : variants.length
              ? [{ ...(variants.find((variant) => variant.isDefault) || variants[0]) }]
              : [];

          const priceFromInventory = inventoryProduct
            ? parseFloat(inventoryProduct.unit_price || inventoryProduct.price || '0')
            : 0;

          const fallbackPrice = product.unit_price ? parseFloat(String(product.unit_price)) : priceFromInventory;

          const defaultVariant = variantsForResponse[0];

          const purchasedQty = product.quantity ?? defaultVariant?.quantity ?? 0;
          const damagedKey = product.product_name.toLowerCase();
          const alreadyDamaged = damagedTotals[damagedKey] || 0;
          const remaining = Math.max(purchasedQty - alreadyDamaged, 0);

          if (remaining <= 0) {
            return null;
          }

          if (defaultVariant) {
            defaultVariant.quantity = Math.min(defaultVariant.quantity ?? remaining, remaining);
          }

          return {
            value: `${product.product_name}__${String((matchingVariant?.unit || matchingVariant?.label || product.unit || 'pcs')).toLowerCase()}`,
            label: product.product_name,
            unit: matchingVariant?.unit || matchingVariant?.label || product.unit,
            maxQuantity: remaining,
            price: matchingVariant?.price ?? defaultVariant?.price ?? fallbackPrice,
            variants: variantsForResponse.length ? variantsForResponse : undefined,
            hasVariants: variantsForResponse.length > 0,
            defaultVariantId: defaultVariant?.id,
            productId: inventoryProduct ? String(inventoryProduct.id) : undefined,
            image: this.resolveImageUrl(inventoryProduct?.image_url),
          } as ProductOption;
        })
        .filter((p): p is ProductOption => Boolean(p));

      if (!productsWithRemaining.length) {
        return { products: [], status: 'exhausted' };
      }

      return { products: productsWithRemaining, status: 'ok' };
    } catch (error) {
      console.error('Error fetching inventory prices:', error);
      const fallback = validProducts
        .map((product) => {
          const purchasedQty = product.quantity ?? 0;
          const damagedKey = product.product_name.toLowerCase();
          const alreadyDamaged = damagedTotals[damagedKey] || 0;
          const remaining = Math.max(purchasedQty - alreadyDamaged, 0);
          if (remaining <= 0) return null;
          return {
            value: `${product.product_name}__${String((product.unit || 'pcs')).toLowerCase()}`,
            label: product.product_name,
            unit: product.unit,
            maxQuantity: remaining,
            price: parseFloat(String(product.unit_price || '0')),
          } as ProductOption;
        })
        .filter((p): p is ProductOption => Boolean(p));

      return {
        products: fallback,
        status: fallback.length ? 'ok' : 'exhausted',
      };
    }
  }

  // --- Form validation helpers ---
  validateDamagedItems(
    items: DamagedItem[],
    customerId: string | null,
    damageDate: Date | null,
    isAdmin: boolean = false
  ): { valid: boolean; error?: string } {
    if (!customerId || !damageDate || items.length === 0) {
      return { valid: false, error: 'Please fill all required fields' };
    }

    for (const item of items) {
      const quantity = typeof item.quantity === 'string' ? (item.quantity === '' ? 0 : parseInt(item.quantity)) : item.quantity;

      if (!item.productId || quantity <= 0 || !item.reason) {
        return { valid: false, error: 'Please fill all fields correctly' };
      }

      if (!isAdmin && item.maxQuantity && quantity > item.maxQuantity) {
        return {
          valid: false,
          error: `Quantity cannot exceed purchased amount (${item.maxQuantity}) for ${item.productName}`,
        };
      }
    }

    return { valid: true };
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  createEmptyItem(): DamagedItem {
    return {
      productId: '',
      productName: '',
      quantity: '',
      reason: '',
      unit_of_measurement: '',
      variantId: '',
      variantLabel: '',
    };
  }
}

export const recordDamagedService = new RecordDamagedService();
