import React from 'react';
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import Select from 'react-select';
import { ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import { Upload, X, Trash2, Plus } from 'lucide-react';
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
    handleAddUnit,
    setNewCategory,
    newCategory,
    setNewUnit,
    newUnit,
    handleImageChange,
    handleRemoveImage,
    addVariantRow,
    removeVariantRow,
    handleVariantChange,
    disableVariants,
    handleSubmit,
    navigate
  } = useAddProduct();

  const isVariantMode = variants.length > 0;

  // 1. Consistent Styling Constants
  const baseInputStyles = "login-input w-full h-[46px] px-4 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all";
  
  // Style for disabled inputs
  const disabledInputStyles = "bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200";

  // 2. Polished Select Styles
  const customSelectStyles = {
    control: (base: any, state: any) => ({
      ...base,
      height: '46px',
      minHeight: '46px',
      backgroundColor: state.isDisabled ? '#f8fafc' : 'white',
      borderWidth: '1px',
      borderColor: state.isDisabled ? '#e2e8f0' : state.isFocused ? '#3B82F6' : '#cbd5e1',
      borderRadius: '0.5rem',
      boxShadow: state.isFocused ? '0 0 0 2px rgba(59, 130, 246, 0.1)' : 'none',
      '&:hover': { borderColor: state.isFocused ? '#3B82F6' : '#94a3b8' },
      cursor: state.isDisabled ? 'not-allowed' : 'default',
    }),
    valueContainer: (base: any) => ({
      ...base,
      padding: '0 16px',
    }),
    input: (base: any) => ({
      ...base,
      margin: 0,
      padding: 0,
    }),
    menu: (base: any) => ({ ...base, zIndex: 50, borderRadius: '0.5rem', marginTop: '4px' }),
    option: (base: any, state: any) => ({
      ...base,
      backgroundColor: state.isSelected ? '#3B82F6' : state.isFocused ? '#EFF6FF' : 'white',
      color: state.isSelected ? 'white' : '#334155',
      cursor: 'pointer',
      fontSize: '0.875rem',
    }),
    singleValue: (base: any, state: any) => ({
      ...base,
      color: state.isDisabled ? '#94a3b8' : base.color,
    }),
    placeholder: (base: any, state: any) => ({
      ...base,
      color: state.isDisabled ? '#94a3b8' : base.color,
    }),
  };

  return (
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

        {/* Main Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
              <span className="font-medium">Error:</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* LEFT SIDE: Input Fields */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Product Name */}
                <div>
                  <label className="login-input block text-sm font-semibold text-slate-700 mb-2">Product Name <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange} 
                    placeholder="Enter product name" 
                    className={baseInputStyles}
                  />
                  <p className="text-xs text-slate-400 mt-1">*Maximum 30 characters</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Category */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
                      <Select
                        value={formData.category ? { label: formData.category, value: formData.category } : null}
                        onChange={(selected) => handleSelectChange("category", selected?.value || "")}
                        options={categoryOptions}
                        placeholder="Select Category"
                        styles={customSelectStyles}
                      />
                    </div>

                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="Or create new category..."
                        className={`${baseInputStyles} flex-1`}
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="h-[46px] px-4"
                        variant="secondary"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={handleAddCategory}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* Unit of Measure */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Unit of Measure <span className="text-red-500">*</span></label>
                      <Select
                        value={formData.unitOfMeasurement ? { label: formData.unitOfMeasurement, value: formData.unitOfMeasurement } : null}
                        onChange={(selected) => handleSelectChange("unitOfMeasurement", selected?.value || "")}
                        options={unitOptions}
                        placeholder="Select"
                        isDisabled={isVariantMode}
                        styles={customSelectStyles}
                      />
                    </div>

                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={newUnit}
                        onChange={(e) => setNewUnit(e.target.value)}
                        placeholder="Or add new unit..."
                        disabled={isVariantMode}
                        className={`${baseInputStyles} flex-1 ${isVariantMode ? disabledInputStyles : ''}`}
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="h-[46px] px-4"
                        variant="secondary"
                        icon={<Plus className="w-4 h-4" />}
                        onClick={handleAddUnit}
                        disabled={isVariantMode}
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
                  
                  {/* SKU / Code */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">SKU / Code</label>
                    <input
                      type="text"
                      name="sku"
                      value={formData.sku}
                      onChange={handleChange}
                      placeholder="Product SKU"
                      className={baseInputStyles}
                    />
                  </div>

                  {/* Cost Price */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Cost Price <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="costPrice"
                      value={formData.costPrice}
                      onChange={handleChange}
                      disabled={isVariantMode}
                      placeholder="0.00"
                      className={`${baseInputStyles} ${isVariantMode ? disabledInputStyles : ''}`}
                    />
                  </div>

                  {/* Selling Price */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Selling Price <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="unitPrice"
                      value={formData.unitPrice}
                      onChange={handleChange}
                      disabled={isVariantMode}
                      placeholder="0.00"
                      className={`${baseInputStyles} ${isVariantMode ? disabledInputStyles : ''}`}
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
                      className={`${baseInputStyles} ${isVariantMode ? disabledInputStyles : ''}`}
                    />
                  </div>
                </div>

                {/* Variant Section */}
                <div className="pt-6 mt-2 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-base font-semibold text-slate-800">Product Variants</h3>
                    
                    {/* MODIFIED: Updated Button Styling for Consistency */}
                    <Button
                      type="button"
                      size="sm"
                      className={`h-[38px] px-4 transition-all duration-200 border shadow-sm ${
                        isVariantMode
                          ? 'bg-red-500 text-white border-transparent hover:bg-red-600' // Solid Red
                          : 'bg-emerald-600 text-white border-transparent hover:bg-emerald-700' // Emerald Green
                      }`}
                      onClick={isVariantMode ? disableVariants : () => addVariantRow()}
                    >
                      {isVariantMode ? (
                        <span className="flex items-center gap-2 font-medium">
                          <X className="w-4 h-4" /> Disable Variants
                        </span>
                      ) : (
                        <span className="flex items-center gap-2 font-medium">
                          <Plus className="w-4 h-4" /> Enable Variants
                        </span>
                      )}
                    </Button>
                  </div>

                  {isVariantMode && (
                    <div className="space-y-3">
                      {variants.map((variant) => (
                        <div key={variant.tempId} className="group relative">
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                             {/* Label */}
                             <div className="md:col-span-3">
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Variant Name / Unit</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Red, XL, Box of 12"
                                  value={variant.unitLabel}
                                  onChange={(e) => handleVariantChange(variant.tempId, 'unitLabel', e.target.value)}
                                  className={baseInputStyles}
                                />
                             </div>

                             {/* SKU */}
                             <div className="md:col-span-3">
                               <label className="text-xs font-medium text-slate-500 mb-1 block">SKU / Code</label>
                               <input
                                 type="text"
                                 placeholder="Optional SKU"
                                 value={variant.sku}
                                 onChange={(e) => handleVariantChange(variant.tempId, 'sku', e.target.value)}
                                 className={baseInputStyles}
                               />
                             </div>
                             
                             {/* Cost */}
                             <div className="md:col-span-2">
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Cost Price</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  placeholder="0.00"
                                  value={variant.costPrice}
                                  onChange={(e) => handleVariantChange(variant.tempId, 'costPrice', e.target.value)}
                                  className={baseInputStyles}
                                />
                             </div>

                             {/* Price */}
                             <div className="md:col-span-2">
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Selling Price</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  placeholder="0.00"
                                  value={variant.unitPrice}
                                  onChange={(e) => handleVariantChange(variant.tempId, 'unitPrice', e.target.value)}
                                  className={baseInputStyles}
                                />
                             </div>

                             {/* Qty & Delete */}
                             <div className="md:col-span-2 flex gap-2 items-end">
                                <div className="flex-1">
                                  <label className="text-xs font-medium text-slate-500 mb-1 block">Qty</label>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    value={variant.quantity}
                                    onChange={(e) => handleVariantChange(variant.tempId, 'quantity', e.target.value)}
                                    className={baseInputStyles}
                                  />
                                </div>
                                <button 
                                  type="button" 
                                  onClick={() => removeVariantRow(variant.tempId)} 
                                  className="h-[46px] w-[46px] flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                                >
                                  <Trash2 className="w-5 h-5" />
                                </button>
                             </div>
                          </div>
                        </div>
                      ))}
                      
                      {/* MODIFIED: Updated Button Styling for Consistency */}
                      <button 
                        type="button" 
                        onClick={() => addVariantRow()} 
                        className="mt-4 w-full py-3 flex items-center justify-center gap-2 border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-lg text-sm text-blue-700 hover:border-blue-400 hover:bg-blue-100 hover:text-blue-800 transition-all duration-200 font-semibold group"
                      >
                         <div className="bg-blue-200 p-1 rounded-full text-blue-700 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                            <Plus className="w-3.5 h-3.5" />
                        </div>
                        Add Another Variant
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT SIDE: Image Upload */}
              <div className="lg:col-span-1">
                 <label className="block text-sm font-semibold text-slate-700 mb-2">Product Images</label>
                 
                 <div className={`h-[350px] w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all ${
                   imagePreview 
                    ? 'border-blue-500 bg-white' 
                    : 'border-slate-300 hover:border-blue-400 bg-slate-50/50 hover:bg-white'
                 }`}>
                   
                   {imagePreview ? (
                     <>
                       <img src={imagePreview} alt="Preview" className="w-full h-full object-contain p-4" />
                       <button
                         type="button"
                         onClick={handleRemoveImage}
                         className="absolute top-3 right-3 bg-white text-slate-500 p-2 rounded-lg shadow-md hover:text-red-600 hover:bg-red-50 border border-slate-100 transition-all z-10"
                       >
                         <X className="w-5 h-5" />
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
                         className="cursor-pointer w-full h-full flex flex-col items-center justify-center p-6 text-center"
                       >
                         <div className="bg-blue-50 p-5 rounded-full mb-4 group-hover:bg-blue-100 transition-colors">
                            <Upload className="w-8 h-8 text-blue-500" />
                         </div>
                         <p className="text-sm text-slate-700 font-semibold mb-1">Click to upload image</p>
                         <p className="text-xs text-slate-400">SVG, PNG, JPG or GIF (MAX. 5MB)</p>
                       </label>
                     </>
                   )}
                 </div>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 mt-10 pt-6 border-t border-slate-100">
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
                className="px-8 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-100 transition-all shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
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