import React from 'react';
import { ReportData } from '../../services/reportsService';

interface InventoryReportProps {
  data: ReportData[];
  inventoryValue: number;
  stockStatusCounts: {
    in: number;
    low: number;
    critical: number;
    out: number;
  };
}

const InventoryReport: React.FC<InventoryReportProps> = ({ 
  data, 
  inventoryValue, 
  stockStatusCounts 
}) => {
  return (
    <>
      <div className="mb-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="report-card card-gradient-blue glow-info text-center">
          <h4>Total Inventory Value</h4>
          <p>₱{inventoryValue.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
        </div>
        <div className="report-card card-success glow-success text-center">
          <h4>In Stock Items</h4>
          <p>{stockStatusCounts.in}</p>
        </div>
        <div className="report-card card-warning text-center">
          <h4>Low Stock Items</h4>
          <p>{stockStatusCounts.low}</p>
        </div>
        <div className="report-card card-danger glow-danger text-center">
          <h4>Critical/Out of Stock</h4>
          <p>{stockStatusCounts.critical + stockStatusCounts.out}</p>
        </div>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto rounded-b-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 divide-x divide-slate-200">
                <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Product Name</th>
                <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Unit</th>
                <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Unit Price</th>
                <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Total Value</th>
                <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.length > 0 ? (
                data.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors group divide-x divide-slate-200">
                    <td className="px-6 py-2 text-sm font-medium text-slate-900">{item.name}</td>
                    <td className="px-6 py-2 text-sm text-slate-700">{item.category || "N/A"}</td>
                    <td className="px-6 py-2 text-sm text-slate-700">{item.quantity}</td>
                    <td className="px-6 py-2 text-sm text-slate-700">{item.unitOfMeasurement}</td>
                    <td className="px-6 py-2 text-sm text-slate-700">₱{Number(item.unitPrice).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="px-6 py-2 text-sm font-medium text-slate-700">₱{Number(item.quantity * item.unitPrice).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="px-6 py-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        item.quantity === 0
                          ? "bg-slate-100 text-slate-700"
                          : item.quantity < 10
                          ? "bg-rose-100 text-rose-700"
                          : item.quantity < 50
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}>
                        {item.quantity === 0
                          ? "Out of Stock"
                          : item.quantity < 10
                          ? "Critical"
                          : item.quantity < 50
                          ? "Low Stock"
                          : "In Stock"}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    No inventory data found matching your criteria
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default InventoryReport;
