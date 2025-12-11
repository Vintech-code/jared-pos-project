import React from 'react';
import { DamagedProduct } from '../../services/reportsService';
import { Package } from 'lucide-react';

interface DamagedReportProps {
  data: DamagedProduct[];
  totalDamaged: number;
  aggregatedDamaged: DamagedProduct[];
  groupedDamaged: Array<{
    customerName: string;
    products: DamagedProduct[];
    totalQuantity: number;
  }>;
}

const DamagedReport: React.FC<DamagedReportProps> = ({ 
  data, 
  totalDamaged, 
  aggregatedDamaged, 
  groupedDamaged 
}) => {
  return (
    <>
      <div className="mb-4 grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="report-card card-danger glow-danger text-center">
          <h4>Total Damaged Items</h4>
          <p>{totalDamaged}</p>
        </div>
        <div className="report-card card-warning text-center">
          <h4>Total Records</h4>
          <p>{data.length}</p>
        </div>
        <div className="report-card card-accent glow-accent text-center">
          <h4>Affected Customers</h4>
          <p>{new Set(data.map(item => item.customer_name)).size}</p>
        </div>
      </div>

      {/* Damaged Items Summary Table */}
      <div className="mb-6">
        <h2 className="font-semibold text-lg mb-2 text-slate-900">Damaged Items Summary</h2>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto rounded-b-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 divide-x divide-slate-200">
                  <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Product</th>
                  <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Unit</th>
                  <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Quantity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {aggregatedDamaged.map((item, index) => (
                  <tr key={index} className="hover:bg-slate-50 transition-colors group divide-x divide-slate-200">
                    <td className="px-6 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                          <Package size={20} className="text-slate-200" />
                        </div>
                        <p className="text-sm font-medium text-slate-900">{item.product_name}</p>
                      </div>
                    </td>
                    <td className="px-6 py-2 text-sm text-slate-700">{item.unit_of_measurement}</td>
                    <td className="px-6 py-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                        {item.quantity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detailed Records by Customer */}
      <div>
        <h2 className="font-semibold text-lg mb-2 text-slate-900">Detailed Records</h2>
        <div className="space-y-2">
          {groupedDamaged.map((group, groupIndex) => (
            <div key={groupIndex} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-2 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <h5 className="font-semibold text-slate-900">{group.customerName}</h5>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
                  {group.totalQuantity} items
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 divide-x divide-slate-200">
                      <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Quantity</th>
                      <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Unit</th>
                      <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Reason</th>
                      <th className="px-6 py-2 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {group.products.map((item, itemIndex) => (
                      <tr key={itemIndex} className="hover:bg-slate-50 transition-colors group divide-x divide-slate-200">
                        <td className="px-6 py-2">
                          <div className="flex items-center gap-2">
                            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                              <Package size={20} className="text-slate-200" />
                            </div>
                            <p className="text-sm font-medium text-slate-900">{item.product_name}</p>
                          </div>
                        </td>
                        <td className="px-6 py-2 text-sm font-medium text-slate-700">{item.quantity}</td>
                        <td className="px-6 py-2 text-sm text-slate-700">{item.unit_of_measurement}</td>
                        <td className="px-6 py-2 text-sm text-slate-700">{item.reason || "—"}</td>
                        <td className="px-6 py-2 text-sm text-slate-500">{item.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export default DamagedReport;
