import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import Swal from "sweetalert2";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import ScrollToTopButton from "../../components/ScrollToTopButton";
import Button from "../../components/ui/Button";
import { DamagedProduct, damagedProductsService } from "../../services/damagedProductsService";
import { useDamagedProducts } from "../../hooks/useDamagedProducts";
import { useDamagedRecordFilters } from "../../hooks/useDamagedRecordFilters";
import Pagination from "../../components/Inventory/Pagination";

const DamagedStatsCards = lazy(() => import("../../components/Damaged/DamagedStatsCards"));
const DamagedFilters = lazy(() => import("../../components/Damaged/DamagedFilters"));
const DamagedRecordsTable = lazy(() => import("../../components/Damaged/DamagedRecordsTable"));
const AddDamagedRecordModal = lazy(() => import("../../components/Damaged/AddDamagedRecordModal"));
const EditDamagedRecordModal = lazy(() => import("../../components/Damaged/EditDamagedRecordModal"));

class DamagedErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    console.error("DamagedProducts boundary caught", error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center text-red-600 font-semibold">Something went wrong loading damaged products.</div>
      );
    }
    return this.props.children;
  }
}

const StatsSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
    {[1, 2, 3, 4].map((key) => (
      <div key={key} className="h-28 rounded-xl bg-slate-100 animate-pulse" />
    ))}
  </div>
);

const TableSkeleton = () => (
  <div className="bg-white rounded-xl shadow-sm border border-slate-200">
    <div className="p-4 border-b border-slate-200 flex justify-between items-center">
      <div className="h-5 w-32 bg-slate-100 rounded animate-pulse" />
      <div className="h-8 w-48 bg-slate-100 rounded animate-pulse" />
    </div>
    <div className="p-4 space-y-3">
      {[1, 2, 3, 4, 5].map((key) => (
        <div key={key} className="h-12 bg-slate-100 rounded animate-pulse" />
      ))}
    </div>
  </div>
);

