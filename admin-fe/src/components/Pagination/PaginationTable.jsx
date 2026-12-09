import React from 'react';
import { Box, Button } from '@mui/material';
import PropTypes from 'prop-types';

/**
 * PaginationTable Component - Pagination cho bảng dữ liệu
 *
 * @param {number} totalPages - Tổng số trang
 * @param {number} currentPage - Trang hiện tại (bắt đầu từ 1)
 * @param {number} perPage - Số items mỗi trang
 * @param {Function} onPrevious - Hàm xử lý khi click Previous
 * @param {Function} onNext - Hàm xử lý khi click Next
 * @param {Function} onPageChange - Hàm xử lý khi click vào số trang cụ thể
 * @param {boolean} showPageInfo - Hiển thị thông tin "Page X of Y"
 * @param {...object} props - Additional props
 *
 * @example
 * <PaginationTable
 *   totalPages={10}
 *   currentPage={1}
 *   perPage={10}
 *   onPrevious={() => handlePageChange(currentPage - 1)}
 *   onNext={() => handlePageChange(currentPage + 1)}
 *   onPageChange={(page) => handlePageChange(page)}
 *   showPageInfo={true}
 * />
 */
const PaginationTable = ({
  totalPages = 1,
  currentPage = 1,
  perPage = 10,
  onPrevious = () => { },
  onNext = () => { },
  onPageChange = () => { },
  showPageInfo = true,
  ...props
}) => {
  // Tính toán các trang cần hiển thị
  const getVisiblePages = () => {
    const pages = [];
    const maxVisible = 7; // Số trang tối đa hiển thị

    if (totalPages <= maxVisible) {
      // Nếu tổng số trang <= 7, hiển thị tất cả
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Logic hiển thị: 1, 2, 3, ..., 8, 9, 10
      if (currentPage <= 3) {
        pages.push(1, 2, 3, '...', totalPages - 1, totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, 2, '...', totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }

    return pages;
  };

  const visiblePages = getVisiblePages();
  const isPreviousDisabled = currentPage <= 1;
  const isNextDisabled = currentPage >= totalPages;

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 0px 16px',
        borderTop: '1px solid #E9EAEB',
        marginTop: '32px',
      }}
      {...props}
    >
      {/* Previous Button */}
      <Box sx={{ display: 'flex', alignItems: 'center', height: '36px' }}>
        <Button
          disabled={isPreviousDisabled}
          onClick={onPrevious}
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '4px',
            padding: '8px 12px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E9EAEB',
            borderRadius: '8px',
            color: isPreviousDisabled ? '#A4A7AE' : '#414651',
            textTransform: 'none',
            fontFamily: 'Inter',
            fontSize: '14px',
            fontWeight: 500,
            minWidth: 'auto',
            '&:hover': {
              backgroundColor: isPreviousDisabled ? '#FFFFFF' : '#F5F5F5',
              borderColor: isPreviousDisabled ? '#E9EAEB' : '#A4A7AE',
            },
            '&:disabled': {
              color: '#A4A7AE',
              border: '1px solid #E9EAEB',
            },
          }}
        >
          <Box
            component="svg"
            sx={{ width: '20px', height: '20px', color: 'inherit' }}
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M12.5 15L7.5 10L12.5 5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Box>
          Previous
        </Button>
      </Box>

      {/* Center Section: Numbers + Page Info */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Pagination Numbers */}
        <Box sx={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
          {visiblePages.map((page, index) => {
            if (page === '...') {
              return (
                <Box
                  key={`dots-${index}`}
                  sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: '40px',
                    height: '40px',
                    borderRadius: '8px',
                    fontFamily: 'Inter',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: '#717680',
                  }}
                >
                  ...
                </Box>
              );
            }

            const isActive = page === currentPage;
            return (
              <Box
                key={page}
                onClick={() => onPageChange(page)}
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  width: '40px',
                  height: '40px',
                  backgroundColor: isActive ? '#FAFAFA' : 'transparent',
                  borderRadius: '8px',
                  fontFamily: 'Inter',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: isActive ? '#414651' : '#717680',
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: isActive ? '#FAFAFA' : '#F5F5F5',
                  },
                }}
              >
                {page}
              </Box>
            );
          })}
        </Box>

        {/* Page Info with Dropdown */}
        {showPageInfo && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontFamily: 'Inter',
              fontSize: '14px',
              fontWeight: 500,
              color: '#414651',
              cursor: 'pointer',
              '&:hover': {
                color: '#181D27',
              },
            }}
          >
            Page {currentPage} of {totalPages}
            <Box
              component="svg"
              sx={{ width: '20px', height: '20px', color: 'inherit' }}
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M5 7.5L10 12.5L15 7.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Box>
          </Box>
        )}
      </Box>

      {/* Next Button */}
      <Box sx={{ display: 'flex', alignItems: 'center', height: '36px' }}>
        <Button
          disabled={isNextDisabled}
          onClick={onNext}
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '4px',
            padding: '8px 12px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #D5D7DA',
            borderRadius: '8px',
            color: isNextDisabled ? '#A4A7AE' : '#414651',
            textTransform: 'none',
            fontFamily: 'Inter',
            fontSize: '14px',
            fontWeight: 500,
            minWidth: 'auto',
            '&:hover': {
              backgroundColor: isNextDisabled ? '#FFFFFF' : '#F5F5F5',
              borderColor: isNextDisabled ? '#D5D7DA' : '#A4A7AE',
            },
            '&:disabled': {
              color: '#A4A7AE',
              border: '1px solid #D5D7DA',
            },
          }}
        >
          Next
          <Box
            component="svg"
            sx={{ width: '20px', height: '20px', color: 'inherit' }}
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M7.5 15L12.5 10L7.5 5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Box>
        </Button>
      </Box>
    </Box>
  );
};

// PropTypes definition
PaginationTable.propTypes = {
  totalPages: PropTypes.number,
  currentPage: PropTypes.number,
  perPage: PropTypes.number,
  onPrevious: PropTypes.func,
  onNext: PropTypes.func,
  onPageChange: PropTypes.func,
  showPageInfo: PropTypes.bool,
};

export default PaginationTable;