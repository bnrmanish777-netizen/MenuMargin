import { Search, X } from 'lucide-react';

export default function SearchBar({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  className = '',
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search
        size={16}
        className="absolute left-3.5 text-[#788278] pointer-events-none"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-10 pr-9 py-2 rounded-xl bg-white border border-[#E4E1D7] text-sm text-[#263B2F] placeholder-[#9A9E93] focus:outline-none focus:border-[#496B50]/60 focus:ring-1 focus:ring-[#496B50]/50 transition-all duration-200"
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-3 p-0.5 text-[#788278] hover:text-[#26382D] rounded-md hover:bg-[#E8E6DD]/50"
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

