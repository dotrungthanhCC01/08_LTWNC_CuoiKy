import { Search, SlidersHorizontal, X } from "lucide-react";

interface PropertySearchHeaderProps {
  keyword: string;
  onKeywordChange: (val: string) => void;
  activeFilterCount: number;
  onOpenFilterModal: () => void;
}

export const PropertySearchHeader = ({
  keyword,
  onKeywordChange,
  activeFilterCount,
  onOpenFilterModal,
}: PropertySearchHeaderProps) => {

  return (
    <header className="sticky top-16 lg:top-2 z-30 w-full mb-3 animate-in slide-in-from-top-4 duration-500">
      <div className="w-full max-w-5xl mx-auto px-4 py-2 bg-white/90 dark:bg-[#141417]/90 backdrop-blur-2xl border border-white/80 dark:border-zinc-800/80 rounded-full shadow-[0_12px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] flex items-center justify-between gap-3 transition-all duration-300">
        
        {/* Search Input Section */}
        <div className="flex-1 flex items-center gap-3 pl-3">
          <div className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800/80 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0 shadow-inner">
            <Search className="w-4.5 h-4.5" />
          </div>

          <div className="flex-1 min-w-0 flex items-center gap-2">
            <input
              type="text"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="Bạn muốn tìm bất động sản, phòng trọ ở đâu? (vd: Hà Nội, Thanh Xuân, Vinhomes...)"
              className="w-full bg-transparent text-[13.5px] font-semibold text-zinc-900 dark:text-white placeholder:text-zinc-400 outline-none truncate"
            />
            {keyword && (
              <button
                onClick={() => onKeywordChange("")}
                className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors shrink-0"
                title="Xóa từ khóa"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Nút bộ lọc */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Filter Trigger Button */}
          <button
            onClick={onOpenFilterModal}
            className="relative w-10.5 h-10.5 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:scale-105 active:scale-95 flex items-center justify-center border border-zinc-800 dark:border-white/20 shadow-md transition-all group"
            title="Mở bộ lọc nâng cao"
          >
            <SlidersHorizontal className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
            
            {/* Badge counter */}
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-white dark:border-zinc-900 shadow-md animate-pulse">
                {activeFilterCount}
              </span>
            )}
          </button>

        </div>
      </div>
    </header>
  );
};
