import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Select from 'react-select';
import { User, Box } from 'lucide-react';
import FormModal from '../FormModal';
import { recordDamagedService, Customer, ProductOption, VariantOption } from '../../services/recordDamagedService';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

interface AddDamagedRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Tab = 'customer' | 'internal';
type VariantSelectOption = { value: string; label: string; variant: VariantOption };

const AddDamagedRecordModal: React.FC<AddDamagedRecordModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [activeTab, setActiveTab] = useState<Tab>('customer');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [selectedCustomer, setSelectedCustomer] = useState<{ value: string; label: string } | null>(null);
  const createEmptyItem = useCallback(() => ({
    id: `item-${Date.now()}-${Math.random()}`,
    product: null as ProductOption | null,
    variant: null as VariantOption | null,
    quantity: '1',
    reason: null as { value: string; label: string } | null,
    actionTaken: null as { value: string; label: string } | null,
  }), []);
  const [items, setItems] = useState<ReturnType<typeof createEmptyItem>[]>([createEmptyItem()]);
  const [notes, setNotes] = useState('');

  // Reset form when modal opens or tab changes
  useEffect(() => {
    if (isOpen) {
      fetchCustomers();
      // Reset fields
      setSelectedCustomer(null);
      setItems([createEmptyItem()]);
      setNotes('');
      setProducts([]);
    }
  }, [isOpen]);

  // Ensure internal product list refreshes whenever modal opens on internal tab
  useEffect(() => {
    if (isOpen && activeTab === 'internal') {
      fetchInternalProducts();
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    // When tab changes, reset relevant fields
    setItems([createEmptyItem()]);
    setProducts([]);
    setNotes('');
    if (activeTab === 'internal') {
      fetchInternalProducts();
    } else {
      setSelectedCustomer(null);
    }
  }, [activeTab]);

  const getMaxAllowedQuantity = useCallback((item: ReturnType<typeof createEmptyItem>): number | undefined => {
    if (activeTab === 'customer') {
      return item.product?.maxQuantity;
    }
    return item.variant?.quantity ?? item.product?.maxQuantity;
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'customer' && selectedCustomer) {
      fetchCustomerProducts(selectedCustomer.value);
    }
  }, [selectedCustomer, activeTab]);

  const fetchCustomers = async () => {
    setIsLoadingCustomers(true);
    try {
      const data = await recordDamagedService.fetchCustomers();
      setCustomers(data);
    } catch (error) {
      console.error("Error fetching customers:", error);
      toast.error("Failed to load customers");
    } finally {
      setIsLoadingCustomers(false);
    }
  };

  const fetchInternalProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const allProducts = await recordDamagedService.fetchAllProducts();
      setProducts(allProducts);
    } catch (error) {
      console.error("Error fetching products:", error);
      toast.error("Failed to load products");
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const fetchCustomerProducts = async (customerId: string) => {
    setIsLoadingProducts(true);
    try {
      const customer = customers.find(c => String(c.id) === String(customerId));
      if (customer) {
        const { products: customerProducts, status } = await recordDamagedService.getCustomerProducts(customer);

        if (status === 'exhausted') {
          await Swal.fire({
            title: 'No Remaining Items',
            text: 'All purchased items have already been recorded as damaged. You cannot add more for this customer until they purchase again.',
            icon: 'info',
            confirmButtonColor: '#4f46e5'
          });
        }

        if (status === 'expired') {
          await Swal.fire({
            title: 'Recording Window Closed',
            text: 'The 2-day limit to record damages for this purchase has expired.',
            icon: 'warning',
            confirmButtonColor: '#f59e0b'
          });
        }

        setProducts(customerProducts);
      }
    } catch (error) {
      console.error("Error fetching customer products:", error);
      toast.error("Failed to load customer products");
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error("Add at least one damaged product");
      return;
    }

    if (activeTab === 'customer' && !selectedCustomer) {
      toast.error("Please select a customer");
      return;
    }

    const isAdmin = activeTab === 'internal';
    const customerName = isAdmin ? 'ADMIN' : selectedCustomer?.label || '';
    const customerId = isAdmin ? 'ADMIN' : selectedCustomer?.value;
    const currentDate = new Date().toISOString().split('T')[0];

    for (const item of items) {
      if (!item.product || !item.reason) {
        toast.error("Please complete product and reason for all items");
        return;
      }
      if (activeTab === 'customer' && !item.actionTaken) {
        toast.error("Please select an action taken for all customer items");
        return;
      }
      if (item.product.hasVariants && !item.variant) {
        toast.error("Please select a variant for all variant products");
        return;
      }
      const qtyNum = Number(item.quantity);
      if (isNaN(qtyNum) || qtyNum <= 0) {
        toast.error("Please enter a valid quantity for all items");
        return;
      }
      const maxAllowedQuantity = getMaxAllowedQuantity(item);
      if (maxAllowedQuantity && qtyNum > maxAllowedQuantity) {
        toast.error(`Quantity cannot exceed available amount (${maxAllowedQuantity})`);
        return;
      }
    }

    const productData = items.map((item) => {
      const qtyNum = Number(item.quantity);
      const unitLabel = item.variant?.label || item.product?.unit || 'pcs';
      return {
        customer_name: customerName,
        product_name: item.product?.label || '',
        quantity: qtyNum,
        reason: item.reason?.value || '',
        date: currentDate,
        logged_at: new Date().toISOString(),
        unit_of_measurement: unitLabel,
        action_taken: activeTab === 'customer' ? (item.actionTaken?.value || null) : null,
        variant_id: item.variant?.id,
      };
    });

    try {
      setIsSubmitting(true);
      await recordDamagedService.recordDamagedProducts(productData, isAdmin, customerId);
      
      Swal.fire({
        title: 'Success!',
        text: 'Damaged product record has been added successfully.',
        icon: 'success',
        confirmButtonColor: '#4f46e5',
        confirmButtonText: 'Okay'
      });

      onSuccess();
      // Refresh internal products to reflect deducted stock when reopened
      if (isAdmin) {
        fetchInternalProducts();
      }
      onClose();
    } catch (error) {
      console.error("Error submitting record:", error);
      Swal.fire({
        title: 'Error!',
        text: 'Failed to submit record. Please try again.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Close'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const reasonOptions = [
    { value: 'Damaged from Delivery', label: 'Damaged from Delivery' },
    { value: 'Defective Product', label: 'Defective Product' },
    { value: 'Wrong Item', label: 'Wrong Item' },
    { value: 'Near Expiration', label: 'Near Expiration' },
    { value: 'Warehouse Damage', label: 'Warehouse Damage' },
    { value: 'Other', label: 'Other' }
  ];

  const actionTakenOptions = [
    { value: 'Replacement', label: 'Replacement' },
    { value: 'Refund Cash', label: 'Refund Cash' }
  ];

  const customSelectStyles = {
    control: (base: any) => ({
      ...base,
      borderColor: '#e2e8f0',
      borderRadius: '0.5rem',
      padding: '2px',
      '&:hover': {
        borderColor: '#cbd5e1'
      }
    })
  };

  const productOptions = useMemo(() =>
    products.map((product) => ({ value: product.value, label: product.label, product })),
    [products]
  );

  const getVariantOptions = (product: ProductOption | null | undefined): VariantSelectOption[] => {
    if (!product?.variants || !product.variants.length) return [];
    return product.variants.map((variant) => ({
      value: variant.id,
      label: `${variant.label}${variant.quantity ? ` • ${variant.quantity} available` : ''}`,
      variant
    }));
  };

  const handleProductSelect = (itemId: string, option: { value: string; label: string; product: ProductOption } | null) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== itemId) return item;
      const product = option?.product ?? null;
      const defaultVariant = product?.variants && product.variants.length
        ? product.variants.find((v) => v.id === product.defaultVariantId) || product.variants[0]
        : null;
      return {
        ...item,
        product,
        variant: defaultVariant || null,
        quantity: '1',
        reason: null,
        actionTaken: null,
      };
    }));
  };

  const handleVariantSelect = (itemId: string, option: VariantSelectOption | null) => {
    setItems((prev) => prev.map((item) => item.id === itemId ? { ...item, variant: option?.variant || null } : item));
  };

  const handleQuantityChange = (itemId: string, val: string) => {
    setItems((prev) => prev.map((item) => {
      if (item.id !== itemId) return item;
      const max = getMaxAllowedQuantity(item);
      const numeric = Number(val);
      if (max && numeric > max) {
        return { ...item, quantity: String(max) };
      }
      return { ...item, quantity: val };
    }));
  };

  const handleReasonChange = (itemId: string, val: { value: string; label: string } | null) => {
    setItems((prev) => prev.map((item) => item.id === itemId ? { ...item, reason: val } : item));
  };

  const handleActionChange = (itemId: string, val: { value: string; label: string } | null) => {
    setItems((prev) => prev.map((item) => item.id === itemId ? { ...item, actionTaken: val } : item));
  };

  const handleRemoveItem = (itemId: string) => {
    setItems((prev) => prev.length > 1 ? prev.filter((item) => item.id !== itemId) : prev);
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div>
          <h2 className="text-xl font-bold text-slate-900">Add Damaged Product Record</h2>
          <p className="text-sm text-slate-500 font-normal mt-1">Log a damaged, defective, or problematic product for tracking.</p>
        </div>
      }
      maxWidth="max-w-2xl"
    >
      <div className="p-6">
        {/* Tabs */}
        <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('customer')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'customer' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <User size={18} />
            Customer Issue
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('internal')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'internal' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Box size={18} />
            Internal Record
          </button>
        </div>

        {/* Info Box */}
        <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 mb-6">
          <p className="text-sm text-indigo-700">
            {activeTab === 'customer' 
              ? "For issues reported by customers: wrong items, delivery damage, defects, etc."
              : "For internal tracking: near-expiry, warehouse damage, quality issues, etc."
            }
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {activeTab === 'customer' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Customer *</label>
              <Select
                options={customers.map(c => ({ value: c.id, label: c.name }))}
                value={selectedCustomer}
                onChange={(val) => setSelectedCustomer(val)}
                placeholder="Select customer"
                styles={customSelectStyles}
                isLoading={isLoadingCustomers}
              />
            </div>
          )}

          <div className="space-y-4">
            {items.map((item, index) => {
              const variantOptions = getVariantOptions(item.product);
              const maxAllowed = getMaxAllowedQuantity(item);
              return (
                <div key={item.id} className="border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm font-semibold text-slate-700">Product #{index + 1}</div>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-xs text-red-600 hover:text-red-700"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">Product Name *</label>
                      <Select
                        options={productOptions}
                        value={item.product ? { value: item.product.value, label: item.product.label, product: item.product } : null}
                        onChange={(val) => handleProductSelect(item.id, val as any)}
                        placeholder={isLoadingProducts ? "Loading products..." : "Search product..."}
                        styles={customSelectStyles}
                        isDisabled={!products.length && !isLoadingProducts}
                        isLoading={isLoadingProducts}
                        noOptionsMessage={() => activeTab === 'customer' && !selectedCustomer ? "Select a customer first" : "No products found"}
                      />
                    </div>

                    {item.product?.image && (
                      <div className="md:col-span-2 flex items-center gap-4 p-4 rounded-lg bg-slate-50">
                        <img
                          src={item.product.image}
                          alt={item.product.label}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{item.product.label}</p>
                          <p className="text-xs text-slate-500">
                            {item.variant?.label || item.product.unit}
                          </p>
                        </div>
                      </div>
                    )}

                    {variantOptions.length > 0 && (
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Variant *</label>
                        <Select
                          options={variantOptions}
                          value={item.variant ? { value: item.variant.id, label: item.variant.label, variant: item.variant } : null}
                          onChange={(option: VariantSelectOption | null) => handleVariantSelect(item.id, option)}
                          placeholder="Select variant"
                          styles={customSelectStyles}
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">Quantity *</label>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                        className="login-input w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                        min="1"
                        max={maxAllowed ?? undefined}
                      />
                      {activeTab === 'customer' && item.product?.maxQuantity && (
                        <p className="text-xs text-slate-500 mt-1">Max: {item.product.maxQuantity}</p>
                      )}
                      {activeTab === 'internal' && item.variant?.quantity !== undefined && (
                        <p className="text-xs text-slate-500 mt-1">Available in inventory: {item.variant.quantity}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">Reason *</label>
                      <Select
                        options={reasonOptions}
                        value={item.reason}
                        onChange={(val) => handleReasonChange(item.id, val)}
                        placeholder="Select reason"
                        styles={customSelectStyles}
                      />
                    </div>

                    {activeTab === 'customer' && (
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Action Taken *</label>
                        <Select
                          options={actionTakenOptions}
                          value={item.actionTaken}
                          onChange={(val) => handleActionChange(item.id, val)}
                          placeholder="Select action"
                          styles={customSelectStyles}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleAddItem}
              className="w-full md:w-auto px-4 py-2 text-sm font-semibold text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50"
            >
              + Add another product
            </button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional details about the issue..."
              className="w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all h-24 resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2.5 text-sm font-semibold text-white rounded-lg shadow-sm shadow-indigo-200 transition-all flex items-center gap-2 justify-center ${
                isSubmitting ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {isSubmitting && (
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                </svg>
              )}
              {isSubmitting ? 'Recording...' : 'Add Record'}
            </button>
          </div>
        </form>
      </div>
    </FormModal>
  );
};

export default AddDamagedRecordModal;
