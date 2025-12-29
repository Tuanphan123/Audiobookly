import { useState, useEffect } from 'react';
import { Plus, BookOpen, Edit, Trash2, Clock, CheckCircle, X, Eye } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../../utils/axios';

const AuthorBooks = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  useEffect(() => {
    loadBooks();
  }, []);

  useEffect(() => {
    if (location.state?.refresh) {
      console.log('🔄 Refreshing books list...');
      loadBooks();
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]);

  useEffect(() => {
    if (location.state?.updated) {
      const images = document.querySelectorAll('img[src*="coverImage"]');
      images.forEach((img: any) => {
        const src = img.src;
        img.src = '';
        img.src = src + (src.includes('?') ? '&' : '?') + 't=' + Date.now();
      });
    }
  }, [location.state?.timestamp]);

  const loadBooks = async () => {
    try {
      setLoading(true);
      console.log('📚 Loading books...');

      const response = await apiClient.get('/audiobooks/my-books');

      console.log('✅ Books loaded:', response.data);
      console.log('📊 Total books:', response.data.data.audiobooks.length);
      
      if (response.data.data.audiobooks.length > 0) {
        console.log('📖 First book status:', response.data.data.audiobooks[0].status);
      }

      setBooks(response.data.data.audiobooks);
    } catch (error: any) {
      console.error('❌ Failed to load books:', error);
      console.error('Response:', error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this audiobook?')) return;

    try {
      console.log('🗑️ Deleting audiobook:', id);
      await apiClient.delete(`/audiobooks/${id}`);
      setBooks(books.filter(book => book._id !== id));
      alert('Audiobook deleted successfully');
    } catch (error: any) {
      console.error('❌ Failed to delete:', error);
      alert(error.response?.data?.message || 'Failed to delete audiobook');
    }
  };

  const handleAddBook = () => {
    navigate('/author/books/create');
  };

  const renderStatusBadge = (status: string | undefined) => {
    const bookStatus = status || 'pending';
    
    console.log('🏷️ Rendering status badge:', bookStatus);

    if (bookStatus === 'approved') {
      return (
        <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full flex items-center gap-1 shadow-sm">
          <CheckCircle className="w-3 h-3" />
          Approved
        </span>
      );
    }
    
    if (bookStatus === 'rejected') {
      return (
        <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-semibold rounded-full flex items-center gap-1 shadow-sm">
          <X className="w-3 h-3" />
          Rejected
        </span>
      );
    }
    
    return (
      <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full flex items-center gap-1 shadow-sm">
        <Clock className="w-3 h-3" />
        Pending
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Books</h1>
        <button
          onClick={handleAddBook}
          className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add New Book
        </button>
      </div>

      {books.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No books yet</h3>
          <p className="text-gray-500 mb-6">Start by adding your first audiobook</p>
          <button
            onClick={handleAddBook}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
          >
            Add Your First Book
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book) => (
            <div key={book._id} className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-lg transition">
              <div className="relative h-64 bg-gradient-to-br from-purple-400 to-pink-400">
                {book.coverImage && (
                  <img
                    src={`${baseUrl}${book.coverImage}`}
                    alt={book.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.error('Image load error:', book.coverImage);
                      e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%23a855f7"/%3E%3C/svg%3E';
                    }}
                  />
                )}

                {/* Price Badge - Góc trái trên */}
                <div className="absolute top-3 left-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold shadow-sm ${
                    book.isFree ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'
                  }`}>
                    {book.isFree ? 'Free' : `${book.price.toLocaleString('vi-VN')}₫`}
                  </span>
                </div>

                {/* Status Badge - Góc phải trên */}
                <div className="absolute top-3 right-3">
                  {renderStatusBadge(book.status)}
                </div>
              </div>

              <div className="p-5">
                <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-1">{book.title}</h3>
                <p className="text-sm text-gray-600 mb-1">by {book.author}</p>
                <p className="text-xs text-gray-500 mb-3">{book.genre}</p>

                {/* Status Message */}
                {(!book.status || book.status === 'pending') && (
                  <div className="mb-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                    ⏳ Awaiting admin review
                  </div>
                )}
                {book.status === 'approved' && (
                  <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-xs text-green-800">
                    ✅ Live on platform
                  </div>
                )}
                {book.status === 'rejected' && (
                  <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                    <strong>❌ Rejected:</strong> {book.rejectionReason || 'Please contact admin for details'}
                  </div>
                )}

                <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                  <span>👁️ {book.totalListens || 0} views</span>
                  <span>⭐ {book.rating?.toFixed(1) || '0.0'}</span>
                </div>

                {/* ✅ CẬP NHẬT: 3 nút - Detail, Edit, Delete */}
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      console.log('👁️ Viewing book details:', book._id);
                      navigate(`/author/books/detail/${book._id}`);
                    }}
                    className="flex-1 px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center justify-center gap-2 text-sm"
                  >
                    <Eye className="w-4 h-4" />
                    Detail
                  </button>
                  <button
                    onClick={() => {
                      console.log('✏️ Editing book:', book._id);
                      navigate(`/author/books/edit/${book._id}`);
                    }}
                    className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2 text-sm"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(book._id);
                    }}
                    className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AuthorBooks;