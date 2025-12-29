import React from 'react';

interface FilterSidebarProps {
    filters: {
        genre: string;
        isFree: string;
        sortBy: string;
        search: string;
        minPrice: string;
        maxPrice: string;
        language: string;
        page: string;
        limit: string;
    };
    genres: string[];
    languages: string[];
    onFilterChange: (key: string, value: string) => void;
    onClearFilters: () => void;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({
    filters,
    genres,
    languages,
    onFilterChange,
    onClearFilters
}) => {
    return (
        <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24 bg-white shadow-lg border border-slate-200 rounded-xl p-6 max-h-[calc(100vh-7rem)] overflow-y-auto sidebar-scroll">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-slate-800">Bộ lọc</h3>
                    <button
                        onClick={onClearFilters}
                        className="text-blue-600 text-sm hover:text-cyan-600 transition font-medium"
                    >
                        Xóa tất cả
                    </button>
                </div>

                {/* Sort By */}
                <div className="mb-6">
                    <label className="text-slate-700 text-sm font-medium mb-2 block">Sắp xếp</label>
                    <select
                        value={filters.sortBy}
                        onChange={(e) => onFilterChange('sortBy', e.target.value)}
                        className="w-full bg-white border border-slate-300 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer"
                    >
                        <option value="" className="bg-white">Mặc định</option>
                        <option value="popular" className="bg-white">Phổ biến</option>
                        <option value="rating" className="bg-white">Đánh giá cao</option>
                        <option value="price_asc" className="bg-white">Giá thấp đến cao</option>
                        <option value="price_desc" className="bg-white">Giá cao đến thấp</option>
                        <option value="createdAt" className="bg-white">Mới nhất</option>
                    </select>
                </div>

                {/* Free/Paid */}
                <div className="mb-6">
                    <label className="text-slate-700 text-sm font-medium mb-2 block">Loại</label>
                    <div className="space-y-2">
                        <label className="flex items-center cursor-pointer group">
                            <input
                                type="radio"
                                name="isFree"
                                checked={filters.isFree === ''}
                                onChange={() => onFilterChange('isFree', '')}
                                className="w-4 h-4 text-blue-600 cursor-pointer accent-blue-600"
                            />
                            <span className="ml-2 text-slate-700 text-sm group-hover:text-blue-600 transition">Tất cả</span>
                        </label>
                        <label className="flex items-center cursor-pointer group">
                            <input
                                type="radio"
                                name="isFree"
                                checked={filters.isFree === 'true'}
                                onChange={() => onFilterChange('isFree', 'true')}
                                className="w-4 h-4 text-blue-600 cursor-pointer accent-blue-600"
                            />
                            <span className="ml-2 text-slate-700 text-sm group-hover:text-blue-600 transition">Miễn phí</span>
                        </label>
                        <label className="flex items-center cursor-pointer group">
                            <input
                                type="radio"
                                name="isFree"
                                checked={filters.isFree === 'false'}
                                onChange={() => onFilterChange('isFree', 'false')}
                                className="w-4 h-4 text-blue-600 cursor-pointer accent-blue-600"
                            />
                            <span className="ml-2 text-slate-700 text-sm group-hover:text-blue-600 transition">Trả phí</span>
                        </label>
                    </div>
                </div>

                {/* Genre */}
                <div className="mb-6">
                    <label className="text-slate-700 text-sm font-medium mb-2 block">Thể loại</label>
                    <select
                        value={filters.genre}
                        onChange={(e) => onFilterChange('genre', e.target.value)}
                        className="w-full bg-white border border-slate-300 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer"
                    >
                        <option value="" className="bg-white">Tất cả</option>
                        {genres.map((genre) => (
                            <option key={genre} value={genre} className="bg-white">
                                {genre}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Language */}
                <div className="mb-6">
                    <label className="text-slate-700 text-sm font-medium mb-2 block">Ngôn ngữ</label>
                    <select
                        value={filters.language}
                        onChange={(e) => onFilterChange('language', e.target.value)}
                        className="w-full bg-white border border-slate-300 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer"
                    >
                        <option value="" className="bg-white">Tất cả</option>
                        {languages.map((lang) => (
                            <option key={lang} value={lang} className="bg-white">
                                {lang}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Price Range */}
                <div className="mb-6">
                    <label className="text-slate-700 text-sm font-medium mb-2 block">Khoảng giá</label>
                    <div className="space-y-2">
                        <input
                            type="number"
                            placeholder="Giá tối thiểu"
                            value={filters.minPrice}
                            onChange={(e) => onFilterChange('minPrice', e.target.value)}
                            className="w-full bg-white border border-slate-300 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400"
                        />
                        <input
                            type="number"
                            placeholder="Giá tối đa"
                            value={filters.maxPrice}
                            onChange={(e) => onFilterChange('maxPrice', e.target.value)}
                            className="w-full bg-white border border-slate-300 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400"
                        />
                    </div>
                </div>

                {/* Active Filters Summary */}
                {(filters.genre || filters.isFree || filters.language || filters.minPrice || filters.maxPrice) && (
                    <div className="pt-4 border-t border-slate-200">
                        <p className="text-slate-600 text-xs mb-2 font-medium">Bộ lọc đang áp dụng:</p>
                        <div className="flex flex-wrap gap-1.5">
                            {filters.genre && (
                                <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full border border-blue-300 font-medium">
                                    📚 {filters.genre}
                                </span>
                            )}
                            {filters.isFree && (
                                <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded-full border border-emerald-300 font-medium">
                                    {filters.isFree === 'true' ? '💚 Miễn phí' : '💰 Trả phí'}
                                </span>
                            )}
                            {filters.language && (
                                <span className="bg-cyan-100 text-cyan-700 text-xs px-2 py-1 rounded-full border border-cyan-300 font-medium">
                                    🌍 {filters.language}
                                </span>
                            )}
                            {(filters.minPrice || filters.maxPrice) && (
                                <span className="bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded-full border border-purple-300 font-medium">
                                    💵 {filters.minPrice || '0'}VND - {filters.maxPrice || '∞'}VND
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Custom scrollbar styles */}
            <style>{`
                .sidebar-scroll::-webkit-scrollbar {
                    width: 6px;
                }
                
                .sidebar-scroll::-webkit-scrollbar-track {
                    background: rgba(226, 232, 240, 0.5);
                    border-radius: 3px;
                }
                
                .sidebar-scroll::-webkit-scrollbar-thumb {
                    background: rgba(37, 99, 235, 0.5);
                    border-radius: 3px;
                }
                
                .sidebar-scroll::-webkit-scrollbar-thumb:hover {
                    background: rgba(37, 99, 235, 0.7);
                }
            `}</style>
        </aside>
    );
};

export default FilterSidebar;