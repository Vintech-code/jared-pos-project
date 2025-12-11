import React from 'react';
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import Select from 'react-select';
import { ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import { Upload, X, Image as Trash2 } from 'lucide-react';
import { useAddProduct } from "../../hooks/useAddProduct";
import ScrollToTopButton from "../../components/ScrollToTopButton";
import Button from "../../components/ui/Button";

const AddProduct: React.FC = () => {
  const {
    formData,
    imagePreview,
    isLoading,
    error,
    categoryOptions,
    unitOptions,
    variants,
    handleChange,
    handleSelectChange,
    handleAddCategory,
    setNewCategory,
    newCategory,
    handleImageChange,
    handleRemoveImage,
    addVariantRow,
    removeVariantRow,
    handleVariantChange,
    setDefaultVariant,
    disableVariants,
    handleSubmit,
    navigate
  } = useAddProduct();

  const isVariantMode = variants.length > 0;

  // Custom Select Styles
  const customSelectStyles = {
    control: (base: any, state: any) => ({
      ...base,
      minHeight: '44px',
      borderWidth: '1px',
      borderColor: state.isFocused ? '#3B82F6' : '#E2E8F0', // Blue-500 or Slate-200
      boxShadow: state.isFocused ? '0 0 0 2px rgba(59, 130, 246, 0.1)' : 'none',
      borderRadius: '0.5rem',
      '&:hover': { borderColor: '#3B82F6' },
    }),
    menu: (base: any) => ({ ...base, zIndex: 50, borderRadius: '0.5rem' }),
  };

  return (
    // PRESERVED YOUR REQUESTED LAYOUT WRAPPER
    <PageLayout className="p-0 bg-slate-50 min-h-screen animate-slideInUp">
      <ToastContainer position="top-right" autoClose={3000} />
      
      <div className="max-w-[1920px] mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Breadcrumb Section */}
        <div className="mb-6">
          <Breadcrumb
            title="Add Product"
            links={[{ text: "Inventory", link: "/inventory" }]}
            active="Add Product"
          />
        </div>

        {/* Main "One Div" Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* LEFT SIDE: Input Fields */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Product Name */}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Product Name <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange} 
                    placeholder="Product Name" 
                    className="login-input w-full px-4 py-2lg rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium" 
                  />
                  <p className="text-xs text-slate-400 mt-1">*Product Name should not exceed 30 characters</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Category */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
                    <Select
                      value={formData.category ? { label: formData.category, value: formData.category } : null}
                      onChange={(selected) => handleSelectChange("category", selected?.value || "")}
                      options={categoryOptions}
                      placeholder="Select Category"
                      styles={customSelectStyles}
                    />
                    <div className="mt-2 flex gap-2 items-center">
                      <input
                        type="text"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="Add new category"
                        className="login-input flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleAddCategory}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* SKU */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">SKU / Code</label>
                    <input 
                      type="text" 
                      name="sku" 
                      value={formData.sku} 
                      onChange={handleChange} 
                      placeholder="Product SKU" 
                      className="login-input w-full px-4 py-2lg rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Unit */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Unit <span className="text-red-500">*</span></label>
                     <Select
                      value={formData.unitOfMeasurement ? { label: formData.unitOfMeasurement, value: formData.unitOfMeasurement } : null}
                      onChange={(selected) => handleSelectChange("unitOfMeasurement", selected?.value || "")}
                      options={unitOptions}
                      placeholder="Select"
                      isDisabled={isVariantMode}
                      styles={customSelectStyles}
                    />
                  </div>

                  {/* Price */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Unit Price <span className="text-red-500">*</span></label>
                    <input 
                      type="number" 
                      step="0.01" 
                      min="0"
                      name="unitPrice" 
                      value={formData.unitPrice} 
                      onChange={handleChange} 
                      disabled={isVariantMode}
                      placeholder="0.00" 
                      className={`w-full px-4 py-2.5 border rounded-lg text-sm login-input focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium ${isVariantMode ? 'bg-slate-100 text-slate-400' : 'bg-white border-slate-200'}`} 
                    />
                  </div>

                  {/* Quantity */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Initial Stock <span className="text-red-500">*</span></label>
                    <input 
                      type="number" 
                      min="0"
                      name="quantity" 
                      value={formData.quantity} 
                      onChange={handleChange} 
                      disabled={isVariantMode}
                      placeholder="0" 
                      className={`w-full px-4 py-2.5 border rounded-lg text-sm login-input focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium ${isVariantMode ? 'bg-slate-100 text-slate-400' : 'bg-white border-slate-200'}`} 
                    />
                  </div>
                </div>

                {/* Variant Section */}
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-semibold text-slate-700">Product Variants</h3>
                    <button
                      type="button"
                      onClick={isVariantMode ? disableVariants : () => addVariantRow()}
                      className="text-blue-600 text-sm font-medium hover:underline"
                    >
                      {isVariantMode ? 'Disable Variants' : '+ Add Variants'}
                    </button>
                  </div>

                  {isVariantMode && (
                    <div className="space-y-4">
                      {variants.map((variant, index) => (
                        <div key={variant.tempId} className="plg rounded-lg bg-slate-50">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-xs font-bold text-slate-500 uppercase">Variant {index + 1}</span>
                            <div className="flex items-center gap-3">
                               <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600">
                                <input
                                  type="radio"
                                  name="default-variant"
                                  checked={variant.isDefault}
                                  onChange={() => setDefaultVariant(variant.tempId)}
                                  className="text-blue-600 focus:ring-blue-500"
                                />
                                Default
                              </label>
                              <button type="button" onClick={() => removeVariantRow(variant.tempId)} className="text-slate-400 hover:text-red-500 transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                             <input type="text" placeholder="Unit Label" value={variant.unitLabel} onChange={(e) => handleVariantChange(variant.tempId, 'unitLabel', e.target.value)} className="login-input col-span-2 px-3 py-2 bg-whilg rounded text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none" />
                             <input type="number" placeholder="Price" value={variant.unitPrice} onChange={(e) => handleVariantChange(variant.tempId, 'unitPrice', e.target.value)} className="login-input px-3 py-2 bg-whilg rounded text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none" />
                             <input type="number" placeholder="Qty" value={variant.quantity} onChange={(e) => handleVariantChange(variant.tempId, 'quantity', e.target.value)} className="login-input px-3 py-2 bg-whilg rounded text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none" />
                          </div>
                        </div>
                      ))}
                      <button type="button" onClick={() => addVariantRow()} className="w-full py-2 border border-dashed border-slate-300 rounded text-sm text-slate-500 hover:border-blue-500 hover:text-blue-500 transition-colors">
                        + Add Another Variant
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT SIDE: Image Upload */}
              <div className="lg:col-span-1">
                 <label className="block text-sm font-semibold text-slate-700 mb-2">Product Images</label>
                 
                 <div className={`h-[320px] w-full rounded-lg border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all ${
                    imagePreview ? 'border-blue-500 bg-blue-50/30' : 'border-slate-300 hover:border-blue-400 bg-white'
                  }`}>
                    
                    {imagePreview ? (
                      <>
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-contain p-2" />
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="absolute top-2 right-2 bg-white text-red-500 p-2 rounded shadow-sm hover:bg-red-50 border border-slate-100 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <input
                          type="file"
                          id="product-image"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                        />
                        <label 
                          htmlFor="product-image" 
                          className="cursor-pointer w-full h-full flex flex-col items-center justify-center"
                        >
                          <div className="bg-slate-50 p-4 rounded-full mb-3">
                             <Upload className="w-8 h-8 text-slate-400" />
                          </div>
                          <p className="text-sm text-slate-600 font-medium">Drag & Drop or <span className="text-blue-600 underline">Browse</span></p>
                          <p className="text-xs text-slate-400 mt-2">Max size: 5MB</p>
                        </label>
                      </>
                    )}
                 </div>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-slate-100">
               <button 
                type="button"
                onClick={() => navigate('/inventory')}
                className="px-6 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isLoading} 
                className="px-8 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-100 transition-all shadow-sm"
              >
                {isLoading ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
        
        <ScrollToTopButton />
      </div>
    </PageLayout>
  );
};

export default AddProduct;