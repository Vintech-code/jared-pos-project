import React from 'react';
import { Package, AlertTriangle, TrendingDown, DollarSign } from 'lucide-react';
import statscardBg from '../../assets/statscard.png';

interface StatsCardsProps {
  totalProducts: number;
  outOfStock: number;
  lowStock: number;
  totalValue: number;
}

const StatsCards: React.FC<StatsCardsProps> = ({
  totalProducts,
  outOfStock,
  lowStock,
  totalValue,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Total Stock Value Card */}
      <div className="relative overflow-hidden bg-white rounded-2xl shadow-md p-6 flex flex-col items-start justify-between min-h-[170px] group">
        <div className="absolute inset-0 pointer-events-none">
          <img src={statscardBg} alt="" className="h-full w-full object-cover opacity-50" />
        </div>
        <div className="relative z-10 w-full">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-slate-500 text-sm font-medium">Total Value</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-1">
                ₱{totalValue.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
            </div>
            <div className="p-3 rounded-full bg-blue-500 text-white">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-semibold">Live</span>
              <span className="text-sm text-gray-500">Current inventory valuation</span>
            </div>
            <div className="flex items-end gap-1 h-10">
              {[40, 70, 45, 90, 60, 85, 50].map((h, i) => (
                <div key={i} className="w-1.5 rounded-t-sm bg-blue-500" style={{ height: `${h}%` }}></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Total Products Card */}
      <div className="relative overflow-hidden bg-white rounded-2xl shadow-md p-6 flex flex-col items-start justify-between min-h-[170px] group">
        <div className="absolute inset-0 pointer-events-none">
          <img src={statscardBg} alt="" className="h-full w-full object-cover opacity-50" />
        </div>
        <div className="relative z-10 w-full">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-slate-500 text-sm font-medium">Total Products</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-1">{totalProducts}</h3>
            </div>
            <div className="p-3 rounded-full bg-indigo-500 text-white">
              <Package className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full text-xs font-semibold">Active</span>
              <span className="text-sm text-gray-500">Items in catalog</span>
            </div>
            <div className="flex items-end gap-1 h-10">
              {[40, 70, 45, 90, 60, 85, 50].map((h, i) => (
                <div key={i} className="w-1.5 rounded-t-sm bg-indigo-500" style={{ height: `${h}%` }}></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Out of Stock Card */}
      <div className="relative overflow-hidden bg-white rounded-2xl shadow-md p-6 flex flex-col items-start justify-between min-h-[170px] group">
        <div className="absolute inset-0 pointer-events-none">
          <img src={statscardBg} alt="" className="h-full w-full object-cover opacity-50" />
        </div>
        <div className="relative z-10 w-full">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-slate-500 text-sm font-medium">Out of Stock</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-1">{outOfStock}</h3>
            </div>
            <div className="p-3 rounded-full bg-rose-500 text-white">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {outOfStock > 0 ? (
                <span className="bg-rose-100 text-rose-700 px-2 py-1 rounded-full text-xs font-semibold">Action Needed</span>
              ) : (
                <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full text-xs font-semibold">Good</span>
              )}
              <span className="text-sm text-gray-500">Items with 0 quantity</span>
            </div>
            <div className="flex items-end gap-1 h-10">
              {[40, 70, 45, 90, 60, 85, 50].map((h, i) => (
                <div key={i} className="w-1.5 rounded-t-sm bg-rose-500" style={{ height: `${h}%` }}></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock Items Card */}
      <div className="relative overflow-hidden bg-white rounded-2xl shadow-md p-6 flex flex-col items-start justify-between min-h-[170px] group">
        <div className="absolute inset-0 pointer-events-none">
          <img src={statscardBg} alt="" className="h-full w-full object-cover opacity-50" />
        </div>
        <div className="relative z-10 w-full">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-slate-500 text-sm font-medium">Low Stock</p>
              <h3 className="text-3xl font-bold text-gray-900 mt-1">{lowStock}</h3>
            </div>
            <div className="p-3 rounded-full bg-orange-500 text-white">
              <TrendingDown className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {lowStock > 0 ? (
                <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-full text-xs font-semibold">Warning</span>
              ) : (
                <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full text-xs font-semibold">Optimal</span>
              )}
              <span className="text-sm text-gray-500">Items below threshold</span>
            </div>
            <div className="flex items-end gap-1 h-10">
              {[40, 70, 45, 90, 60, 85, 50].map((h, i) => (
                <div key={i} className="w-1.5 rounded-t-sm bg-orange-500" style={{ height: `${h}%` }}></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsCards;
