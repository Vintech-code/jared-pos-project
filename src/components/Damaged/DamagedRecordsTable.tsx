import React, { memo } from 'react';
import { Package, User, Edit, Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import { DamagedProduct } from '../../services/damagedProductsService';
import { DamagedRecordView } from '../../hooks/useDamagedRecordFilters';

type Props = {
  records: DamagedRecordView[];
  isLoading: boolean;
  onEdit: (record: DamagedProduct) => void;
  onDelete: (id: string) => void;
};

const EmptyState = ({ message }: { message: string }) => (
  <tr>
    <td colSpan={9} className="px-6 py-12 text-center text-slate-500">
      {message}
    </td>
  </tr>
);

const DamagedRecordsTable: React.FC<Props> = ({ records, isLoading, onEdit, onDelete }) => {
  return (
    <div className="overflow-x-auto rounded-b-xl">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 divide-x divide-slate-200">
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Product Name</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Reason</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Resolution</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Price</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Qty</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Visibility</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Customers & Admin</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Date & Time</th>
            <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-center">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {isLoading ? (
            <EmptyState message="Loading records..." />
          ) : records.length === 0 ? (
            <EmptyState message="No records found matching your criteria." />
          ) : (
            records.map(({ record, variantLabel, productImage, formattedDate, isInternal, actionLabel, actionBadge, unitPrice }) => {
              const displayPrice = Number(unitPrice || 0);
              return (
                <tr key={record.id} className="hover:bg-slate-50 transition-colors group divide-x divide-slate-200">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden">
                        {productImage ? (
                          <img src={productImage} alt={record.product_name} className="w-full h-full object-cover" />
                        ) : (
                          <Package size={20} className="text-slate-400" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{record.product_name}</p>
                        <p className="text-xs text-slate-500">{variantLabel}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-slate-700">{record.reason}</p>
                  </td>
                  <td className="px-6 py-4">
                    {actionLabel && actionLabel !== '—' ? (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${actionBadge}`}>
                        {actionLabel}
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-slate-700">₱{displayPrice.toLocaleString()}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-slate-700">{record.quantity}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium ${
                        isInternal ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {isInternal ? 'Internal' : 'Customer'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {isInternal ? (
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center">
                          <User size={12} className="text-slate-500" />
                        </div>
                        <span className="text-sm font-medium text-slate-700">Admin</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center">
                          <User size={12} className="text-indigo-600" />
                        </div>
                        <span className="text-sm font-medium text-slate-700">{record.customer_name}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-500">{formattedDate}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button onClick={() => onEdit(record)} variant="tertiary" size="sm" className="!p-2" title="Edit">
                        <Edit size={16} />
                      </Button>
                      {record.id && (
                        <Button
                          onClick={() => onDelete(record.id as string)}
                          variant="danger"
                          size="sm"
                          className="!p-2 border-transparent"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};

export default memo(DamagedRecordsTable);
