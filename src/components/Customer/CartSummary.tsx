import React from "react";
import Button from "../ui/Button";

interface CartSummaryProps {
  amountPaid: string;
  setAmountPaid: (val: string) => void;
  calculatedTotal: number;
  validItemCount: number;
  errors: { amount_paid: string };
  isSubmitting: boolean;
  onCheckout: () => void;
}

const CartSummary: React.FC<CartSummaryProps> = ({
  amountPaid,
  setAmountPaid,
  calculatedTotal,
  validItemCount,
  errors,
  isSubmitting,
  onCheckout,
}) => {
  return (
    <div className="p-4 bg-white border-t border-slate-100 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10">
      <div className="space-y-3">
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">₱</span>
          <input
            type="number"
            value={amountPaid}
            onChange={(event) => setAmountPaid(event.target.value)}
            placeholder="Cash Received"
            className="w-full bg-slate-50 rounded-xl py-3 pl-9 pr-4 text-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
        </div>
        {errors.amount_paid && <p className="text-rose-500 text-xs ml-1 font-medium">{errors.amount_paid}</p>}

        <div
          className={`transition-all duration-300 overflow-hidden ${
            amountPaid && parseFloat(amountPaid) >= calculatedTotal ? "max-h-14 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="flex justify-between items-center bg-emerald-50 border border-emerald-100 rounded-lg px-4 py-2">
            <span className="text-emerald-600 text-xs font-bold uppercase">Change</span>
            <span className="text-emerald-700 font-bold font-mono text-lg">
              ₱{(parseFloat(amountPaid || "0") - calculatedTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <Button
          onClick={onCheckout}
          disabled={isSubmitting}
          variant="primary"
          className="w-full shadow-lg shadow-blue-200 flex justify-between items-center px-6 py-4 h-auto"
        >
          {isSubmitting ? (
            <div className="flex items-center justify-center w-full gap-2">
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span className="font-bold">Processing...</span>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-start">
                <span className="text-lg font-bold leading-none">Add Products</span>
                <span className="text-xs text-blue-100 font-medium">{validItemCount} items</span>
              </div>
              <span className="text-xl font-extrabold">
                ₱{calculatedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default React.memo(CartSummary);
