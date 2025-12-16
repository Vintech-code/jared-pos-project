import React, { memo, useMemo, useState } from "react";
import {
    Settings2,
    Archive,
    ArchiveRestore,
    Package,
    Plus,
    Minus,
    Layers,
} from "lucide-react";
import { Product, ProductVariant } from "../../services/inventoryService";
import FilterDropdown from "../FilterDropdown";
import Button from "../ui/Button";

interface LoadingStates {
    receive: Record<string, boolean>;
    deduct: Record<string, boolean>;
    hide: Record<string, boolean>;
    edit: Record<string, boolean>;
    unhide: Record<string, boolean>;
}

interface ProductCardProps {
    item: Product;
    quantities: Record<string, number>;
    refundQuantities: Record<string, number>;
    loadingStates: LoadingStates;
    activeVariant?: ProductVariant;
    onQuantityChange: (productId: string, value: string) => void;
    onRefundQuantityChange: (productId: string, value: string) => void;
    onReceiveProduct: (productId: string) => void;
    onRefundProduct: (productId: string) => void;
    onUpdateProduct: (productId: string) => void;
    onHideProduct: (productId: string) => void;
    onUnhideProduct: (productId: string) => void;
    onImageClick?: (imageUrl: string, productName: string) => void;
    onVariantChange?: (productId: string, variantId: string) => void;
}

const resolveStatusBadge = (hidden: boolean, quantity: number) => {
    if (hidden) {
        return { text: "Archived", classes: "bg-slate-100 text-slate-600 ring-1 ring-slate-200" };
    }
    if (quantity <= 0) {
        return { text: "Out of stock", classes: "bg-slate-900 text-white ring-1 ring-slate-900" };
    }
    if (quantity <= 10) {
        return { text: "Critical Stock", classes: "bg-white text-red-600 ring-1 ring-red-200" };
    }
    if (quantity <= 20) {
        return { text: "Low stock", classes: "bg-white text-amber-500 ring-1 ring-amber-200" };
    }
    return { text: "In stock", classes: "bg-white text-emerald-600 ring-1 ring-emerald-200" };
};

