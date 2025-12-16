import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import inventoryService, { type Product } from '../services/inventoryService';
import { addProductService } from '../services/addProductService';
import { showError, showSuccess } from '../utils/sweetalert';

interface ProductForm {
  name: string;
  sku: string;
  costPrice: string;
  unitPrice: string;
  unitOfMeasurement: string;
  category?: string;
  imageUrl?: string;
}

interface VariantForm {
  id?: string;
  tempId: string;
  unitLabel: string;
  costPrice: string;
  unitPrice: string;
  sku: string;
  barcode: string;
  isDefault: boolean;
  quantity: number; // For display only
}

const normalizeVariants = (items: VariantForm[]): VariantForm[] => {
  if (!items.length) return [];
  const hasDefault = items.some((v) => v.isDefault);
  return items.map((v, index) => ({ ...v, isDefault: hasDefault ? v.isDefault : index === 0 }));
};

export const useEditProduct = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  const [formData, setFormData] = useState<ProductForm>({
    name: '',
    sku: '',
    costPrice: '',
    unitPrice: '',
    unitOfMeasurement: '',
    category: '',
    imageUrl: ''
  });
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadedProduct, setLoadedProduct] = useState<Product | null>(null);
  const [variants, setVariants] = useState<VariantForm[]>([]);
  const [categories, setCategories] = useState<string[]>(addProductService.getCategories());
  const [newCategory, setNewCategory] = useState('');

  const [units, setUnits] = useState<string[]>(addProductService.getMeasurementUnits());
  const [newUnit, setNewUnit] = useState('');

  const canDisableVariants = !loadedProduct?.hasVariants;

  // Get options for dropdowns
  const categoryOptions = categories.map(cat => ({ label: cat, value: cat }));
  const unitOptions = units.map(unit => ({ label: unit, value: unit }));

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        const product = await inventoryService.getProduct(id);
        setLoadedProduct(product);
        const isVariantProduct = product.hasVariants && product.variants.length > 0;

        setFormData({
          name: product.name,
          sku: isVariantProduct ? '' : (product.sku || ''),
          costPrice: product.costPrice !== undefined ? String(product.costPrice) : '',
          unitPrice: product.unitPrice !== undefined ? String(product.unitPrice) : '',
          unitOfMeasurement: product.unitOfMeasurement || '',
          category: product.category || '',
          imageUrl: product.imageUrl || ''
        });

        if (product.imageUrl) {
          setImagePreview(product.imageUrl);
        }

        if (isVariantProduct) {
          setVariants(
            normalizeVariants(
              product.variants.map(v => ({
                id: v.id,
                tempId: v.id,
                unitLabel: v.unitLabel,
                costPrice: v.costPrice !== undefined ? String(v.costPrice) : '',
                unitPrice: String(v.unitPrice),
                sku: v.sku || '',
                barcode: v.barcode || '',
                isDefault: v.isDefault,
                quantity: v.quantity
              }))
            )
          );
        } else {
          setVariants([]);
        }

      } catch (err) {
        console.error("Error fetching product:", err);
        setError("Failed to load product details.");
        toast.error("Failed to load product details.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const emptyVariant = (): VariantForm => ({
    id: undefined,
    tempId: `new-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    unitLabel: '',
    costPrice: '',
    unitPrice: '',
    sku: '',
    barcode: '',
    isDefault: false,
    quantity: 0,
  });

  const mapProductVariants = (product: Product): VariantForm[] =>
    normalizeVariants(
      (product.variants || []).map((v) => ({
        id: v.id,
        tempId: v.id,
        unitLabel: v.unitLabel,
        costPrice: v.costPrice !== undefined ? String(v.costPrice) : '',
        unitPrice: String(v.unitPrice),
        sku: v.sku || '',
        barcode: v.barcode || '',
        isDefault: v.isDefault,
        quantity: v.quantity,
      }))
    );

  const addVariantRow = () => {
    setVariants((prev) => {
      if (prev.length === 0) {
        const base = loadedProduct ? mapProductVariants(loadedProduct) : [];
        return normalizeVariants([...base, emptyVariant()]);
      }
      return normalizeVariants([...prev, emptyVariant()]);
    });
  };

  const disableVariants = () => {
    // Only allow disabling when we are in "temporary" variant mode (i.e., product didn't originally have variants)
    if (loadedProduct?.hasVariants) {
      toast.error('This product already has variants. Variants cannot be disabled here.');
      return;
    }

    setVariants([]);
  };

  const removeVariantRow = async (tempId: string) => {
    const target = variants.find((v) => v.tempId === tempId);
    if (!target) return;

    // Unsaved row: just remove locally
    if (target.tempId.startsWith('new-') || !target.id) {
      setVariants((prev) => normalizeVariants(prev.filter((v) => v.tempId !== tempId)));
      return;
    }

    if (!id) return;

    try {
      const updated = await inventoryService.deleteVariant(id, String(target.id));
      // deleteVariant may return transformed product
      if (updated && typeof updated === 'object' && 'id' in updated) {
        const refreshed = updated as Product;
        setLoadedProduct(refreshed);
        setVariants(mapProductVariants(refreshed));
      } else {
        const refreshed = await inventoryService.getProduct(id);
        setLoadedProduct(refreshed);
        setVariants(mapProductVariants(refreshed));
      }
      toast.success('Variant removed');
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Failed to remove variant.';
      toast.error(message);
      await showError('Remove failed', message);
    }
  };

  // Handle form field changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Handle select changes
  const handleSelectChange = (name: keyof ProductForm, value: string | null) => {
    setFormData(prev => ({ ...prev, [name]: value || '' }));
  };

  const handleAddCategory = () => {
    if (!newCategory.trim()) {
      toast.error('Category name is required');
      return;
    }
    const updated = addProductService.addCategory(newCategory);
    setCategories(updated);
    setFormData(prev => ({ ...prev, category: newCategory.trim() }));
    setNewCategory('');
    toast.success('Category added');
  };

  const handleAddUnit = () => {
    if (!newUnit.trim()) {
      toast.error('Unit of measure is required');
      return;
    }
    const updated = addProductService.addMeasurementUnit(newUnit);
    setUnits(updated);
    setFormData(prev => ({ ...prev, unitOfMeasurement: newUnit.trim() }));
    setNewUnit('');
    toast.success('Unit added');
  };

  // Handle Image Upload
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size should be less than 5MB");
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    setFormData(prev => ({ ...prev, imageUrl: '' }));
  };

  // Variant Handlers
  const handleVariantChange = (tempId: string, field: keyof VariantForm, value: any) => {
    setVariants(prev => prev.map(v => {
      if (v.tempId === tempId) {
        if (field === 'isDefault') return v;
        return { ...v, [field]: value };
      }
      return v;
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    if (!formData.name) {
      toast.error("Product name is required");
      return;
    }

    if (!formData.category?.trim()) {
      toast.error('Category is required');
      return;
    }

    const isVariantMode = variants.length > 0;

    if (!isVariantMode) {
      if (!formData.unitOfMeasurement) {
        toast.error("Unit of measurement is required for simple products");
        return;
      }
      if (formData.costPrice === '' || isNaN(Number(formData.costPrice)) || Number(formData.costPrice) < 0) {
        toast.error("Cost price is required and must be non-negative");
        return;
      }
      if (!formData.unitPrice) {
        toast.error("Unit price is required for simple products");
        return;
      }
    } else {
      const hasInvalidVariant = variants.some(v => !v.unitLabel.trim() || v.costPrice === '' || v.unitPrice === '');
      if (hasInvalidVariant) {
        toast.error("Please complete all variant fields before saving");
        return;
      }
    }

    try {
      setIsSaving(true);

      // Check for duplicate name
      const products = await inventoryService.fetchProducts();
      const isDuplicate = products.some(p => 
        p.name.toLowerCase() === formData.name.toLowerCase() && p.id !== id
      );

      if (isDuplicate) {
        toast.error("Product name already exists. Please choose a different name.");
        setIsSaving(false);
        return;
      }
      
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('category', formData.category || '');
      
      if (imageFile) {
        submitData.append('image', imageFile);
      } else if (!imagePreview) {
        submitData.append('remove_image', 'true');
      }

      submitData.append('has_variants', isVariantMode ? 'true' : 'false');

      if (isVariantMode) {
        const normalized = normalizeVariants(variants);
        setVariants(normalized);

        const newVariants = normalized.filter((v) => v.tempId.startsWith('new-') || !v.id);
        const existingVariants = normalized.filter((v) => v.id && !v.tempId.startsWith('new-'));

        // Create any new variants first (backend update endpoint only accepts existing IDs)
        if (newVariants.length > 0) {
          await Promise.all(
            newVariants.map((v) =>
              inventoryService.createVariant(id, {
                unit_label: v.unitLabel,
                cost_price: parseFloat(v.costPrice) || 0,
                unit_price: parseFloat(v.unitPrice) || 0,
                quantity: 0,
                conversion_factor: 1,
                sku: v.sku.trim() || null,
                barcode: v.barcode.trim() || null,
                is_default: false,
              })
            )
          );

          // Refresh local state so the new variants appear with real IDs
          const refreshed = await inventoryService.getProduct(id);
          setLoadedProduct(refreshed);
          setVariants(mapProductVariants(refreshed));
        }

        submitData.append('variants', JSON.stringify(existingVariants.map(v => ({
          id: v.id?.startsWith('new-') ? null : v.id,
          unit_label: v.unitLabel,
          cost_price: parseFloat(v.costPrice) || 0,
          unit_price: parseFloat(v.unitPrice) || 0,
          sku: v.sku.trim() || null,
          barcode: v.barcode.trim() || null,
          is_default: v.isDefault
        }))));
      } else {
        submitData.append('cost_price', formData.costPrice);
        submitData.append('unit_price', formData.unitPrice);
        submitData.append('unit_of_measurement', formData.unitOfMeasurement);
        submitData.append('sku', formData.sku);
      }

      await inventoryService.updateProduct(id, submitData);

      await showSuccess('Success!', 'Product updated successfully');
      navigate('/inventory');

    } catch (err) {
      console.error("Error updating product:", err);
      toast.error("Failed to update product");
      await showError('Update failed', 'Please check the details and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return {
    formData,
    imagePreview,
    isLoading,
    isSaving,
    error,
    categoryOptions,
    categories,
    newCategory,
    unitOptions,
    newUnit,
    setNewUnit,
    handleAddUnit,
    variants,
    addVariantRow,
    removeVariantRow,
    disableVariants,
    canDisableVariants,
    handleChange,
    handleSelectChange,
    handleAddCategory,
    setNewCategory,
    handleImageChange,
    handleRemoveImage,
    handleVariantChange,
    handleSubmit,
    navigate,
  };
};