const DamagedProducts: React.FC = () => {
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [isEditModalOpen, setIsEditModalOpen] = useState(false);
	const [editingRecord, setEditingRecord] = useState<DamagedProduct | null>(null);
	const [selectedReason, setSelectedReason] = useState("all");
	const [selectedAction, setSelectedAction] = useState("all");

	const {
		searchQuery,
		selectedType,
		isLoading,
		isRefreshing,
		filteredProducts,
		inventorySnapshot,
		staticMetrics,
		pageSize,
		currentPage,
		setCurrentPage,
		refresh,
		handleSearchChange,
		handleTypeChange,
	} = useDamagedProducts();

	const { recordsView } = useDamagedRecordFilters({
		records: filteredProducts,
		inventorySnapshot,
		selectedType,
		selectedReason,
		selectedAction,
		searchQuery,
	});

	useEffect(() => {
		setCurrentPage(1);
	}, [searchQuery, selectedType, selectedReason, selectedAction, setCurrentPage]);

	const totalPages = useMemo(() => Math.ceil(recordsView.length / pageSize), [recordsView.length, pageSize]);
	const paginatedRecords = useMemo(() => {
		const start = (currentPage - 1) * pageSize;
		return recordsView.slice(start, start + pageSize);
	}, [currentPage, pageSize, recordsView]);

	const dynamicCounts = useMemo(() => {
		const totalRecords = recordsView.length;
		const adminCount = recordsView.filter((item) => item.isInternal).length;
		const customerCount = totalRecords - adminCount;
		const totalQuantity = recordsView.reduce((sum, item) => sum + Number(item.record.quantity || 0), 0);
		return { totalRecords, adminCount, customerCount, totalQuantity };
	}, [recordsView]);

	const handleEdit = (record: DamagedProduct) => {
		setEditingRecord(record);
		setIsEditModalOpen(true);
	};

	const handleCloseEditModal = () => {
		setIsEditModalOpen(false);
		setEditingRecord(null);
	};

	const handleDelete = async (id: string) => {
		const confirmation = await Swal.fire({
			title: "Delete record?",
			text: "This action cannot be undone.",
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#ef4444",
			cancelButtonColor: "#94a3b8",
			confirmButtonText: "Delete",
		});

		if (!confirmation.isConfirmed) return;

		try {
			await damagedProductsService.deleteDamagedProduct(id);
			toast.success("Damaged record deleted.");
			await refresh();
		} catch (error: any) {
			console.error("Error deleting record:", error);
			toast.error(error?.message || "Failed to delete record.");
		}
	};

	return (
		<DamagedErrorBoundary>
			<PageLayout className="p-3 sm:p-5 animate-slideInUp">
				<ToastContainer />
				<div className="container-fluid flex flex-col gap-4">
					<div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
						<Breadcrumb
							title="Damaged Products"
							links={[{ text: "Dashboard", link: "/dashboard" }]}
							active="Damage Records"
						/>
						<div className="flex items-center gap-2">
							<Button
								variant="secondary"
								size="sm"
								onClick={() => refresh()}
								className="flex items-center gap-2"
								title="Refresh damaged records"
							>
								<RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
								Refresh
							</Button>
							<Button
								variant="primary"
								icon={<Plus className="w-6 h-8" />}
								onClick={() => setIsModalOpen(true)}
								className="shadow-indigo-200"
							>
								Add Record
							</Button>
						</div>
					</div>

					<Suspense fallback={<StatsSkeleton />}>
						<DamagedStatsCards
							totalRecords={staticMetrics.totalRecords}
							totalQuantity={staticMetrics.totalDamage}
							customerCount={staticMetrics.customerCount}
							adminCount={staticMetrics.adminCount}
						/>
					</Suspense>

					<div className="bg-white rounded-xl shadow-sm border border-slate-200">
						<div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
							<div className="text-slate-600 text-lg font-medium flex items-center gap-3">
								<span className="text-indigo-600 font-extrabold mr-2">{dynamicCounts.totalRecords}</span>
								records found
								<span className="text-xs text-gray-500">Page {currentPage} of {totalPages || 1}</span>
								<span className="text-xs text-gray-500">Page size {pageSize}</span>
								{isRefreshing && (
									<span className="inline-flex items-center gap-1 text-xs text-blue-600">
										<RefreshCw className="w-3 h-3 animate-spin" /> Updating
									</span>
								)}
							</div>
							<Suspense fallback={<div className="h-10 bg-slate-100 rounded animate-pulse" />}>
								<DamagedFilters
									searchQuery={searchQuery}
									onSearchChange={handleSearchChange}
									selectedType={selectedType}
									onTypeChange={handleTypeChange}
									selectedReason={selectedReason}
									onReasonChange={setSelectedReason}
									selectedAction={selectedAction}
									onActionChange={setSelectedAction}
								/>
							</Suspense>
						</div>

						{isLoading && filteredProducts.length === 0 ? (
							<TableSkeleton />
						) : (
							<Suspense fallback={<TableSkeleton />}>
								<DamagedRecordsTable
									records={paginatedRecords}
									isLoading={isLoading}
									onEdit={handleEdit}
									onDelete={handleDelete}
								/>
							</Suspense>
						)}
					</div>

					<Pagination 
						currentPage={currentPage} 
						totalPages={totalPages} 
						onPageChange={setCurrentPage}
						itemsCount={recordsView.length}
						pageSize={pageSize}
					/>
				</div>

				<Suspense fallback={null}>
					<AddDamagedRecordModal
						isOpen={isModalOpen}
						onClose={() => setIsModalOpen(false)}
						onSuccess={refresh}
					/>
					<EditDamagedRecordModal
						isOpen={isEditModalOpen}
						record={editingRecord}
						onClose={handleCloseEditModal}
						onSuccess={refresh}
					/>
				</Suspense>
				<ScrollToTopButton />
			</PageLayout>
		</DamagedErrorBoundary>
	);
};

export default DamagedProducts;
