import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUserPlus, FiSearch, FiFilter, FiRefreshCw } from "react-icons/fi";
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import { useCustomerList } from "../../hooks/useCustomerList";
import ScrollToTopButton from "../../components/ScrollToTopButton";
import Button from "../../components/ui/Button";
import FilterDropdown from "../../components/FilterDropdown";

const ReceiptModal = lazy(() => import("../../components/Customer/ReceiptModal"));
const CustomerTable = lazy(() => import("../../components/Customer/CustomerTable"));
const CustomerDetailsView = lazy(() => import("../../components/Customer/CustomerDetailsView"));

class CustomerErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    console.error("CustomerList boundary caught", error);
  }
  render() {
    if (this.state.hasError) {
      return <div className="p-6 text-center text-red-600 font-semibold">Something went wrong loading customers.</div>;
    }
    return this.props.children;
  }
}

const TableSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
    <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
      <div className="h-6 w-48 bg-slate-100 rounded animate-pulse" />
      <div className="h-10 w-40 bg-slate-100 rounded animate-pulse" />
    </div>
    <div className="p-5 space-y-3">
      {[1,2,3,4,5].map((key) => <div key={key} className="h-12 bg-slate-100 rounded animate-pulse" />)}
    </div>
  </div>
);

const CustomerPurchased: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const {
    receiptRef,
    customers,
    inventoryItems,
    selectedCustomer,
    viewMode,
    newlyAddedProducts,
    showReceipt,
    setShowReceipt,
    receiptData,
    isProcessing,
    isLoading,
    isRefreshing,
    staticMetrics,
    currentPage,
    pageSize,
    setCurrentPage,
    handleBackToList,
    handlePrintReceipt,
    handleViewCustomer,
    handlePrint,
    refresh,
  } = useCustomerList();

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortBy, setCurrentPage]);

  const filteredCustomers = useMemo(() => {
    const term = searchTerm.toLowerCase();
    const sorted = customers
      .filter((customer) =>
        customer.name.toLowerCase().includes(term) ||
        (customer.phone && customer.phone.includes(searchTerm))
      )
      .sort((a, b) => {
        if (sortBy === "name-asc") return a.name.localeCompare(b.name);
        if (sortBy === "name-desc") return b.name.localeCompare(a.name);
        if (sortBy === "newest") return String(b.id || "").localeCompare(String(a.id || ""), undefined, { numeric: true });
        if (sortBy === "oldest") return String(a.id || "").localeCompare(String(b.id || ""), undefined, { numeric: true });
        return 0;
      });
    return sorted;
  }, [customers, searchTerm, sortBy]);

  const totalPages = useMemo(() => Math.ceil(filteredCustomers.length / pageSize), [filteredCustomers.length, pageSize]);
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [currentPage, filteredCustomers, pageSize]);

  return (
    <CustomerErrorBoundary>
      <PageLayout className="p-0 bg-slate-50 min-h-screen animate-slideInUp animate-once"> 
        <div className="max-w-[1920px] mx-auto p-4 sm:p-6 lg:p-8">
          {viewMode === "list" ? (
            <>
              <div className="mb-6">
                <Breadcrumb
                  title="Customer Lists"
                  links={[{ text: "Dashboard", link: "/dashboard" }]}
                  active="Customer Lists"
                />
              </div>

              {/* Customer Table Card */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col lg:flex-row justify-between items-center gap-4">
                  {/* Title Section */}
                  <div className="flex items-center gap-3 w-full lg:w-auto">
                    <div className="p-2 bg-white rounded-lg shadow-sm text-blue-600">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div>
                      <h1 className="text-xl font-bold text-slate-800">Customer Records</h1>
                      <p className="text-slate-500 text-xs font-medium">Manage purchase history and customer details</p>
                      <p className="text-xs text-slate-400">Static: {staticMetrics.totalCustomers} customers • {staticMetrics.totalPurchasedItems} items • {staticMetrics.categoryCount} categories</p>
                    </div>
                  </div>

                  {/* Actions & Filters */}
                  <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                    {/* Search Filter */}
                    <div className="relative w-full sm:w-64 group">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FiSearch className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                      </div>
                      <input 
                        type="text" 
                        placeholder="Search customers..." 
                        className="login-input pl-10 pr-4 py-2.5 w-full bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-300 transition-all shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>

                    {/* Sort Filter */}
                    <FilterDropdown
                      value={sortBy}
                      onChange={setSortBy}
                      options={[
                        { value: "newest", label: "Newest First" },
                        { value: "oldest", label: "Oldest First" },
                        { value: "name-asc", label: "Name (A-Z)" },
                        { value: "name-desc", label: "Name (Z-A)" },
                      ]}
                      icon={<FiFilter className="text-slate-400" />}
                    />

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => refresh()}
                      className="w-full sm:w-auto flex items-center gap-2"
                      title="Refresh customers"
                    >
                      <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
                      Refresh
                    </Button>

                    <Link to="/customerpurchased/addcustomer" className="w-full sm:w-auto">
                      <Button 
                        variant="primary" 
                        className="w-full sm:w-auto shadow-blue-200"
                        icon={<FiUserPlus className="text-lg w-6 h-8" />}
                      >
                        New Customer
                      </Button>
                    </Link>
                  </div>
                </div>
                <div className="p-0">
                  {isLoading && customers.length === 0 ? (
                    <TableSkeleton />
                  ) : (
                    <Suspense fallback={<TableSkeleton />}>
                      <CustomerTable
                        customers={paginatedCustomers}
                        onViewCustomer={handleViewCustomer}
                        onAddProducts={(customer) => navigate('/customerpurchased/addproducts', { state: { customerId: customer.id } })}
                      />
                    </Suspense>
                  )}
                </div>

                {/* Pagination */}
                <div className="flex justify-between items-center px-5 py-4 border-t border-slate-100 bg-slate-50 text-sm text-slate-600">
                  <div>Page {currentPage} of {totalPages || 1} • Page size {pageSize}</div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                      Prev
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <Suspense fallback={<div className="bg-white rounded-2xl p-8 shadow-sm">Loading details...</div>}>
              <CustomerDetailsView
                customer={selectedCustomer!}
                inventoryItems={inventoryItems}
                newlyAddedProducts={newlyAddedProducts}
                onBack={handleBackToList}
                onPrintReceipt={handlePrintReceipt}
                onAddProduct={() => navigate('/customerpurchased/addproducts', { state: { customerId: selectedCustomer?.id } })}
              />
            </Suspense>
          )}
        </div>

        {/* Receipt Modal */}
        <Suspense fallback={null}>
          <ReceiptModal
            show={showReceipt}
            receiptData={receiptData}
            receiptRef={receiptRef}
            onClose={() => setShowReceipt(false)}
            onPrint={handlePrint}
          />
        </Suspense>

        {/* Processing Overlay */}
        {isProcessing && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
            <div className="bg-white rounded-2xl p-8 shadow-2xl flex flex-col items-center gap-4">
              <div className="inline-block h-16 w-16 animate-spin rounded-full border-8 border-solid border-construction border-r-transparent"></div>
              <p className="text-xl font-semibold text-construction-dark">Processing...</p>
              <p className="text-sm text-neutral-600">Please wait while we save your data</p>
            </div>
          </div>
        )}
        <ScrollToTopButton />
    </PageLayout>
    </CustomerErrorBoundary>
  );
};

export default CustomerPurchased;
