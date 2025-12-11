import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import ReceiptModal from "../../components/Customer/ReceiptModal";
import ScrollToTopButton from "../../components/ScrollToTopButton";
import useAddProductsToCustomer from "../../hooks/useAddProductsToCustomer";
import { ProductOption, customerService } from "../../services/customerService";
import { showSuccess, showError, showConfirm, showLoading, closeAlert } from "../../utils/sweetalert";
import Button from "../../components/ui/Button";
import ProductCard from "../../components/Customer/ProductCard";
import CartItemRow from "../../components/Customer/CartItemRow";
import CartSummary from "../../components/Customer/CartSummary";

type CustomerInfo = {
  name: string;
  phone: string;
  purchase_date?: string;
};

const AddProductsToCustomer: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const location = useLocation();
  const customerId = (params as any).id || (location.state && (location.state as any).customerId);

  const [purchaseDate, setPurchaseDate] = useState<Date | null>(null);
  const [amountPaid, setAmountPaid] = useState<string>("");
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<any>(null);

  const {
    products,
    calculatedTotal,
    errors,
    isSubmitting,
    isLoading,
    handleProductChange,
    addProductRow,
    removeProductRow,
    submit,
    setErrors,
    getCategoryOptions,
    getVariantOptions,
    allProducts,
  } = useAddProductsToCustomer();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [gridSelectedVariants, setGridSelectedVariants] = useState<Record<string, string>>({});
  const pendingAddItem = useRef<{ item: ProductOption; variantId: string } | null>(null);
  const receiptRef = useRef<HTMLDivElement | null>(null);

  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
    documentTitle: `Receipt-${customerInfo?.name || "Customer"}-${Date.now()}`,
    onAfterPrint: async () => {
      await showSuccess("Receipt Printed Successfully", "The receipt has been printed.");
      setTimeout(() => {
        setShowReceipt(false);
        navigate("/customerpurchased");
      }, 100);
    },
  });

  useEffect(() => {
    if (!purchaseDate) {
      setPurchaseDate(new Date());
    }
  }, [purchaseDate]);

  useEffect(() => {
    if (!customerId) return;
    const fetchCustomerInfo = async () => {
      try {
        const data = await customerService.fetchCustomer(customerId);
        setCustomerInfo({
          name: data.name,
          phone: data.phone || "N/A",
          purchase_date: data.purchase_date || "",
        });
      } catch (error) {
        console.error("Failed to load customer details", error);
      }
    };
    fetchCustomerInfo();
  }, [customerId]);

  useEffect(() => {
    if (errors.products) {
      setFormMessage(errors.products);
    } else {
      setFormMessage(null);
    }
  }, [errors.products]);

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

  const getVariantDetails = useCallback((productId: string, variantId?: string) => {
    if (!productId) return { price: 0, stock: 0, unit: "" };
    const product = allProducts.find((item) => item.value === productId);
    if (!product) return { price: 0, stock: 0, unit: "" };
    const defaultVariant = product.variants.find((variant) => variant.isDefault) ?? product.variants[0];
    const variant = product.variants.find((v) => v.id === (variantId || defaultVariant?.id));
    return {
      price: variant?.price ?? defaultVariant?.price ?? 0,
      stock: variant?.quantity ?? defaultVariant?.quantity ?? 0,
      unit: variant?.unit ?? defaultVariant?.unit ?? product.unit,
    };
  }, [allProducts]);

  const getStockStatus = useCallback((stock: number) => {
    if (stock <= 0) return { label: "Out of Stock", badgeClass: "bg-slate-900 text-white ring-1 ring-slate-900", isDisabled: true };
    if (stock <= 10) return { label: "Critical Stock", badgeClass: "bg-white text-red-600 ring-1 ring-red-200", isDisabled: false };
    if (stock <= 20) return { label: "Low Stock", badgeClass: "bg-white text-amber-500 ring-1 ring-amber-200", isDisabled: false };
    return { label: "In Stock", badgeClass: "bg-white text-emerald-600 ring-1 ring-emerald-200", isDisabled: false };
  }, []);

  const handleCardClick = useCallback((item: ProductOption, variantId: string) => {
    const { stock } = getVariantDetails(item.value, variantId);
    if (stock <= 0) {
      const variantLabel = item.variants.find((variant) => variant.id === variantId)?.unit || 'selected variant';
      setFormMessage(`${item.label} (${variantLabel}) is out of stock. Please choose another variant.`);
      return;
    }

    const existingIndex = products.findIndex((product) => product.productId === item.value && product.variantId === variantId);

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
  }, [getVariantDetails, products, handleProductChange, addProductRow]);

  const categories = useMemo(() => [{ value: "All", label: "All Items" }, ...getCategoryOptions()], [getCategoryOptions]);

  const filteredCatalog = useMemo(() =>
    allProducts.filter((item) => {
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
      const matchesSearch = item.label.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    }),
  [allProducts, selectedCategory, searchQuery]);

  const validItemCount = useMemo(() => products.filter((product) => product.productId).length, [products]);

  const formattedPurchaseDate = useMemo(() => {
    const d = purchaseDate || new Date();
    try {
      return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    } catch {
      return d.toString();
    }
  }, [purchaseDate]);

  const getPurchaseDateISO = useCallback(() => {
    const d = purchaseDate || new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, [purchaseDate]);

  const handleCheckout = async () => {
    setFormMessage(null);

    const filledProducts = products.filter((product) => product.productId && product.variantId && product.quantity);
    if (!filledProducts.length) {
      setFormMessage("Cart is empty. Please add items before checking out.");
      return;
    }

    if (!amountPaid.trim()) {
      setErrors({ products: errors.products, amount_paid: "Amount paid is required." });
      return;
    }

    const cash = parseFloat(amountPaid);
    if (isNaN(cash) || cash < 0) {
      setErrors({ products: errors.products, amount_paid: "Amount paid must be a valid number." });
      return;
    }

    if (cash < calculatedTotal) {
      setErrors({ products: errors.products, amount_paid: `Amount paid must be at least ₱${calculatedTotal.toFixed(2)}` });
      return;
    }

    const confirmed = await showConfirm(
      "Confirm Add Products",
      "Are you sure you want to add these products to the customer's purchase?",
      "Yes, add products",
      "Cancel"
    );

    if (!confirmed) return;

    try {
      showLoading("Saving products", "Please wait while we update records.");
      const reference = await submit(customerId as any, amountPaid, purchaseDate);
      const transactionDate = getPurchaseDateISO();
      const receiptItems = filledProducts.map((product) => {
        const { price, unit } = getVariantDetails(product.productId, product.variantId);
        const qty = Number(product.quantity) || 0;
        return {
          product_name: product.productName,
          category: product.category,
          unit,
          quantity: product.quantity,
          unit_price: price.toString(),
          total: qty * price,
          purchase_date: transactionDate,
        };
      });
      const receiptGrandTotal = receiptItems.reduce((sum, item) => sum + item.total, 0);
      const paidAmount = parseFloat(amountPaid);

      setReceiptData({
        customer: {
          name: customerInfo?.name || "Existing Customer",
          phone: customerInfo?.phone || "N/A",
          purchase_date: transactionDate,
        },
        products: receiptItems,
        grandTotal: receiptGrandTotal,
        receiptNumber: reference || `RCP-${customerId || "CUST"}-${Date.now()}`,
        amountPaid: paidAmount,
        change: paidAmount - receiptGrandTotal,
      });

      closeAlert();
      await showSuccess("Products added", "Products were successfully added to the customer purchase.");
      setShowReceipt(true);
    } catch (err: any) {
      closeAlert();
      if (err?.type === "validation") {
        setErrors(err.errors || { products: "", amount_paid: "" });
        setFormMessage(err?.errors?.products || "Fix validation errors to continue.");
        return;
      }
      const message = err?.response?.data?.message || err?.message || "An unexpected error occurred.";
      showError("Failed to add products", message);
    }
  };

  return (
    <PageLayout className="p-0 bg-slate-50 min-h-screen animate-slideInUp animate-once">
      <div className="max-w-[1920px] mx-auto h-[calc(100vh-1rem)] flex flex-col">
        <div className="mb-1">
          <Breadcrumb
            title="Add Products"
            links={[{ text: "Customers Lists", link: "/customerpurchased" }]}
            active="Existing Purchase"
          />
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
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className="login-input w-full pl-9 pr-3 py-2.5 bg-slate-50 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:bg-white transition-all font-medium"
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
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 10-8 0v4M5 9h14l1 12H4L5 9z" />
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
                <div className="flex items-center justify-between text-slate-800">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">Customer Reference</p>
                    <span className="font-bold text-lg">{customerId ? `ID: ${customerId}` : "Existing Customer"}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 font-semibold">Date</p>
                    <p className="text-sm font-bold text-slate-700">{formattedPurchaseDate}</p>
                  </div>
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
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 10-8 0v4M5 9h14l1 12H4L5 9z" />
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
                <div ref={(el) => { if (el && products.length > 0) el.scrollIntoView({ behavior: "smooth" }); }}></div>
              </div>
              <CartSummary
                amountPaid={amountPaid}
                setAmountPaid={setAmountPaid}
                calculatedTotal={calculatedTotal}
                validItemCount={validItemCount}
                errors={errors}
                isSubmitting={isSubmitting}
                onCheckout={handleCheckout}
              />
            </div>
          </div>
        </div>
        <ReceiptModal
          show={showReceipt}
          receiptData={receiptData}
          receiptRef={receiptRef}
          onClose={() => {
            setShowReceipt(false);
            setReceiptData(null);
          }}
          onPrint={handlePrint}
        />
        <ScrollToTopButton />
      </div>
    </PageLayout>
  );
};

export default AddProductsToCustomer;
