import React from 'react';
import { Search, Filter } from 'lucide-react';
import FilterDropdown from '../FilterDropdown';

type Props = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedType: 'all' | 'customer' | 'admin';
  onTypeChange: (val: 'all' | 'customer' | 'admin') => void;
  selectedReason: string;
  onReasonChange: (val: string) => void;
  selectedAction: string;
  onActionChange: (val: string) => void;
};

const DamagedFilters: React.FC<Props> = ({
  searchQuery,
  onSearchChange,
  selectedType,
  onTypeChange,
  selectedReason,
  onReasonChange,
  selectedAction,
  onActionChange,
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-4">
      <div className="relative w-full md:w-96">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          placeholder="Search product, SKU, or customer..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="login-input w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <FilterDropdown
          value={selectedType}
          onChange={(val) => onTypeChange(val as 'all' | 'customer' | 'admin')}
          options={[
            { value: 'all', label: 'All Types' },
            { value: 'customer', label: 'Customer' },
            { value: 'admin', label: 'Internal' },
          ]}
          icon={<Filter size={16} className="text-slate-400" />}
          minWidth="w-40"
        />

        <FilterDropdown
          value={selectedReason}
          onChange={onReasonChange}
          options={[
            { value: 'all', label: 'All Reasons' },
            { value: 'Damaged from Delivery', label: 'Damaged from Delivery' },
            { value: 'Defective Product', label: 'Defective Product' },
            { value: 'Wrong Item', label: 'Wrong Item' },
            { value: 'Near Expiration', label: 'Near Expiration' },
            { value: 'Warehouse Damage', label: 'Warehouse Damage' },
            { value: 'Other', label: 'Other' },
          ]}
          minWidth="w-56"
        />

        <FilterDropdown
          value={selectedAction}
          onChange={onActionChange}
          options={[
            { value: 'all', label: 'All Actions' },
            { value: 'Replacement', label: 'Replacement' },
            { value: 'Refund Cash', label: 'Refund Cash' },
            { value: 'Pending', label: 'Pending' },
          ]}
          minWidth="w-44"
        />
      </div>
    </div>
  );
};

export default DamagedFilters;
