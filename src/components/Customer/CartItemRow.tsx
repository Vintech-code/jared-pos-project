import React from "react";
import Button from "../ui/Button";
import { ProductEntry } from "../../hooks/useAddProductsToCustomer";
import { ProductOption } from "../../services/customerService";

interface CartItemRowProps {
  product: ProductEntry;
  index: number;
  allProducts: ProductOption[];
  getVariantDetails: (productId: string, variantId?: string) => { price: number; stock: number; unit: string };
  getVariantOptions: (category: string, productId: string) => Array<{ value: string; label: string; unit: string; quantity: number }>;
  handleProductChange: (idx: number, field: keyof ProductEntry, value: string) => void;
  removeProductRow: (idx: number) => void;
}

const CartItemRow: React.FC<CartItemRowProps> = ({
  product,
  index,
  allProducts,
  getVariantDetails,
  getVariantOptions,
  handleProductChange,
  removeProductRow,
}) => {
  const { price, stock } = getVariantDetails(product.productId, product.variantId);
  const unitOptions = getVariantOptions(product.category, product.productId);
  const productOption = allProducts.find((p) => p.value === product.productId);
  const variantLabel = unitOptions.find((unit) => unit.value === product.variantId)?.label || "Standard";

  return (
    <div className="group px-4 py-4 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
          {productOption?.imageUrl ? (
            <img src={productOption.imageUrl} alt={product.productName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-xs font-bold text-slate-400">
              {product.productName?.substring(0, 2).toUpperCase()}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-slate-800 text-sm leading-tight mb-1">{product.productName}</h4>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{variantLabel}</span>
            {stock <= 10 && <span className="text-[10px] text-rose-600 font-bold">{stock} left</span>}
          </div>
        </div>

        <div className="w-20 shrink-0">
          <input
            type="number"
            value={product.quantity}
            onChange={(event) => {
              const val = parseInt(event.target.value);
              if (val > stock) {
                handleProductChange(index, "quantity", stock.toString());
              } else {
                handleProductChange(index, "quantity", event.target.value);
              }
            }}
            className="w-full bg-slate-50 rounded-lg px-2 py-1.5 text-center font-bold text-sm text-slate-700 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            min="1"
            max={stock}
          />
        </div>

        <div className="text-right shrink-0 min-w-[80px]">
          <div className="font-bold text-slate-800 text-sm">₱{price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>

        <Button
          onClick={() => removeProductRow(index)}
          variant="ghost"
          size="sm"
          className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 !p-2 shrink-0"
          title="Remove"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </Button>
      </div>
    </div>
  );
};

export default React.memo(CartItemRow);
