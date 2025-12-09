import React, { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import { ProductOption } from "../../services/customerService";

const getStockTheme = (stock: number) => {
  if (stock <= 0) {
    return {
      card: "bg-gradient-to-br from-slate-200 to-white border-slate-200",
      badge: "bg-slate-900 text-white",
      price: "text-slate-900",
      hoverBorder: "group-hover:border-slate-400",
      shadow: "group-hover:shadow-slate-300/50",
    };
  }
  if (stock <= 10) {
    return {
      card: "bg-gradient-to-br from-red-200 to-white border-red-200",
      badge: "bg-white text-red-600 ring-1 ring-red-200",
      price: "text-red-600",
      hoverBorder: "group-hover:border-red-400",
      shadow: "group-hover:shadow-red-300/50",
    };
  }
  if (stock <= 20) {
    return {
      card: "bg-gradient-to-br from-amber-200 to-white border-amber-200",
      badge: "bg-white text-amber-500 ring-1 ring-amber-200",
      price: "text-amber-600",
      hoverBorder: "group-hover:border-amber-400",
      shadow: "group-hover:shadow-amber-300/50",
    };
  }
  return {
    card: "bg-gradient-to-br from-emerald-200 to-white border-emerald-200",
    badge: "bg-white text-emerald-600 ring-1 ring-emerald-200",
    price: "text-emerald-600",
    hoverBorder: "group-hover:border-emerald-400",
    shadow: "group-hover:shadow-emerald-300/50",
  };
};

interface ProductCardProps {
  item: ProductOption;
  gridSelectedVariants: Record<string, string>;
  setGridSelectedVariants: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  handleCardClick: (item: ProductOption, variantId: string) => void;
  getVariantDetails: (productId: string, variantId?: string) => { price: number; stock: number; unit: string };
  getStockStatus: (stock: number) => { label: string; badgeClass: string; isDisabled: boolean };
}

const ProductCard: React.FC<ProductCardProps> = ({
  item,
  gridSelectedVariants,
  setGridSelectedVariants,
  handleCardClick,
  getVariantDetails,
  getStockStatus,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedVariantId =
    gridSelectedVariants[item.value] || item.variants.find((variant) => variant.isDefault)?.id || item.variants[0]?.id;
  const { price, stock, unit: unitLabel } = getVariantDetails(item.value, selectedVariantId);
  const status = getStockStatus(stock);
  const isDisabled = item.isDisabled;
  const categoryTheme = getStockTheme(stock);
  const selectedVariant = item.variants.find((variant) => variant.id === selectedVariantId);

  return (
    <div
      onClick={() => !isDisabled && selectedVariantId && handleCardClick(item, selectedVariantId)}
      className={`group ${categoryTheme.card} rounded-2xl border shadow-sm hover:shadow-2xl hover:-translate-y-2 ${categoryTheme.hoverBorder} ${categoryTheme.shadow} transition-all duration-300 ease-out flex flex-col h-[300px] relative text-left ${isDisabled ? "opacity-60 grayscale cursor-not-allowed" : "cursor-pointer active:scale-[0.97] active:ring-4 active:ring-blue-500/10"}`}
    >
      <div className="h-36 w-full bg-white/40 relative rounded-t-2xl overflow-hidden flex items-center justify-center shrink-0 backdrop-blur-sm">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.label}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 mix-blend-multiply"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className={`absolute inset-0 opacity-20 ${categoryTheme.badge.replace("text-", "bg-")}`}></div>
            <span className={`text-4xl font-black opacity-30 uppercase ${categoryTheme.price}`}>
              {item.label.substring(0, 2)}
            </span>
          </div>
        )}
        <div
          className={`absolute top-3 right-3 px-3 py-1 text-[11px] font-bold uppercase tracking-wide rounded-lg shadow-sm backdrop-blur-md ${status.badgeClass}`}
        >
          {stock} {unitLabel}
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1 bg-white/60 backdrop-blur-sm rounded-b-2xl relative">
        <div className="min-h-0 mb-2">
          <h3 className="text-base font-bold text-slate-800 leading-tight line-clamp-2 mb-1 group-hover:text-blue-700 transition-colors">
            {item.label}
          </h3>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider opacity-80">{item.category}</p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2">
          <div className={`font-extrabold text-2xl leading-none tracking-tight ${categoryTheme.price}`}>
            {price > 0 ? `₱${price.toLocaleString()}` : "-"}
          </div>

          {item.variants.length > 1 && (
            <div className="relative" ref={dropdownRef} onClick={(event) => event.stopPropagation()}>
              <Button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                variant="secondary"
                size="sm"
                className={`flex items-center gap-2 hover:border-blue-400 text-xs font-bold py-2 px-3 shadow-sm hover:shadow-md ${isDropdownOpen ? "ring-2 ring-blue-100 border-blue-500" : ""}`}
              >
                <span>{selectedVariant?.unit}</span>
                <svg
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-300 ${isDropdownOpen ? "rotate-180 text-blue-500" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </Button>

              <div
                className={`absolute bottom-full right-0 mb-2 w-40 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-20 origin-bottom-right transition-all duration-200 ${isDropdownOpen ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 translate-y-2 pointer-events-none"}`}
              >
                <div className="max-h-48 overflow-y-auto custom-scrollbar p-1.5">
                  {item.variants.map((variant) => (
                    <div
                      key={variant.id}
                      onClick={() => {
                        setGridSelectedVariants((prev) => ({ ...prev, [item.value]: variant.id }));
                        setIsDropdownOpen(false);
                      }}
                      className={`px-3 py-2.5 rounded-lg text-xs font-bold cursor-pointer transition-colors flex justify-between items-center mb-1 last:mb-0 ${selectedVariantId === variant.id ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}
                    >
                      <span>{variant.unit}</span>
                      {selectedVariantId === variant.id && (
                        <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default React.memo(ProductCard);
