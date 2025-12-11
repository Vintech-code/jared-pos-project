import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsCount?: number;
  pageSize?: number;
}

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  itemsCount = 0,
  pageSize = 10,
}) => {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, itemsCount);

  return (
    <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
      <span className="text-xs text-slate-500">
        {itemsCount > 0 ? (
          <>
            Showing <span className="font-medium text-slate-900">{startItem}</span> to <span className="font-medium text-slate-900">{endItem}</span> of <span className="font-medium text-slate-900">{itemsCount}</span>
          </>
        ) : (
          <>Page {currentPage} of {totalPages}</>
        )}
      </span>
      
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          Previous
        </button>
        
        <div className="hidden sm:flex items-center gap-1">
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let pNum = i + 1;
            if (currentPage > 3 && totalPages > 5) pNum = currentPage - 2 + i;
            if (pNum > totalPages) return null;
            
            return (
              <button
                key={pNum}
                onClick={() => onPageChange(pNum)}
                className={`
                  w-8 h-8 flex items-center justify-center text-xs rounded-md font-medium transition
                  ${currentPage === pNum 
                    ? 'bg-indigo-600 text-white shadow-sm' 
                    : 'bg-transparent text-slate-600 hover:bg-slate-200/50'}
                `}
              >
                {pNum}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default Pagination;
