import React, { useState } from 'react';

const CopyableInput = ({
  value,
  label,
  placeholder = 'Nội dung để copy...',
  className = '',
  onCopySuccess,
  onCopyError,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);

      if (onCopySuccess) {
        onCopySuccess(value);
      }
    } catch (err) {
      console.error('Không thể copy vào clipboard:', err);

      const textArea = document.createElement('textarea');
      textArea.value = value;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);

      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);

      if (onCopyError) {
        onCopyError(err);
      }
    }
  };

  const handleKeyDown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCopy();
    }
  };

  return (
    <div className={`w-full mt-2 ${className}`}>
      {label && (
        <label htmlFor="copyable-input" className="block font-bold text-gray-700 mb-2">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id="copyable-input"
          type="text"
          value={value}
          readOnly
          placeholder={placeholder}
          className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          aria-label={`Nội dung: ${value}`}
        />

        <button
          type="button"
          onClick={handleCopy}
          onKeyDown={handleKeyDown}
          className={`absolute right-2 top-1/2 transform -translate-y-1/2 p-2 rounded-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            copied
              ? 'bg-green-100 text-green-600 hover:bg-green-200'
              : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
          }`}
          aria-label={copied ? 'Đã copy thành công' : 'Copy vào clipboard'}
          tabIndex={0}
        >
          {copied ? (
            <svg
              aria-hidden="true"
              className="w-5 h-5 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          )}
        </button>
      </div>

      {/* Tooltip */}
      {copied && (
        <div className="mt-2 text-sm text-green-600 flex items-center">
          <svg
            aria-hidden="true"
            className="w-4 h-4 mr-1"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Đã copy vào clipboard!
        </div>
      )}
    </div>
  );
};

export default CopyableInput;
