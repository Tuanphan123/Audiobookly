import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import apiClient from '../../utils/axios';
import { useAudioPlayer } from '../../contexts/AudioPlayerContext';
import CustomerLayout from '../../layouts/CustomerLayout';
import FilterSidebar from '../../components/customer/FilterSidebar';

interface Audiobook {
  _id: string;
  title: string;
  author: string;
  narrator: string;
  coverImage: string;
  price: number;
  isFree: boolean;
  rating: number;
  totalReviews: number;
  totalListens: number;
  duration: number;
  genre: string;
  description: string;
  language: string;
}

const AudiobookList: React.FC = () => {
  const { play } = useAudioPlayer();
  const [searchParams, setSearchParams] = useSearchParams();
  const [audiobooks, setAudiobooks] = useState<Audiobook[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [languages] = useState<string[]>(['Vietnamese', 'English', 'Other']);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState<string[]>([]);

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  // ✅ FIX: Đọc filters từ URL mỗi khi searchParams thay đổi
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

  // ✅ FIX: Sync filters với searchParams
  useEffect(() => {
    setFilters({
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
  }, [searchParams]);

  // ✅ FIX: Sync filters với searchParams
  useEffect(() => {
    setFilters({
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
  }, [searchParams]);

  // ✅ FIX: Load audiobooks khi filters thay đổi
  useEffect(() => {
    loadGenres();
    loadAudiobooks();
  }, [filters]);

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

      console.log('🔍 Loading audiobooks with params:', params.toString());

      const response = await apiClient.get(`/audiobooks?${params.toString()}`);
      if (response.data.success) {
        setAudiobooks(response.data.data.audiobooks);
        setPagination(response.data.data.pagination);
        console.log('✅ Found audiobooks:', response.data.data.audiobooks.length);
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

  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page: page.toString() };
    setFilters(newFilters);
    updateURL(newFilters);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleWishlist = async (audiobookId: string) => {
    setWishlistLoading(prev => [...prev, audiobookId]);

    try {
      const response = await apiClient.post('/wishlist/add', {
        audiobookId
      });

      if (response.data.success) {
        alert('Added to wishlist!');
      }
    } catch (error: any) {
      console.error('Add to wishlist error:', error.response || error);
      alert(error.response?.data?.message || 'Failed to add to wishlist');
    } finally {
      setWishlistLoading(prev => prev.filter(id => id !== audiobookId));
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price).replace(/\s/g, '');
  };

  const formatListens = (listens: number | undefined | null) => {
    const safeListens = listens ?? 0;

    if (safeListens >= 1000000) {
      return `${(safeListens / 1000000).toFixed(1)}M`;
    } else if (safeListens >= 1000) {
      return `${(safeListens / 1000).toFixed(1)}K`;
    }
    return safeListens.toString();
  };

  return (
    <CustomerLayout>
      <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex gap-8 items-start">
            {/* Sidebar Filters */}
            <FilterSidebar
              filters={filters}
              genres={genres}
              languages={languages}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
            />

            {/* Mobile Filter Button */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden fixed bottom-6 right-6 bg-blue-600 text-slate-800 p-4 rounded-full shadow-xl z-40"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            </button>

            {/* Main Content */}
            <main className="flex-1">
              {/* Active Filters */}
              {(filters.genre || filters.isFree || filters.language || filters.minPrice || filters.maxPrice) && (
                <div className="mb-6 flex flex-wrap gap-2">
                  {filters.genre && (
                    <div className="bg-blue-50/50/10 backdrop-blur-sm text-slate-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                      <span>Thể loại: {filters.genre}</span>
                      <button onClick={() => handleFilterChange('genre', '')} className="hover:text-red-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                  {filters.isFree && (
                    <div className="bg-blue-50/50/10 backdrop-blur-sm text-slate-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                      <span>{filters.isFree === 'true' ? 'Miễn phí' : 'Trả phí'}</span>
                      <button onClick={() => handleFilterChange('isFree', '')} className="hover:text-red-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                  {filters.language && (
                    <div className="bg-blue-50/50/10 backdrop-blur-sm text-slate-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                      <span>Ngôn ngữ: {filters.language}</span>
                      <button onClick={() => handleFilterChange('language', '')} className="hover:text-red-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                  {(filters.minPrice || filters.maxPrice) && (
                    <div className="bg-blue-50/50/10 backdrop-blur-sm text-slate-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                      <span>
                        Giá: {filters.minPrice || '0'}₫ - {filters.maxPrice || '∞'}₫
                      </span>
                      <button onClick={() => { handleFilterChange('minPrice', ''); handleFilterChange('maxPrice', ''); }} className="hover:text-red-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Results Info */}
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-800">
                  {filters.search ? `Kết quả tìm kiếm: "${filters.search}"` : 'Tất cả Audiobooks'}
                </h2>
                <p className="text-slate-800/70">
                  Tìm thấy {pagination.total} kết quả
                </p>
              </div>

              {/* Loading */}
              {loading && (
                <div className="flex justify-center items-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-400"></div>
                </div>
              )}

              {/* No Results */}
              {!loading && audiobooks.length === 0 && (
                <div className="text-center py-20">
                  <svg className="w-24 h-24 text-slate-800/50 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">Không tìm thấy audiobook nào</h3>
                  <p className="text-slate-800/70 mb-6">Hãy thử thay đổi bộ lọc hoặc tìm kiếm với từ khóa khác</p>
                  <button
                    onClick={handleClearFilters}
                    className="bg-blue-600 text-slate-800 px-6 py-2 rounded-lg hover:bg-purple-700 transition"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              )}

              {/* Audiobooks Grid */}
              {!loading && audiobooks.length > 0 && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {audiobooks.map((book) => (
                      <Link
                        key={book._id}
                        to={`/audiobook/${book._id}`}
                        className="bg-blue-50/50/10 backdrop-blur-sm rounded-xl overflow-hidden hover:shadow-xl transition group"
                      >
                        <div className="relative h-64 bg-gray-800">
                          <img
                            src={`${baseUrl}${book.coverImage}`}
                            alt={book.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%23a855f7"/%3E%3C/svg%3E';
                            }}
                          />

                          <div className="absolute top-3 left-3 flex flex-col gap-1">
                            {book.isFree && (
                              <span className="bg-emerald-500 text-slate-800 text-xs px-2 py-1 rounded font-medium">
                                Miễn phí
                              </span>
                            )}
                            {book.rating >= 4.5 && (
                              <span className="bg-amber-500 text-slate-800 text-xs px-2 py-1 rounded font-medium">
                                Bestseller
                              </span>
                            )}
                          </div>
                          <div className="absolute top-3 right-3">
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                handleToggleWishlist(book._id);
                              }}
                              disabled={wishlistLoading.includes(book._id)}
                              className="w-8 h-8 bg-blue-50/50/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-blue-50/50/30 transition"
                            >
                              {wishlistLoading.includes(book._id) ? (
                                <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                              ) : (
                                <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                </svg>
                              )}
                            </button>
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition flex items-end justify-center pb-4">
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                play(book);
                              }}
                              className="bg-blue-50/50 text-blue-600 px-4 py-2 rounded-lg font-medium flex items-center gap-2"
                            >
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                              </svg>
                              Nghe thử
                            </button>
                          </div>
                        </div>
                        <div className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <h3 className="text-slate-800 font-semibold mb-1 line-clamp-1">{book.title}</h3>
                              <p className="text-slate-800/70 text-sm mb-1">{book.author}</p>
                              <p className="text-slate-800/50 text-xs mb-2">Người đọc: {book.narrator}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded font-medium">
                              {book.genre}
                            </span>
                            <span className="bg-cyan-100 text-cyan-800 text-xs px-2 py-1 rounded font-medium">
                              {book.language}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1">
                              <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                              </svg>
                              <span className="text-slate-800 text-sm font-medium">{book.rating.toFixed(1)}</span>
                              <span className="text-slate-800/50 text-sm">({book.totalReviews})</span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-800/70 text-xs">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span>{formatDuration(book.duration)}</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 text-slate-800/70 text-xs">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              <span>{formatListens(book.totalListens)}</span>
                            </div>
                            <span className="text-indigo-300 font-semibold">
                              {book.isFree ? 'Miễn phí' : formatPrice(book.price)}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                  {/* Pagination */}
                  {pagination.pages > 1 && (
                    <div className="mt-12 flex justify-center">
                      <nav className="flex items-center gap-2">
                        <button
                          onClick={() => handlePageChange(pagination.page - 1)}
                          disabled={pagination.page === 1}
                          className="px-4 py-2 bg-blue-50/50/10 text-slate-800 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-50/50/20 transition"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>

                        {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => {
                          if (
                            page === 1 ||
                            page === pagination.pages ||
                            (page >= pagination.page - 2 && page <= pagination.page + 2)
                          ) {
                            return (
                              <button
                                key={page}
                                onClick={() => handlePageChange(page)}
                                className={`px-4 py-2 rounded-lg transition ${page === pagination.page
                                  ? 'bg-blue-600 text-slate-800'
                                  : 'bg-blue-50/50/10 text-slate-800 hover:bg-blue-50/50/20'
                                  }`}
                              >
                                {page}
                              </button>
                            );
                          } else if (
                            page === pagination.page - 3 ||
                            page === pagination.page + 3
                          ) {
                            return (
                              <span key={page} className="px-2 text-slate-800">
                                ...
                              </span>
                            );
                          }
                          return null;
                        })}

                        <button
                          onClick={() => handlePageChange(pagination.page + 1)}
                          disabled={pagination.page === pagination.pages}
                          className="px-4 py-2 bg-blue-50/50/10 text-slate-800 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-50/50/20 transition"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </nav>
                    </div>
                  )}
                </>
              )}
            </main>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
};
export default AudiobookList;
