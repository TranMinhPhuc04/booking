import React from 'react';
import ButtonCustom from '../Button/ButtonCustom';

/**
 * PaginationV2 Component - Pagination với Tailwind CSS
 *
 * @param {number} page - Trang hiện tại
 * @param {number} totalPages - Tổng số trang
 * @param {function} onPageChange - Callback khi đổi trang
 * @param {boolean} loading - Trạng thái loading
 *
 * @example
 * <PaginationV2
 *   page={page}
 *   totalPages={totalPages}
 *   onPageChange={setPage}
 *   loading={loading}
 * />
 */
const PaginationV2 = ({ page = 1, totalPages = 1, onPageChange, loading = false }) => {
  if (!onPageChange || totalPages <= 1) return null;

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (page <= 4) {
      return [1, 2, 3, 4, 5, '...', totalPages];
    }
    if (page >= totalPages - 3) {
      return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, '...', page - 1, page, page + 1, '...', totalPages];
  };

  return (
    <div className="flex items-center justify-between p-4 border-t border-[#E9EAEB] flex-wrap gap-4">
      <ButtonCustom
        variant="outline"
        size="sm"
        disabled={page === 1}
        loading={loading}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      >
        Trước
      </ButtonCustom>

      {/* Page numbers - hidden on md and smaller */}
      <div className="hidden md:flex gap-1 flex-wrap justify-center flex-1 min-w-0">
        {getPageNumbers().map((pageNum, idx) =>
          pageNum === '...' ? (
            <span
              key={`ellipsis-${idx}`}
              className="w-8 sm:w-10 h-8 sm:h-10 flex items-center justify-center text-[#717680] text-xs sm:text-sm"
            >
              ...
            </span>
          ) : (
            <button
              key={pageNum}
              disabled={loading}
              onClick={() => onPageChange(pageNum)}
              className={`w-8 sm:w-10 h-8 sm:h-10 flex items-center justify-center rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                loading
                  ? 'text-[#a4a7ae] cursor-not-allowed'
                  : page === pageNum
                    ? 'bg-[#fafafa] text-[#414651]'
                    : 'text-[#717680] hover:bg-[#f5f5f5]'
              }`}
            >
              {pageNum}
            </button>
          )
        )}
      </div>

      <ButtonCustom
        variant="outline"
        size="sm"
        disabled={page === totalPages || totalPages === 0}
        loading={loading}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
      >
        Tiếp theo
      </ButtonCustom>
    </div>
  );
};

export default PaginationV2;
