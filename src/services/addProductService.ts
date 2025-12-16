import API from '../api';

export interface VariantPayload {
  sku?: string | null;
  unit_label: string;
  cost_price: number;
  unit_price: number;
  quantity: number;
  conversion_factor?: number;
  barcode?: string | null;
  is_default?: boolean;
}

export interface ProductFormData {
  name: string;
  sku: string;
  cost_price: number;
  unit_price: number;
  quantity: number;
  unit_of_measurement: string;
  category?: string;
  image_url?: string | null;
  variants?: VariantPayload[];
}

export interface ProductResponse {
  id: string;
  name: string;
  sku: string;
  cost_price: number;
  unit_price: number;
  quantity: number;
  unit_of_measurement: string;
  category?: string;
  image_url?: string;
}

const CATEGORY_KEY = 'customCategories';
const UNIT_KEY = 'customMeasurementUnits';

const DEFAULT_MEASUREMENT_UNITS: string[] = [
  'Piece', 'Box', 'Pack', 'Kilogram', 'Gram', 'Liter', 'Milliliter',
  'Meter', 'Centimeter', 'Square Meter', 'Cubic Meter', 'Set',
  'Bag (kg or lb)', 'Cubic Yard', 'Ton', 'Roll (meter/foot)', 'Sheet (4x8 ft)',
  'Board Foot', 'Length (Meter, Foot)', 'Piece (length in meters/feet)', 'per 25kg bag', 'kg',
  'Box (sq.m coverage)', 'Tube', 'Cartridge', 'Liter (gallon)', 'Box (piece)', 'Roll', 'Sack', 'Bundle'
];

class AddProductService {
  /**
   * Create a new product
   */
  async createProduct(productData: ProductFormData): Promise<ProductResponse> {
    const response = await API.post<ProductResponse>('/products', productData);
    return response.data;
  }

  /**
   * Send notification for product creation
   */
  async sendProductAddedNotification(productId: string, productName: string): Promise<void> {
    await API.post('/notifications', {
      type: 'product_added',
      message: `New product added: ${productName}`,
      productId: productId
    });
  }

  /**
   * Validate image file
   */
  validateImageFile(file: File): { valid: boolean; error?: string } {
    if (!file.type.startsWith('image/')) {
      return { valid: false, error: 'Please select a valid image file' };
    }
    
    if (file.size > 5 * 1024 * 1024) {
      return { valid: false, error: 'Image size should not exceed 5MB' };
    }
    
    return { valid: true };
  }

  /**
   * Convert file to base64
   */
  async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
    * Get measurement units
   */
  getMeasurementUnits(): string[] {
    const base = DEFAULT_MEASUREMENT_UNITS;

    if (typeof window === 'undefined') {
      return [...new Set(base)].sort();
    }

    try {
      const stored = localStorage.getItem(UNIT_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      const custom = Array.isArray(parsed) ? parsed : [];
      return [...new Set([...base, ...custom])].sort();
    } catch (err) {
      console.warn('Failed to read units from storage', err);
      return [...new Set(base)].sort();
    }
  }

  /**
   * Add a new measurement unit and persist it locally
   */
  addMeasurementUnit(name: string): string[] {
    if (typeof window === 'undefined') return this.getMeasurementUnits();
    const trimmed = name.trim();
    if (!trimmed) return this.getMeasurementUnits();

    try {
      const stored = localStorage.getItem(UNIT_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      const currentCustom = Array.isArray(parsed) ? parsed : [];

      if (!this.getMeasurementUnits().includes(trimmed)) {
        const updatedCustom = [...currentCustom, trimmed].sort();
        localStorage.setItem(UNIT_KEY, JSON.stringify(updatedCustom));
      }
    } catch (err) {
      console.warn('Failed to save unit to storage', err);
    }

    return this.getMeasurementUnits();
  }

  /**
   * Get product categories (from local storage so admin additions persist locally)
   */
  getCategories(): string[] {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem(CATEGORY_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed.sort() : [];
    } catch (err) {
      console.warn('Failed to read categories from storage', err);
      return [];
    }
  }

  /**
   * Add a new category and persist it locally
   */
  addCategory(name: string): string[] {
    if (typeof window === 'undefined') return [];
    const trimmed = name.trim();
    if (!trimmed) return this.getCategories();
    const current = this.getCategories();
    if (!current.includes(trimmed)) {
      const updated = [...current, trimmed].sort();
      localStorage.setItem(CATEGORY_KEY, JSON.stringify(updated));
      return updated;
    }
    return current;
  }
}

export const addProductService = new AddProductService();
