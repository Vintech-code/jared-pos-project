import React, { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import Swal from "sweetalert2";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Breadcrumb from "../../components/breadcrumbs";
import PageLayout from "../../components/PageLayout";
import ScrollToTopButton from "../../components/ScrollToTopButton";
import Button from "../../components/ui/Button";
import DamagedStatsCards from "../../components/Damaged/DamagedStatsCards";
import DamagedFilters from "../../components/Damaged/DamagedFilters";
import DamagedRecordsTable from "../../components/Damaged/DamagedRecordsTable";
import AddDamagedRecordModal from "../../components/Damaged/AddDamagedRecordModal";
import EditDamagedRecordModal from "../../components/Damaged/EditDamagedRecordModal";
import { DamagedProduct, damagedProductsService } from "../../services/damagedProductsService";
import inventoryService, { Product as InventoryProduct } from "../../services/inventoryService";
import { useDamagedRecordFilters } from "../../hooks/useDamagedRecordFilters";

const DamagedProducts: React.FC = () => {
	const [damagedProducts, setDamagedProducts] = useState<DamagedProduct[]>([]);
	const [inventorySnapshot, setInventorySnapshot] = useState<InventoryProduct[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [isEditModalOpen, setIsEditModalOpen] = useState(false);
	const [editingRecord, setEditingRecord] = useState<DamagedProduct | null>(null);
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedType, setSelectedType] = useState<"all" | "customer" | "admin">("all");
	const [selectedReason, setSelectedReason] = useState("all");
	const [selectedAction, setSelectedAction] = useState("all");

	const fetchDamagedProducts = async () => {
		try {
			setIsLoading(true);
			const [records, inventory] = await Promise.all([
				damagedProductsService.fetchDamagedProducts(),
				inventoryService.fetchProducts(),
			]);
			setDamagedProducts(records);
			setInventorySnapshot(inventory);
		} catch (error: any) {
			console.error("Error loading damaged products:", error);
			toast.error(error?.message || "Failed to load damaged records.");
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		fetchDamagedProducts();
	}, []);

	const { recordsView } = useDamagedRecordFilters({
		records: damagedProducts,
		inventorySnapshot,
		selectedType,
		selectedReason,
		selectedAction,
		searchQuery,
	});

	const totalRecords = useMemo(() => recordsView.length, [recordsView]);
	const totalQuantity = useMemo(
		() => recordsView.reduce((sum, item) => sum + Number(item.record.quantity || 0), 0),
		[recordsView]
	);
	const adminCount = useMemo(() => recordsView.filter((item) => item.isInternal).length, [recordsView]);
	const customerCount = useMemo(() => totalRecords - adminCount, [totalRecords, adminCount]);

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
			setIsLoading(true);
			await damagedProductsService.deleteDamagedProduct(id);
			toast.success("Damaged record deleted.");
			await fetchDamagedProducts();
		} catch (error: any) {
			console.error("Error deleting record:", error);
			toast.error(error?.message || "Failed to delete record.");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<PageLayout className="p-3 sm:p-5 animate-slideInUp">
			<ToastContainer />
			<div className="container-fluid flex flex-col gap-4">
				<div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
					<Breadcrumb
						title="Damaged Products"
						links={[{ text: "Dashboard", link: "/dashboard" }]}
						active="Damage Records"
					/>
					<Button
						variant="primary"
						icon={<Plus className="w-6 h-8" />}
						onClick={() => setIsModalOpen(true)}
						className="shadow-indigo-200"
					>
						Add Record
					</Button>
				</div>

				<DamagedStatsCards
					totalRecords={totalRecords}
					totalQuantity={totalQuantity}
					customerCount={customerCount}
					adminCount={adminCount}
				/>

				<div className="bg-white rounded-xl shadow-sm border border-slate-200">
					<div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
						<div className="text-slate-600 text-lg font-medium">
							<span className="text-indigo-600 font-extrabold mr-2">{totalRecords}</span>
							records found
						</div>
						<DamagedFilters
							searchQuery={searchQuery}
							onSearchChange={setSearchQuery}
							selectedType={selectedType}
							onTypeChange={setSelectedType}
							selectedReason={selectedReason}
							onReasonChange={setSelectedReason}
							selectedAction={selectedAction}
							onActionChange={setSelectedAction}
						/>
					</div>

					<DamagedRecordsTable
						records={recordsView}
						isLoading={isLoading}
						onEdit={handleEdit}
						onDelete={handleDelete}
					/>
				</div>
			</div>

			<AddDamagedRecordModal
				isOpen={isModalOpen}
				onClose={() => setIsModalOpen(false)}
				onSuccess={fetchDamagedProducts}
			/>
			<EditDamagedRecordModal
				isOpen={isEditModalOpen}
				record={editingRecord}
				onClose={handleCloseEditModal}
				onSuccess={fetchDamagedProducts}
			/>
			<ScrollToTopButton />
		</PageLayout>
	);
};

export default DamagedProducts;
