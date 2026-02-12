import { memo, forwardRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void;
  showClearButton?: boolean;
}

/**
 * Komponen search input yang reusable dengan React.memo
 */
const SearchInput = memo(
  forwardRef<HTMLInputElement, SearchInputProps>(
    ({ onClear, showClearButton = true, value, onChange, ...props }, ref) => {
      const hasValue = value && String(value).length > 0;

      return (
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400 pointer-events-none" />
          <input
            ref={ref}
            type="text"
            value={value}
            onChange={onChange}
            className="w-full pl-12 pr-12 py-3 rounded-xl bg-slate-50 border-0 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all"
            {...props}
          />
          {showClearButton && hasValue && onClear && (
            <button
              onClick={onClear}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Hapus pencarian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      );
    }
  )
);

SearchInput.displayName = 'SearchInput';

export default SearchInput;
