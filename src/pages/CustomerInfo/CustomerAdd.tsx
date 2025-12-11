import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import ReceiptModal from "../../components/Customer/ReceiptModal";
import ScrollToTopButton from "../../components/ScrollToTopButton";
import { useCustomerAdd } from "../../hooks/useCustomerAdd";
import { ProductOption } from "../../services/customerService";
import Button from "../../components/ui/Button";
import ProductCard from "../../components/Customer/ProductCard";
import CartItemRow from "../../components/Customer/CartItemRow";
import CartSummary from "../../components/Customer/CartSummary";

const CustomerAdd: React.FC = () => {
  const {
    receiptRef,
    customer,
    setCustomer,
    purchaseDate,
    setPurchaseDate,
    products,
    errors,
    allProducts,
    isLoading,
    isProcessing,
    showReceipt,
    setShowReceipt,
    receiptData,
    amountPaid,
    setAmountPaid,
    calculatedTotal,
    getCategoryOptions,
    getFilteredUnits,
    handleProductChange,
    addProductRow,
    removeProductRow,
    handleAddCustomer,
    handlePrint,
  } = useCustomerAdd();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [gridSelectedVariants, setGridSelectedVariants] = useState<Record<string, string>>({});
  const pendingAddItem = useRef<{ item: ProductOption; variantId: string } | null>(null);

  useEffect(() => {
    if (!purchaseDate) {
      setPurchaseDate(new Date());
    }
  }, [purchaseDate, setPurchaseDate]);

  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      const messages = Object.values(errors).filter((msg) => msg && msg.trim().length > 0);
      if (messages.length) {
        setFormMessage(messages.join(" • "));
        return;
      }
    }
    setFormMessage(null);
  }, [errors]);

  const getVariantDetails = useCallback(
    (productId: string, variantId?: string) => {
      if (!productId) return { price: 0, stock: 0, unit: "" };
      const product = allProducts.find((p) => p.value === productId);
      if (!product) return { price: 0, stock: 0, unit: "" };
      const defaultVariant = product.variants.find((variant) => variant.isDefault) ?? product.variants[0];
      const variant = product.variants.find((v) => v.id === (variantId || defaultVariant?.id));
      return {
        price: variant?.price ?? defaultVariant?.price ?? 0,
        stock: variant?.quantity ?? defaultVariant?.quantity ?? 0,
        unit: variant?.unit ?? defaultVariant?.unit ?? product.unit,
      };
    },
    [allProducts]
  );

  const getStockStatus = useCallback((stock: number) => {
    if (stock <= 0) return { label: "Out of Stock", badgeClass: "bg-slate-900 text-white ring-1 ring-slate-900", isDisabled: true };
    if (stock <= 10) return { label: "Critical Stock", badgeClass: "bg-white text-red-600 ring-1 ring-red-200", isDisabled: false };
    if (stock <= 20) return { label: "Low Stock", badgeClass: "bg-white text-amber-500 ring-1 ring-amber-200", isDisabled: false };
    return { label: "In Stock", badgeClass: "bg-white text-emerald-600 ring-1 ring-emerald-200", isDisabled: false };
  }, []);

  useEffect(() => {
    if (pendingAddItem.current && products.length > 0) {
      const lastIndex = products.length - 1;
      const lastItem = products[lastIndex];

      if (!lastItem.productId) {
        const { item, variantId } = pendingAddItem.current;
        handleProductChange(lastIndex, "category", item.category);
        handleProductChange(lastIndex, "productId", item.value);
        handleProductChange(lastIndex, "variantId", variantId);
        handleProductChange(lastIndex, "quantity", "1");
        pendingAddItem.current = null;
      }
    }
  }, [products, handleProductChange]);

  const handleCardClick = useCallback(
    (item: ProductOption, variantId: string) => {
      const { stock } = getVariantDetails(item.value, variantId);
      if (stock <= 0) {
        const variantLabel = item.variants.find((variant) => variant.id === variantId)?.unit || "selected variant";
        setFormMessage(`${item.label} (${variantLabel}) is out of stock. Please choose another variant.`);
        return;
      }

      const existingIndex = products.findIndex((p) => p.productId === item.value && p.variantId === variantId);

      if (existingIndex !== -1) {
        const product = products[existingIndex];
        const { stock } = getVariantDetails(product.productId, product.variantId);
        const currentQty = parseInt(product.quantity || "0");

        if (currentQty < stock) {
          handleProductChange(existingIndex, "quantity", (currentQty + 1).toString());
        } else {
          setFormMessage(`Cannot add more. Max stock (${stock}) reached.`);
        }
      } else {
        pendingAddItem.current = { item, variantId };
        addProductRow();
      }
    },
    [getVariantDetails, products, handleProductChange, addProductRow]
  );

  const onCheckoutClick = async () => {
    setFormMessage(null);

    const validProducts = products.filter((p) => p.productId && p.variantId && p.quantity);
    if (validProducts.length === 0) {
      setFormMessage("Cart is empty. Please add items before checking out.");
      return;
    }

    if (!customer.name || customer.name.trim() === "") {
      setFormMessage("Please enter the customer's name.");
      return;
    }

    const cash = parseFloat(amountPaid || "0");
    if (cash < calculatedTotal) {
      setFormMessage(`Insufficient cash. Need ₱${(calculatedTotal - cash).toFixed(2)} more.`);
      return;
    }

    try {
      await handleAddCustomer();
      setFormMessage(null);
    } catch (e) {
      console.error("Checkout Failed:", e);
      setFormMessage("Transaction failed. Please try again or check the console for details.");
    }
  };

  const categories = useMemo(() => [{ value: "All", label: "All Items" }, ...getCategoryOptions()], [getCategoryOptions]);

  const filteredCatalog = useMemo(
    () =>
      allProducts.filter((item) => {
        const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
        const matchesSearch = item.label.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      }),
    [allProducts, selectedCategory, searchQuery]
  );

  const validItemCount = useMemo(() => products.filter((p) => p.productId).length, [products]);

  const getVariantOptions = useCallback((category: string, productId: string) => getFilteredUnits(category, productId), [getFilteredUnits]);

  return (
    <PageLayout className="p-0 bg-slate-50 min-h-screen animate-slideInUp animate-once">
      <div className="max-w-[1920px] mx-auto h-[calc(100vh-1rem)] flex flex-col">
        <div className="mb-1">
          <Breadcrumb title="Add Customer" links={[{ text: "Customers Lists", link: "/customerpurchased" }]} active="New Sale" />
        </div>

        <div className="flex flex-col lg:flex-row gap-3 h-full overflow-hidden pb-1">
          <div className="lg:w-[65%] flex flex-col gap-2 h-full min-h-0">
            <div className="bg-white p-2.5 rounded-xl shadow-sm shrink-0">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative w-full sm:w-64 lg:w-80 group shrink-0">
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="login-input w-full pl-9 pr-3 py-2.5 bg-slate-50 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:bg-white transition-all font-medium"
                    autoFocus
                  />
                  <svg
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-500 transition-colors"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <div className="flex-1 flex gap-1.5 overflow-x-auto scrollbar-hide items-center">
                  {categories.map((cat, idx) => (
                    <Button
                      key={idx}
                      onClick={() => setSelectedCategory(cat.value)}
                      variant={selectedCategory === cat.value ? "dark" : "secondary"}
                      size="sm"
                      className="whitespace-nowrap"
                    >
                      {cat.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-1 bg-slate-50/50 rounded-xl overflow-y-auto p-2 custom-scrollbar">
              {isLoading ? (
                <div className="flex justify-center items-center h-full">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
                  {filteredCatalog.map((item, idx) => (
                    <ProductCard
                      key={idx}
                      item={item}
                      gridSelectedVariants={gridSelectedVariants}
                      setGridSelectedVariants={setGridSelectedVariants}
                      handleCardClick={handleCardClick}
                      getVariantDetails={getVariantDetails}
                      getStockStatus={getStockStatus}
                    />
                  ))}
                  {!filteredCatalog.length && (
                    <div className="col-span-full flex flex-col items-center justify-center text-slate-300 py-10">
                      <svg className="w-12 h-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                      <p className="text-sm font-semibold">No products match your filters</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:w-[35%] flex flex-col h-full min-h-0">
            <div className="bg-white rounded-xl shadow-sm flex flex-col h-full overflow-hidden">
              <div className="p-4 bg-white border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-2 mb-3 text-slate-800">
                  <svg className="w-6 h-6 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="font-bold text-lg">Add a customer</span>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <input
                    type="text"
                    placeholder="Customer Name *"
                    value={customer.name}
                    onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    className={`w-full bg-slate-50 border ${errors.name ? "border-rose-400" : "border-slate-200"} login-input rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-800 placeholder-slate-400 transition-all`}
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number (Optional)"
                    value={customer.phone}
                    onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                    className="login-input w-full bg-slate-50 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold text-slate-800 placeholder-slate-400 transition-all"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-white relative">
                {formMessage && (
                  <div className="sticky top-0 z-10 m-2 mb-0 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2 shadow-sm animate-fadeIn">
                    <svg className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a1 1 0 00.86 1.5h18.64a1 1 0 00.86-1.5L13.71 3.86a1 1 0 00-1.72 0z" />
                    </svg>
                    <span>{formMessage}</span>
                  </div>
                )}

                {validItemCount === 0 ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300 gap-3">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium">No items in cart</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {products.map((product, index) => {
                      if (!product.productId) return null;
                      return (
                        <CartItemRow
                          key={`${product.productId}-${product.variantId}-${index}`}
                          product={product}
                          index={index}
                          allProducts={allProducts}
                          getVariantDetails={getVariantDetails}
                          getVariantOptions={getVariantOptions}
                          handleProductChange={handleProductChange}
                          removeProductRow={removeProductRow}
                        />
                      );
                    })}
                  </div>
                )}
                <div
                  ref={(el) => {
                    if (el && products.length > 0) el.scrollIntoView({ behavior: "smooth" });
                  }}
                ></div>
              </div>

              <CartSummary
                amountPaid={amountPaid}
                setAmountPaid={setAmountPaid}
                calculatedTotal={calculatedTotal}
                validItemCount={validItemCount}
                errors={{ amount_paid: (errors as any).amount_paid || "" }}
                isSubmitting={isProcessing}
                onCheckout={onCheckoutClick}
              />
            </div>
          </div>
        </div>

        <ReceiptModal
          show={showReceipt}
          receiptData={receiptData}
          receiptRef={receiptRef}
          onClose={() => setShowReceipt(false)}
          onPrint={handlePrint}
        />
        <ScrollToTopButton />
      </div>
    </PageLayout>
  );
};

export default CustomerAdd;
