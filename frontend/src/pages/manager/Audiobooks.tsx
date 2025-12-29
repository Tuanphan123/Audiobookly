import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AudiobookFilters } from '../../components/manager/AudiobookManagement';
import { useAudiobooks } from '../../hooks/manager/useAudiobooks';
import { SearchBar, ExportButton } from '../../components/manager/SharedComponents';

// Modal Component
interface AudiobookDetailModalProps {
  audiobook: any | null;
  isOpen: boolean;
  onClose: () => void;
}

const AudiobookDetailModal: React.FC<AudiobookDetailModalProps> = ({ audiobook, isOpen, onClose }) => {
  if (!isOpen || !audiobook) return null;

  // Xử lý URL ảnh
  const getImageUrl = (imagePath: string) => {
    if (!imagePath) return '';
    if (imagePath.startsWith('http')) return imagePath;
    
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const cleanPath = imagePath.replace(/^\/+/, '');
    return `${API_URL.replace('/api', '')}/${cleanPath}`;
  };

  return (
    <>
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      />
      
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-900">Chi tiết Audiobook</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-shrink-0">
                <img
                  src={getImageUrl(audiobook.coverImage)}
                  alt={audiobook.title}
                  className="w-48 h-48 object-cover rounded-lg shadow-md"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://via.placeholder.com/200x200?text=No+Image';
                  }}
                />
              </div>

              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{audiobook.title}</h1>
                <p className="text-gray-600 mb-2">Tác giả: <span className="font-medium">{audiobook.author}</span></p>
                {audiobook.narrator && (
                  <p className="text-gray-600 mb-2">Người đọc: <span className="font-medium">{audiobook.narrator}</span></p>
                )}
                <p className="text-gray-600 mb-2">
                  Thể loại: <span className="font-medium">{audiobook.genre}</span> • 
                  Ngôn ngữ: <span className="font-medium">{audiobook.language}</span>
                </p>
                {audiobook.duration && (
                  <p className="text-gray-600 mb-4">
                    Thời lượng: <span className="font-medium">{Math.floor(audiobook.duration / 60)} phút</span>
                  </p>
                )}

                <div className="flex items-center gap-4 mb-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    audiobook.isFree 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {audiobook.isFree ? 'Miễn phí' : `${audiobook.price.toLocaleString('vi-VN')}₫`}
                  </span>
                  
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                    {audiobook.status || 'approved'}
                  </span>

                  {audiobook.rating && (
                    <div className="flex items-center">
                      <span className="text-yellow-400 text-xl">★</span>
                      <span className="ml-1 font-semibold text-gray-900">{audiobook.rating.toFixed(1)}</span>
                      <span className="ml-1 text-sm text-gray-500">({audiobook.totalReviews || 0} đánh giá)</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-gray-200 pt-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Mô tả</h2>
              <p className="text-gray-700 leading-relaxed">{audiobook.description}</p>
            </div>

            {audiobook.totalListens !== undefined && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex items-center text-sm text-gray-600">
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <span>{audiobook.totalListens || 0} lượt nghe</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

// Main Component
const Audiobooks: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    audiobooks,
    pagination,
    stats,
    loading,
    error,
    fetchAudiobooks,
    fetchStats
  } = useAudiobooks();

  const [filters, setFilters] = useState({
    genre: '',
    isFree: '',
    search: '',
    sortBy: 'createdAt',
    page: 1,
    limit: 20
  });

  const [successMessage, setSuccessMessage] = useState('');
  const [selectedAudiobook, setSelectedAudiobook] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    console.log('🔄 Initial load - fetching audiobooks...');
    loadData();
  }, []);

  useEffect(() => {
    console.log('🔄 Filters changed:', filters);
    fetchAudiobooks(filters);
  }, [filters.genre, filters.isFree, filters.search, filters.sortBy, filters.page, filters.limit]);

  useEffect(() => {
    if (location.state) {
      const state = location.state as any;

      if (state.message) {
        setSuccessMessage(state.message);
        setTimeout(() => setSuccessMessage(''), 5000);
      }

      navigate(location.pathname, { replace: true, state: {} });

      if (state.refresh) {
        console.log('🔄 Force reloading data');
        setTimeout(() => {
          loadData();
        }, 100);
      }
    }
  }, [location.state]);

  const loadData = async () => {
    console.log('📊 Loading data with filters:', filters);
    await fetchAudiobooks(filters);
    await fetchStats();
  };

  const handleSearch = (search: string) => {
    setFilters({ ...filters, search, page: 1 });
  };

  const handleFilterChange = (newFilters: any) => {
    setFilters({ ...filters, ...newFilters, page: 1 });
  };

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewDetails = (id: string) => {
    const audiobook = audiobooks.find(ab => ab._id === id);
    if (audiobook) {
      setSelectedAudiobook(audiobook);
      setIsModalOpen(true);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setSelectedAudiobook(null), 300);
  };

  const handleExport = () => {
    console.log('📤 Exporting audiobooks...');
  };

  const handleRefresh = () => {
    console.log('🔄 Manual refresh');
    loadData();
    setSuccessMessage('Data refreshed!');
    setTimeout(() => {
      setSuccessMessage('');
    }, 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Browse Audiobooks</h1>
          <p className="text-gray-600 mt-1">Manage and organize audiobook collections</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleRefresh}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center space-x-2"
            disabled={loading}
          >
            <svg className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Refresh</span>
          </button>
          <ExportButton onClick={handleExport} />
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="ml-3 text-sm text-green-800">{successMessage}</p>
            <button
              onClick={() => setSuccessMessage('')}
              className="ml-auto text-green-500 hover:text-green-700"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm font-medium text-gray-600">Total Audiobooks</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{stats.total}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm font-medium text-gray-600">Free</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{stats.free}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm font-medium text-gray-600">Premium</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{stats.paid}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-sm font-medium text-gray-600">Avg Price</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{stats.avgPrice.toLocaleString('vi-VN')}₫</p>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 md:space-x-4">
          <div className="flex-1 max-w-md">
            <SearchBar
              value={filters.search}
              onChange={handleSearch}
              placeholder="Search by title, author..."
            />
          </div>
          <AudiobookFilters
            filters={filters}
            onChange={handleFilterChange}
          />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Simple Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : audiobooks.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">No audiobooks found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Author</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Genre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {audiobooks.map((audiobook) => {
                  const getImageUrl = (imagePath: string) => {
                    if (!imagePath) return 'https://via.placeholder.com/40x40?text=No+Image';
                    if (imagePath.startsWith('http')) return imagePath;
                    
                    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                    const cleanPath = imagePath.replace(/^\/+/, '');
                    return `${API_URL.replace('/api', '')}/${cleanPath}`;
                  };

                  return (
                  <tr key={audiobook._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <img 
                          src={getImageUrl(audiobook.coverImage)} 
                          alt={audiobook.title} 
                          className="w-10 h-10 rounded object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'https://via.placeholder.com/40x40?text=No+Image';
                          }}
                        />
                        <span className="ml-3 font-medium text-gray-900">{audiobook.title}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{audiobook.author}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{audiobook.genre}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {audiobook.isFree ? 'Free' : `${audiobook.price.toLocaleString('vi-VN')}₫`}
                    </td>
                    <td className="px-6 py-4 text-right text-sm">
                      <button
                        onClick={() => handleViewDetails(audiobook._id)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      <AudiobookDetailModal 
        audiobook={selectedAudiobook}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
};

export default Audiobooks;