const ProductCard: React.FC<ProductCardProps> = ({
    item,
    quantities,
    refundQuantities,
    loadingStates,
    activeVariant,
    onQuantityChange,
    onRefundQuantityChange,
    onReceiveProduct,
    onRefundProduct,
    onUpdateProduct,
    onHideProduct,
    onUnhideProduct,
    onImageClick,
    onVariantChange,
}) => {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageErrored, setImageErrored] = useState(false);
    const [isImageHovered, setIsImageHovered] = useState(false);

    const currentVariant = useMemo(() => {
        if (!item.hasVariants || item.variants.length === 0) {
            return undefined;
        }

        if (activeVariant) {
            const match = item.variants.find((variant) => variant.id === activeVariant.id);
            if (match) {
                return match;
            }
        }

        return item.variants.find((variant) => variant.isDefault) ?? item.variants[0];
    }, [item, activeVariant]);

    const displayedPrice = currentVariant?.unitPrice ?? item.unitPrice;
    const displayedQuantity = currentVariant?.quantity ?? item.quantity;
    const displayedUnit = currentVariant?.unitLabel ?? item.unitOfMeasurement;
    const stockBadge = resolveStatusBadge(item.hidden, displayedQuantity);
    const displayedSku = (currentVariant?.sku || item.sku || "").toString();

    const variantChoices = item.hasVariants ? item.variants.filter((variant) => !variant.hidden) : [];
    const restockValue = quantities[item.id] ?? "";
    const deductValue = refundQuantities[item.id] ?? "";
    const canInteract = !item.hidden;

    const handleVariantSelect = (variantId: string) => {
        if (!canInteract || !onVariantChange) return;
        onVariantChange(item.id, variantId);
    };

    return (
        <div className={`relative flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm transition-shadow duration-200 hover:shadow-md ${item.hidden ? "opacity-90" : ""}`}>
            
            {/* Top Section: Image & Status */}
            <div
                className="relative h-44 w-full shrink-0 overflow-hidden rounded-t-xl bg-slate-50 border-b border-slate-100"
                onMouseEnter={() => setIsImageHovered(true)}
                onMouseLeave={() => setIsImageHovered(false)}
            >
                {/* Status */}
                <div className="absolute top-3 left-3 z-10">
                    <span className={`px-2.5 py-1 text-[11px] font-semibold rounded-full ${stockBadge.classes}`}>
                        {stockBadge.text}
                    </span>
                </div>

                {/* Hover icon bar (Edit/Archive) */}
                <div
                    className={`pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center transition-all duration-200 ${
                        isImageHovered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                    }`}
                >
                    <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 backdrop-blur px-2 py-1.5 shadow-sm">
                        <button
                            type="button"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            onClick={(e) => {
                                e.stopPropagation();
                                onUpdateProduct(item.id);
                            }}
                            disabled={!canInteract || loadingStates.edit[item.id]}
                            title="Edit"
                        >
                            <Settings2 className="h-4 w-4" />
                        </button>

                        <button
                            type="button"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (item.hidden) onUnhideProduct(item.id);
                                else onHideProduct(item.id);
                            }}
                            disabled={item.hidden ? loadingStates.unhide[item.id] : loadingStates.hide[item.id]}
                            title={item.hidden ? "Restore" : "Archive"}
                        >
                            {item.hidden ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                        </button>
                    </div>
                </div>

                {item.imageUrl && !imageErrored ? (
                    <>
                        <button
                            type="button"
                            className="absolute inset-0"
                            onClick={() => {
                                if (!onImageClick) return;
                                onImageClick(item.imageUrl as string, item.name);
                            }}
                            aria-label={onImageClick ? `View image for ${item.name}` : undefined}
                            disabled={!onImageClick}
                        >
                            <img
                                src={item.imageUrl}
                                alt={item.name}
                                className={`h-full w-full object-contain p-4 transition-all duration-500 ${imageLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95"}`}
                                onLoad={() => setImageLoaded(true)}
                                onError={() => setImageErrored(true)}
                            />
                        </button>
                    </>
                ) : (
                    <div className="flex h-full flex-col items-center justify-center text-slate-300">
                        <Package className="h-10 w-10 mb-2 opacity-50" />
                        <span className="text-xs font-medium">No Preview</span>
                    </div>
                )}
            </div>

            {/* Middle Section: Details */}
            <div className="flex flex-col flex-1 p-4 pb-2">
                <div className="flex justify-between items-start gap-3 mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {item.category || "General"}
                    </span>
                </div>

                <h3 className="text-lg font-extrabold text-slate-900 leading-snug line-clamp-2" title={item.name}>
                    {item.name}
                </h3>

                {(displayedSku || displayedUnit) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
                        {displayedSku && (
                            <span className="font-medium">SKU: <span className="font-semibold text-slate-700">{displayedSku}</span></span>
                        )}
                        {displayedUnit && (
                            <span className="font-medium">Unit: <span className="font-semibold text-slate-700">{displayedUnit}</span></span>
                        )}
                    </div>
                )}

                <div className="mt-3 grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                    <div className="rounded-lg bg-slate-50 px-3 py-2">
                        <div className="text-[11px] font-semibold text-slate-500">Price</div>
                        <div className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900">
                            ₱{displayedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                    </div>
                    <div className="rounded-lg bg-slate-50 px-3 py-2">
                        <div className="text-[11px] font-semibold text-slate-500">On hand</div>
                        <div className="mt-0.5 flex items-baseline gap-2">
                            <span className="text-lg font-bold font-mono tabular-nums text-slate-900">{displayedQuantity}</span>
                            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{displayedUnit}</span>
                        </div>
                    </div>
                </div>

                {/* Variant Selector */}
                {item.hasVariants && variantChoices.length > 0 && (
                    <div className="mb-4">
                        <div className="flex items-center gap-1.5 mb-1.5">
                            <Layers className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-xs font-semibold text-slate-600">Variant</span>
                        </div>
                        <FilterDropdown
                            value={currentVariant?.id || ""}
                            onChange={(val) => handleVariantSelect(val)}
                            options={variantChoices.map((variant) => ({
                                value: variant.id,
                                label: `${variant.unitLabel} • ₱${variant.unitPrice.toFixed(2)}`
                            }))}
                            className="w-full"
                            minWidth="w-full"
                        />
                    </div>
                )}

                {/* Quick Actions - Input Groups */}
                <div className="grid grid-cols-2 gap-3 mt-auto">
                    {/* Restock Group */}
                    <div>
                        <div className="mb-1 text-[11px] font-semibold text-slate-600">Restock</div>
                        <div className="flex items-stretch rounded-lg shadow-sm">
                        <input
                            type="number"
                            min="0"
                            placeholder="0"
                            value={restockValue}
                            onChange={(e) => onQuantityChange(item.id, e.target.value)}
                            disabled={!canInteract || loadingStates.receive[item.id]}
                            className="w-full min-w-0 px-2 py-2 text-sm text-center font-semibold border border-r-0 border-slate-200 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:z-10 disabled:bg-slate-50"
                        />
                        <Button
                            type="button"
                            onClick={() => onReceiveProduct(item.id)}
                            disabled={!canInteract || loadingStates.receive[item.id] || !restockValue}
                            variant="primary"
                            size="sm"
                            className={`rounded-l-none rounded-r-lg !px-2 ${loadingStates.receive[item.id] ? 'w-10' : ''}`}
                            title="Restock"
                        >
                            {loadingStates.receive[item.id] ? (
                                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            ) : (
                                <Plus className="w-4 h-4" />
                            )}
                        </Button>
                        </div>
                    </div>

                    {/* Deduct Group */}
                    <div>
                        <div className="mb-1 text-[11px] font-semibold text-slate-600">Deduct</div>
                        <div className="flex items-stretch rounded-lg shadow-sm">
                        <input
                            type="number"
                            min="0"
                            max={displayedQuantity}
                            placeholder="0"
                            value={deductValue}
                            onChange={(e) => {
                                const val = parseInt(e.target.value);
                                if (val > displayedQuantity) {
                                    onRefundQuantityChange(item.id, displayedQuantity.toString());
                                } else {
                                    onRefundQuantityChange(item.id, e.target.value);
                                }
                            }}
                            disabled={!canInteract || loadingStates.deduct[item.id]}
                            className="w-full min-w-0 px-2 py-2 text-sm text-center font-semibold border border-r-0 border-slate-200 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:z-10 disabled:bg-slate-50"
                        />
                        <Button
                            type="button"
                            onClick={() => onRefundProduct(item.id)}
                            disabled={!canInteract || loadingStates.deduct[item.id] || !deductValue}
                            variant="secondary"
                            size="sm"
                            className={`rounded-l-none rounded-r-lg !px-2 ${loadingStates.deduct[item.id] ? 'w-10' : ''}`}
                            title="Deduct"
                        >
                            {loadingStates.deduct[item.id] ? (
                                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            ) : (
                                <Minus className="w-4 h-4" />
                            )}
                        </Button>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default memo(ProductCard);