import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AudiobookReviewModal } from '../../components/manager/AudiobookManagement';
import { useAudiobooks } from '../../hooks/manager/useAudiobooks';
import { SearchBar } from '../../components/manager/SharedComponents';

const PendingApproval: React.FC = () => {
  const navigate = useNavigate();
  const { audiobooks, pagination, loading, error, fetchAudiobooks, approveAudiobook, rejectAudiobook } = useAudiobooks();

  const [filters, setFilters] = useState({
    status: 'pending' as const,
    search: '',
    page: 1,
    limit: 20
  });

  const [reviewModal, setReviewModal] = useState<{
    isOpen: boolean;
    audiobook: any | null;
  }>({
    isOpen: false,
    audiobook: null
  });

  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchAudiobooks(filters);
  }, [filters]);

  const handleSearch = (search: string) => {
    setFilters({ ...filters, search, page: 1 });
  };

  const handlePageChange = (page: number) => {
    setFilters({ ...filters, page });
  };

  const handleReview = (id: string) => {
    const audiobook = audiobooks.find(ab => ab._id === id);
    if (audiobook) {
      setReviewModal({ isOpen: true, audiobook });
    }
  };

  const handleApprove = async (id: string, note?: string) => {
    try {
      console.log('Approving audiobook:', id, note);
      await approveAudiobook(id, note);
      setReviewModal({ isOpen: false, audiobook: null });
      setSuccessMessage('Audiobook approved successfully!');
      await fetchAudiobooks(filters);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      console.error('Failed to approve audiobook:', err);
      console.error('Error response:', err.response?.data);
      alert(err.response?.data?.message || 'Failed to approve audiobook');
    }
  };

  const handleReject = async (id: string, reason: string) => {
    try {
      console.log('Rejecting audiobook:', id, reason);
      await rejectAudiobook(id, reason);
      setReviewModal({ isOpen: false, audiobook: null });
      setSuccessMessage('Audiobook rejected');
      await fetchAudiobooks(filters);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      console.error('Failed to reject audiobook:', err);
      console.error('Error response:', err.response?.data);
      alert(err.response?.data?.message || 'Failed to reject audiobook');
    }
  };

  // ✅ Hàm xử lý URL ảnh
  const getImageUrl = (imagePath: string) => {
    if (!imagePath) return 'https://via.placeholder.com/48x48?text=No+Image';
    if (imagePath.startsWith('http')) return imagePath;
    
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const cleanPath = imagePath.replace(/^\/+/, '');
    return `${API_URL.replace('/api', '')}/${cleanPath}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pending Approval</h1>
          <p className="text-gray-600 mt-1">Review and approve audiobooks from authors</p>
        </div>
      </div>

      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="ml-3 text-sm text-green-800">{successMessage}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex-1 max-w-md">
          <SearchBar
            value={filters.search}
            onChange={handleSearch}
            placeholder="Search by title, author..."
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Audiobooks Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : audiobooks.length === 0 ? (
          <div className="p-8 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No pending audiobooks</h3>
            <p className="mt-1 text-sm text-gray-500">All audiobooks have been reviewed.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Audiobook</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Author</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Genre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {audiobooks.map((audiobook) => (
                  <tr key={audiobook._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <img 
                          src={getImageUrl(audiobook.coverImage)} 
                          alt={audiobook.title} 
                          className="w-12 h-12 rounded object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'https://via.placeholder.com/48x48?text=No+Image';
                          }}
                        />
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{audiobook.title}</div>
                          <div className="text-sm text-gray-500">{audiobook.language}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{audiobook.author}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{audiobook.genre}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {audiobook.isFree ? 'Free' : `${audiobook.price.toLocaleString('vi-VN')}₫`}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(audiobook.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right text-sm">
                      <button
                        onClick={() => handleReview(audiobook._id)}
                        className="text-blue-600 hover:text-blue-900 font-medium"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AudiobookReviewModal
        isOpen={reviewModal.isOpen}
        audiobook={reviewModal.audiobook}
        onApprove={handleApprove}
        onReject={handleReject}
        onClose={() => setReviewModal({ isOpen: false, audiobook: null })}
      />
    </div>
  );
};

export default PendingApproval;