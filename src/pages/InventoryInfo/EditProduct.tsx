import React from 'react';
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import Select from 'react-select';
import { ToastContainer } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import { Upload, X, Trash2, Plus } from 'lucide-react';
import { useEditProduct } from "../../hooks/useEditProduct";
import ScrollToTopButton from "../../components/ScrollToTopButton";
import Button from "../../components/ui/Button";

const EditProduct: React.FC = () => {
  const {
    formData,
    imagePreview,
    isLoading,
    isSaving,
    error,
    categoryOptions,
    unitOptions,
    newUnit,
    setNewUnit,
    handleAddUnit,
    variants,
    handleChange,
    handleSelectChange,
    handleAddCategory,
    setNewCategory,
    newCategory,
    handleImageChange,
    handleRemoveImage,
    handleVariantChange,
    addVariantRow,
    removeVariantRow,
    disableVariants,
    canDisableVariants,
    handleSubmit,
    navigate,
  } = useEditProduct();

  const isVariantMode = variants.length > 0;

  const baseInputStyles =
    "login-input w-full h-[46px] px-4 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all";
  const disabledInputStyles = "bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200";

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

  if (isLoading) {
    return (
      <PageLayout className="p-0 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Loading product details...</p>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout className="p-0 bg-slate-50 min-h-screen animate-slideInUp">
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="max-w-[1920px] mx-auto p-4 sm:p-6 lg:p-8">
        <div className="mb-6">
          <Breadcrumb
            title="Edit Product"
            links={[{ text: "Inventory", link: "/inventory" }]}
            active="Edit Product"
          />
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 md:p-8">
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div>
                  <label className="login-input block text-sm font-semibold text-slate-700 mb-2">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Product Name"
                    className={baseInputStyles}
                  />
                  <p className="text-xs text-slate-400 mt-1">*Product Name should not exceed 30 characters</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        onClick={handleAddCategory}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        Unit of Measure <span className="text-red-500">*</span>
                      </label>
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
                        onClick={handleAddUnit}
                        disabled={isVariantMode}
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">SKU / Code</label>
                    <input
                      type="text"
                      name="sku"
                      value={formData.sku}
                      onChange={handleChange}
                      placeholder="Product SKU"
                      disabled={isVariantMode}
                      className={`${baseInputStyles} ${isVariantMode ? disabledInputStyles : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      Cost Price <span className="text-red-500">*</span>
                    </label>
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

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      Selling Price <span className="text-red-500">*</span>
                    </label>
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
                </div>

                {/* Variant Section */}
                <div className="pt-6 mt-2 border-t border-slate-100">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-base font-semibold text-slate-800">Product Variants</h3>
                    
                    {/* MODIFIED: Changed color logic */}
                    <Button
                      type="button"
                      size="sm"
                      className={`h-[38px] px-4 transition-all duration-200 border shadow-sm ${
                        isVariantMode
                          ? 'bg-red-500 text-white border-transparent hover:bg-red-600 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200' // Solid Red for Disable
                          : 'bg-emerald-600 text-white border-transparent hover:bg-emerald-700' // Green for Enable (distinct from blue primary buttons)
                      }`}
                      onClick={isVariantMode ? disableVariants : () => addVariantRow()}
                      disabled={isVariantMode && !canDisableVariants}
                      title={isVariantMode && !canDisableVariants ? 'This product already has variants and cannot be disabled here.' : undefined}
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

                            <div className="md:col-span-2 flex gap-2 items-end">
                              <div className="flex-1">
                                <label className="text-xs font-medium text-slate-500 mb-1 block">Qty</label>
                                <input
                                  type="number"
                                  value={variant.quantity}
                                  disabled
                                  className={`${baseInputStyles} ${disabledInputStyles}`}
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

                      {/* MODIFIED: Changed color to Blue tint for better visibility */}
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

                  {!isVariantMode && (
                    <div className="text-sm text-slate-500 italic">
                      No variants added. This product uses the base price and unit.
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT SIDE: Image Upload */}
              <div className="lg:col-span-1">
                <label className="block text-sm font-semibold text-slate-700 mb-2">Product Images</label>

                <div
                  className={`h-[320px] w-full rounded-lg border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all ${
                    imagePreview ? 'border-blue-500 bg-blue-50/30' : 'border-slate-300 hover:border-blue-400 bg-white'
                  }`}
                >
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
                      <label htmlFor="product-image" className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                        <div className="bg-slate-50 p-4 rounded-full mb-3">
                          <Upload className="w-8 h-8 text-slate-400" />
                        </div>
                        <p className="text-sm text-slate-600 font-medium">
                          Drag & Drop or <span className="text-blue-600 underline">Browse</span>
                        </p>
                        <p className="text-xs text-slate-400 mt-2">Max size: 5MB</p>
                      </label>
                    </>
                  )}
                </div>
              </div>
            </div>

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
                disabled={isSaving}
                className="px-8 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-100 transition-all shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Updating...' : 'Update Product'}
              </button>
            </div>
          </form>
        </div>

        <ScrollToTopButton />
      </div>
    </PageLayout>
  );
};

export default EditProduct;