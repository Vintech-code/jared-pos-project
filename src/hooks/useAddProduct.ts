import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { addProductService, ProductFormData, VariantPayload } from '../services/addProductService';
import { showConfirm, showError, showSuccessChoice } from '../utils/sweetalert';

interface ProductForm {
  name: string;
  sku: string;
  costPrice: string;
  unitPrice: string;
  quantity: string;
  unitOfMeasurement: string;
  category?: string;
  imageUrl?: string;
}

interface VariantForm {
  tempId: string;
  unitLabel: string;
  costPrice: string;
  unitPrice: string;
  quantity: string;
  conversionFactor: string;
  sku: string;
  barcode: string;
  isDefault: boolean;
}

const buildVariantFromBase = (form: ProductForm, isDefault = true): VariantForm => ({
  tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  unitLabel: form.unitOfMeasurement,
  costPrice: form.costPrice,
  unitPrice: form.unitPrice,
  quantity: form.quantity,
  conversionFactor: '1',
  sku: form.sku,
  barcode: '',
  isDefault,
});

const emptyVariant = (): VariantForm => ({
  tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  unitLabel: '',
  costPrice: '',
  unitPrice: '',
  quantity: '',
  conversionFactor: '1',
  sku: '',
  barcode: '',
  isDefault: false,
});

const normalizeVariants = (items: VariantForm[]): VariantForm[] =>
  items.map((variant, index) => ({ ...variant, isDefault: index === 0 }));

