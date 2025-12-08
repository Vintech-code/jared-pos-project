import React from 'react';
import { Package, ClipboardList, Users, AlertTriangle } from 'lucide-react';
import statscardBg from '../../assets/statscard.png';

type Props = {
  totalRecords: number;
  totalQuantity: number;
  customerCount: number;
  adminCount: number;
};

const chartHeights = [40, 70, 45, 90, 60, 85, 50];

const DamagedStatsCards: React.FC<Props> = ({ totalRecords, totalQuantity, customerCount, adminCount }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {[{
        title: 'Total Records',
        value: totalRecords,
        caption: 'All damaged entries',
        icon: <Package className="w-6 h-6" />,
        bgClass: 'bg-indigo-500',
      }, {
        title: 'Total Quantity',
        value: totalQuantity,
        caption: 'Items affected',
        icon: <ClipboardList className="w-6 h-6" />,
        bgClass: 'bg-purple-500',
      }, {
        title: 'Customer Issues',
        value: customerCount,
        caption: 'Reported by customers',
        icon: <Users className="w-6 h-6" />,
        bgClass: 'bg-blue-500',
      }, {
        title: 'Internal Issues',
        value: adminCount,
        caption: 'Internal/Admin reports',
        icon: <AlertTriangle className="w-6 h-6" />,
        bgClass: 'bg-amber-500',
      }].map(({ title, value, caption, icon, bgClass }) => (
        <div key={title} className="relative overflow-hidden bg-white rounded-2xl shadow-md p-6 flex flex-col items-start justify-between min-h-[170px] group">
          <div className="absolute inset-0 pointer-events-none">
            <img src={statscardBg} alt="" className="h-full w-full object-cover opacity-50" />
          </div>
          <div className="relative z-10 w-full">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="text-slate-500 text-sm font-medium">{title}</p>
                <h3 className="text-3xl font-bold text-gray-900 mt-1">{value}</h3>
              </div>
              <div className={`p-3 rounded-full text-white ${bgClass}`}>
                {icon}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-gray-500">{caption}</span>
              <div className="flex items-end gap-1 h-10">
                {chartHeights.map((h, i) => (
                  <div key={i} className={`w-1.5 rounded-t-sm ${bgClass}`} style={{ height: `${h}%` }}></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DamagedStatsCards;
