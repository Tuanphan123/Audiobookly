import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Audiobook } from "../../types/Manager";
import apiClient from "../../utils/axios";

const Sidebar: React.FC = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [audiobooks, setAudiobooks] = useState<Audiobook[]>([]);
    const [genres, setGenres] = useState<string[]>([]);
    const [languages] = useState<string[]>(['Vietnamese', 'English', 'Other']);
    const [loading, setLoading] = useState(true);

    const [filters, setFilters] = useState({
        genre: searchParams.get('genre') || '',
        isFree: searchParams.get('isFree') || '',
        sortBy: searchParams.get('sortBy') || '',
        search: searchParams.get('search') || '',
        minPrice: searchParams.get('minPrice') || '',
        maxPrice: searchParams.get('maxPrice') || '',
        language: searchParams.get('language') || '',
        page: searchParams.get('page') || '1',
        limit: '12'
    });

    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: 12,
        pages: 0
    });

    useEffect(() => {
        loadGenres();
        loadAudiobooks();
    }, [searchParams]);

    const loadGenres = async () => {
        try {
            const response = await apiClient.get('/audiobooks/genres');
            if (response.data.success) {
                setGenres(response.data.data);
            }
        } catch (error) {
            console.error('Error loading genres:', error);
        }
    };

    const loadAudiobooks = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            Object.entries(filters).forEach(([key, value]) => {
                if (value) params.append(key, value);
            });

            const response = await apiClient.get(`/audiobooks?${params.toString()}`);
            if (response.data.success) {
                setAudiobooks(response.data.data.audiobooks);
                setPagination(response.data.data.pagination);
            }
        } catch (error) {
            console.error('Error loading audiobooks:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (key: string, value: string) => {
        const newFilters = { ...filters, [key]: value, page: '1' };
        setFilters(newFilters);
        updateURL(newFilters);
    };

    const handleClearFilters = () => {
        const newFilters = {
            genre: '',
            isFree: '',
            sortBy: '',
            search: '',
            minPrice: '',
            maxPrice: '',
            language: '',
            page: '1',
            limit: '12'
        };
        setFilters(newFilters);
        updateURL(newFilters);
    };

    const updateURL = (newFilters: any) => {
        const params = new URLSearchParams();
        Object.entries(newFilters).forEach(([key, value]) => {
            if (value && key !== 'limit') params.append(key, value as string);
        });
        setSearchParams(params);
    };

    return (
        <aside className="hidden lg:block w-64 flex-shrink-0">
            {/* Sticky container - "dính" ở top khi scroll */}
            <div className="sticky top-24">
                <div className="bg-slate-800 shadow-lg border border-slate-200 rounded-xl p-6 max-h-[calc(100vh-7rem)] overflow-y-auto sidebar-scroll">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-slate-800">Bộ lọc</h3>
                        <button
                            onClick={handleClearFilters}
                            className="text-blue-600 text-sm hover:text-slate-800 transition"
                        >
                            Xóa tất cả
                        </button>
                    </div>

                    {/* Sort By */}
                    <div className="mb-6">
                        <label className="text-slate-800 text-sm font-medium mb-2 block">Sắp xếp</label>
                        <select
                            value={filters.sortBy}
                            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                            className="w-full bg-slate-700/50 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="" className="bg-slate-800">Mặc định</option>
                            <option value="popular" className="bg-slate-800">Phổ biến</option>
                            <option value="rating" className="bg-slate-800">Đánh giá cao</option>
                            <option value="price_asc" className="bg-slate-800">Giá thấp đến cao</option>
                            <option value="price_desc" className="bg-slate-800">Giá cao đến thấp</option>
                            <option value="createdAt" className="bg-slate-800">Mới nhất</option>
                        </select>
                    </div>

                    {/* Free/Paid */}
                    <div className="mb-6">
                        <label className="text-slate-800 text-sm font-medium mb-2 block">Loại</label>
                        <div className="space-y-2">
                            <label className="flex items-center cursor-pointer hover:bg-blue-50 rounded px-2 py-1.5 transition">
                                <input
                                    type="radio"
                                    name="isFree"
                                    checked={filters.isFree === ''}
                                    onChange={() => handleFilterChange('isFree', '')}
                                    className="w-4 h-4 text-blue-600 accent-blue-600"
                                />
                                <span className="ml-2 text-slate-800 text-sm">Tất cả</span>
                            </label>
                            <label className="flex items-center cursor-pointer hover:bg-blue-50 rounded px-2 py-1.5 transition">
                                <input
                                    type="radio"
                                    name="isFree"
                                    checked={filters.isFree === 'true'}
                                    onChange={() => handleFilterChange('isFree', 'true')}
                                    className="w-4 h-4 text-blue-600 accent-blue-600"
                                />
                                <span className="ml-2 text-slate-800 text-sm">Miễn phí</span>
                            </label>
                            <label className="flex items-center cursor-pointer hover:bg-blue-50 rounded px-2 py-1.5 transition">
                                <input
                                    type="radio"
                                    name="isFree"
                                    checked={filters.isFree === 'false'}
                                    onChange={() => handleFilterChange('isFree', 'false')}
                                    className="w-4 h-4 text-blue-600 accent-blue-600"
                                />
                                <span className="ml-2 text-slate-800 text-sm">Trả phí</span>
                            </label>
                        </div>
                    </div>

                    {/* Genre */}
                    <div className="mb-6">
                        <label className="text-slate-800 text-sm font-medium mb-2 block">Thể loại</label>
                        <select
                            value={filters.genre}
                            onChange={(e) => handleFilterChange('genre', e.target.value)}
                            className="w-full bg-slate-700/50 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="" className="bg-slate-800">Tất cả</option>
                            {genres.map((genre) => (
                                <option key={genre} value={genre} className="bg-slate-800">
                                    {genre}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Language */}
                    <div className="mb-6">
                        <label className="text-slate-800 text-sm font-medium mb-2 block">Ngôn ngữ</label>
                        <select
                            value={filters.language}
                            onChange={(e) => handleFilterChange('language', e.target.value)}
                            className="w-full bg-slate-700/50 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="" className="bg-slate-800">Tất cả</option>
                            {languages.map((lang) => (
                                <option key={lang} value={lang} className="bg-slate-800">
                                    {lang}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Price Range */}
                    <div className="mb-6">
                        <label className="text-slate-800 text-sm font-medium mb-2 block">Khoảng giá</label>
                        <div className="space-y-2">
                            <input
                                type="number"
                                placeholder="Giá tối thiểu"
                                value={filters.minPrice}
                                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                                className="w-full bg-slate-700/50 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-800/50"
                            />
                            <input
                                type="number"
                                placeholder="Giá tối đa"
                                value={filters.maxPrice}
                                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                                className="w-full bg-slate-700/50 text-slate-800 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-800/50"
                            />
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Custom scrollbar styles */}
            <style>{`
                .sidebar-scroll::-webkit-scrollbar {
                    width: 6px;
                }
                .sidebar-scroll::-webkit-scrollbar-track {
                    background: rgba(51, 65, 85, 0.3);
                    border-radius: 10px;
                }
                .sidebar-scroll::-webkit-scrollbar-thumb {
                    background: rgba(139, 92, 246, 0.5);
                    border-radius: 10px;
                }
                .sidebar-scroll::-webkit-scrollbar-thumb:hover {
                    background: rgba(139, 92, 246, 0.7);
                }
            `}</style>
        </aside>
    )
}

export default Sidebar