export const useAddProduct = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState<ProductForm>({
    name: '',
    sku: '',
    costPrice: '',
    unitPrice: '',
    quantity: '',
    unitOfMeasurement: '',
    category: '',
    imageUrl: ''
  });
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [variants, setVariants] = useState<VariantForm[]>([]);
  const [categories, setCategories] = useState<string[]>(addProductService.getCategories());
  const [newCategory, setNewCategory] = useState('');
  const [units, setUnits] = useState<string[]>(addProductService.getMeasurementUnits());
  const [newUnit, setNewUnit] = useState('');

  // Get options for dropdowns
  const categoryOptions = categories.map(cat => ({ label: cat, value: cat }));
  const unitOptions = units.map(unit => ({ label: unit, value: unit }));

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

  const addVariantRow = (variant?: VariantForm) => {
    setVariants(prev => {
      if (prev.length === 0 && !variant) {
        return normalizeVariants([buildVariantFromBase(formData, true)]);
      }
      return normalizeVariants([...prev, variant ?? emptyVariant()]);
    });
  };

  const removeVariantRow = (tempId: string) => {
    setVariants(prev => {
      const filtered = prev.filter(v => v.tempId !== tempId);
      if (!filtered.length) {
        return [];
      }
      return normalizeVariants(filtered);
    });
  };

  const handleVariantChange = (tempId: string, field: keyof VariantForm, value: string | boolean) => {
    setVariants(prev => prev.map(variant => {
      if (variant.tempId !== tempId) return variant;
      if (field === 'isDefault') return variant;
      return { ...variant, [field]: value } as VariantForm;
    }));
  };

  const disableVariants = () => setVariants([]);

  // Handle image selection
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = addProductService.validateImageFile(file);
    if (!validation.valid) {
      setError(validation.error || '');
      return;
    }

    setImageFile(file);
    
    try {
      const preview = await addProductService.fileToBase64(file);
      setImagePreview(preview);
      setError('');
    } catch (err) {
      setError('Failed to process image');
    }
  };

  // Remove image
  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    setFormData(prev => ({ ...prev, imageUrl: '' }));
  };

  // Validate form
  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      setError('Product name is required');
      return false;
    }
    if (variants.length === 0) {
      if (!formData.category?.trim()) {
        setError('Category is required');
        return false;
      }
      if (isNaN(Number(formData.costPrice)) || Number(formData.costPrice) < 0) {
        setError('Cost price must be a non-negative number');
        return false;
      }
      if (isNaN(Number(formData.unitPrice)) || Number(formData.unitPrice) <= 0) {
        setError('Selling price must be a positive number');
        return false;
      }
      if (isNaN(Number(formData.quantity)) || Number(formData.quantity) < 0) {
        setError('Quantity must be a non-negative number');
        return false;
      }
      if (!formData.unitOfMeasurement.trim()) {
        setError('Unit of measurement is required');
        return false;
      }
    } else {
      if (!formData.category?.trim()) {
        setError('Category is required');
        return false;
      }
      for (const variant of variants) {
        if (!variant.unitLabel.trim()) {
          setError('Each variant needs a unit label');
          return false;
        }
        if (isNaN(Number(variant.costPrice)) || Number(variant.costPrice) < 0) {
          setError('Variant cost prices must be non-negative numbers');
          return false;
        }
        if (isNaN(Number(variant.unitPrice)) || Number(variant.unitPrice) <= 0) {
          setError('Variant selling prices must be positive numbers');
          return false;
        }
        if (isNaN(Number(variant.quantity)) || Number(variant.quantity) < 0) {
          setError('Variant quantities must be non-negative numbers');
          return false;
        }
        if (variant.conversionFactor && (isNaN(Number(variant.conversionFactor)) || Number(variant.conversionFactor) <= 0)) {
          setError('Variant conversion factors must be positive numbers');
          return false;
        }
      }
    }
    return true;
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      sku: '',
      costPrice: '',
      unitPrice: '',
      quantity: '',
      unitOfMeasurement: '',
      category: '',
      imageUrl: ''
    });
    setImageFile(null);
    setImagePreview('');
    setError('');
    setVariants([]);
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const confirmed = await showConfirm(
      'Confirm Add Product',
      'Are you sure you want to add this product to the inventory?',
      'Yes, add product',
      'Cancel'
    );

    if (!confirmed) return;

    setIsLoading(true);
    setError('');

    try {
      const variantPayloads: VariantPayload[] | undefined = variants.length
        ? variants.map((variant) => ({
            sku: variant.sku || null,
            unit_label: variant.unitLabel,
            cost_price: parseFloat(variant.costPrice || '0'),
            unit_price: parseFloat(variant.unitPrice),
            quantity: parseInt(variant.quantity || '0', 10),
            conversion_factor: variant.conversionFactor ? parseFloat(variant.conversionFactor) : 1,
            barcode: variant.barcode || null,
            is_default: false,
          }))
        : undefined;

      if (variantPayloads?.length) {
        variantPayloads[0].is_default = true;
      }

      const defaultVariant = variantPayloads?.[0];

      const productData: ProductFormData = {
        name: formData.name,
        sku: formData.sku,
        cost_price: defaultVariant ? defaultVariant.cost_price : parseFloat(formData.costPrice || '0'),
        unit_price: defaultVariant ? defaultVariant.unit_price : parseFloat(formData.unitPrice),
        quantity: defaultVariant ? defaultVariant.quantity : parseInt(formData.quantity),
        unit_of_measurement: defaultVariant ? defaultVariant.unit_label : formData.unitOfMeasurement,
        category: formData.category,
        image_url: imagePreview || null,
        variants: variantPayloads
      };

      const response = await addProductService.createProduct(productData);
      await addProductService.sendProductAddedNotification(response.id, formData.name);

      // Ensure Inventory reflects the new product/category immediately
      try {
        localStorage.removeItem('inventory-cache-v1');
        localStorage.removeItem('inventory-cache-v2');
      } catch {
        /* ignore */
      }

      toast.success("Product added successfully!");

      const result = await showSuccessChoice(
        'Success!',
        'Product has been added to inventory',
        'View Inventory',
        'Add Another'
      );

      if (result.isConfirmed) {
        navigate('/inventory');
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        resetForm();
      }
    } catch (err: unknown) {
      const possibleResponse = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response
        : undefined;
      let message = 'An unknown error occurred';
      if (possibleResponse?.data?.message) {
        message = possibleResponse.data.message as string;
      } else if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
      await showError("Failed to Add Product", message);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    formData,
    imageFile,
    imagePreview,
    isLoading,
    error,
    categoryOptions,
    categories,
    newCategory,
    newUnit,
    unitOptions,
    variants,
    handleChange,
    handleSelectChange,
    handleAddCategory,
    handleAddUnit,
    setNewCategory,
    setNewUnit,
    handleImageChange,
    handleRemoveImage,
    addVariantRow,
    removeVariantRow,
    handleVariantChange,
    disableVariants,
    handleSubmit,
    navigate
  };
};
