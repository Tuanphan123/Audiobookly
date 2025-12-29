import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../../utils/axios';
import { useCart } from '../../contexts/CartContext';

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

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [newReleases, setNewReleases] = useState<Audiobook[]>([]);
  const [trending, setTrending] = useState<Audiobook[]>([]);
  const [recommended, setRecommended] = useState<Audiobook[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { cartCount } = useCart();
  const [isAuthor, setIsAuthor] = useState(false);
  const [loading, setLoading] = useState(true);

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  useEffect(() => {
    loadUserData();
    loadAllData();

    const handleStorageChange = () => {
      loadUserData();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const loadUserData = () => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        setIsAuthor(parsedUser.role === 'author');
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadNewReleases(),
        loadTrending(),
        loadRecommended(),
        loadGenres()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadNewReleases = async () => {
    try {
      const response = await apiClient.get('/audiobooks?sortBy=createdAt&limit=8');
      console.log('New releases response:', response.data);
      if (response.data.success) {
        setNewReleases(response.data.data.audiobooks || []);
      }
    } catch (error) {
      console.error('Error loading new releases:', error);
    }
  };

  const loadTrending = async () => {
    try {
      const response = await apiClient.get('/audiobooks?sortBy=popular&limit=8');
      console.log('Trending response:', response.data);
      if (response.data.success) {
        setTrending(response.data.data.audiobooks || []);
      }
    } catch (error) {
      console.error('Error loading trending:', error);
    }
  };

  const loadRecommended = async () => {
    try {
      const response = await apiClient.get('/audiobooks?sortBy=rating&limit=8');
      console.log('Recommended response:', response.data);
      if (response.data.success) {
        setRecommended(response.data.data.audiobooks || []);
      }
    } catch (error) {
      console.error('Error loading recommended:', error);
    }
  };

  const loadGenres = async () => {
    try {
      const response = await apiClient.get('/audiobooks/genres');
      console.log('Genres response:', response.data);
      if (response.data.success) {
        setGenres(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading genres:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/auth/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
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

  const formatListens = (listens: number) => {
    if (listens >= 1000000) {
      return `${(listens / 1000000).toFixed(1)}M`;
    } else if (listens >= 1000) {
      return `${(listens / 1000).toFixed(1)}K`;
    }
    return listens.toString();
  };

  const AudiobookCard = ({ book }: { book: Audiobook }) => (
    <Link
      to={`/audiobook/${book._id}`}
      className="bg-slate-800 bg-opacity-5 shadow-md-sm rounded-xl overflow-hidden hover:shadow-xl transition group"
    >
      <div className="relative h-64 bg-shadow-lg, border-slate-200">
        <img
          src={`${baseUrl}${book.coverImage}`}
          alt={book.title}
          className="w-full h-full object-cover group-hover:scale-105 transition"
          onError={(e) => {
            e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%234f46e5"/%3E%3C/svg%3E';
          }}
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {book.isFree && (
            <span className="bg-emerald-100/text-emerald-700 text-slate-800 text-xs px-2 py-1 rounded font-medium">
              Miễn phí
            </span>
          )}
          {book.rating >= 4.5 && (
            <span className="bg-amber-100/text-amber-700 text-slate-800 text-xs px-2 py-1 rounded font-medium">
              Bestseller
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <button className="w-8 h-8 bg-slate-800 bg-opacity-20 shadow-md-sm rounded-full flex items-center justify-center hover:bg-opacity-30 transition">
            <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <h3 className="text-slate-800 font-semibold mb-1 line-clamp-1">{book.title}</h3>
            <p className="text-slate-600 text-sm mb-1">{book.author}</p>
            <p className="text-slate-700 text-xs mb-2">Người đọc: {book.narrator}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 mb-2">
          <span className="bg-indigo-500 bg-opacity-20 text-indigo-200 text-xs px-2 py-1 rounded">
            {book.genre}
          </span>
          <span className="bg-cyan-500 bg-opacity-20 text-cyan-200 text-xs px-2 py-1 rounded">
            {book.language}
          </span>
        </div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="text-slate-800 text-sm font-medium">{book.rating.toFixed(1)}</span>
            <span className="text-slate-700 text-sm">({book.totalReviews})</span>
          </div>
          <div className="flex items-center gap-1 text-slate-600 text-xs">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{formatDuration(book.duration)}</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-slate-600 text-xs">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>{formatListens(book.totalListens)} lượt nghe</span>
          </div>
          <span className="text-indigo-300 font-semibold">
            {book.isFree ? 'Miễn phí' : formatPrice(book.price)}
          </span>
        </div>
      </div>
    </Link>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-teal-500 bg-shadow-md shadow-md-sm border-b border-indigo-400 border-opacity-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/home" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-b from-purple-500 to-teal-500 rounded-lg flex items-center justify-center shadow-2xl">
                <span className="text-2xl">🎧</span>
              </div>
              <span className="text-xl font-bold text-slate-800">AudioBook</span>
            </Link>

            <form onSubmit={handleSearch} className="flex-1 max-w-2xl mx-8">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm sách, tác giả, thể loại..."
                  className="w-full bg-slate-800 bg-opacity-10 shadow-md-sm text-slate-800 placeholder-slate-700 rounded-xl px-4 py-2.5 pl-12 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button type="submit" className="absolute left-3 top-1/2 -translate-y-1/2">
                  <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>
            </form>

            <nav className="flex items-center gap-6">
              <Link to="/audiobooks" className="text-slate-600 hover:text-slate-800 transition">
                Khám phá
              </Link>
              <Link to="/library" className="text-slate-600 hover:text-slate-800 transition">
                Thư viện
              </Link>
              <Link to="/wishlist" className="text-slate-600 hover:text-slate-800 transition relative">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </Link>
              <Link to="/cart" className="text-slate-600 hover:text-slate-800 transition relative">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-slate-800 text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold">
                    {cartCount}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 text-slate-800"
                >
                  <img
                    src={user?.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user?.name || 'User')}
                    alt="Avatar"
                    className="w-8 h-8 rounded-full border-2 border-indigo-400 border-opacity-20"
                  />
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-blue-50 bg-shadow-md rounded-lg shadow-xl py-2 z-50">
                    <Link to="/profile" className="block px-4 py-2 text-slate-800 hover:bg-gray-700" onClick={() => setShowProfileMenu(false)}>
                      Hồ sơ cá nhân
                    </Link>
                    <Link to="/orders" className="block px-4 py-2 text-slate-800 hover:bg-gray-700" onClick={() => setShowProfileMenu(false)}>
                      Đơn hàng
                    </Link>
                    <Link to="/library" className="block px-4 py-2 text-slate-800 hover:bg-gray-700" onClick={() => setShowProfileMenu(false)}>
                      Thư viện
                    </Link>
                    {isAuthor ? (
                      <Link
                        to="/author/dashboard"
                        className="block px-4 py-2 text-slate-800 hover:bg-gray-700"
                        onClick={() => setShowProfileMenu(false)}
                      >
                        Trang tác giả
                      </Link>
                    ) : (
                      <Link
                        to="/profile"
                        className="block px-4 py-2 text-slate-800 hover:bg-gray-700"
                        onClick={() => setShowProfileMenu(false)}
                      >
                        Trở thành tác giả
                      </Link>
                    )}
                    <hr className="my-2 border-gray-700" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-red-400 hover:bg-gray-700"
                    >
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-gradient-to-r from-blue-500 via-cyan-400 to-teal-500 rounded-3xl overflow-hidden relative">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-10 left-10 w-32 h-32 bg-slate-800 rounded-full blur-3xl"></div>
            <div className="absolute bottom-10 right-10 w-40 h-40 bg-blue-300 rounded-full blur-3xl"></div>
          </div>

          <div className="relative grid lg:grid-cols-2 gap-8 p-12 items-center">
            <div className="z-10 space-y-6">
              <div className="inline-block">
                <span className="bg-slate-800 bg-opacity-20 shadow-md-sm text-slate-800 text-sm font-semibold px-4 py-2 rounded-full">
                  🎉 Mới ra mắt
                </span>
              </div>

              <h1 className="text-5xl lg:text-6xl font-bold text-slate-800 leading-tight">
                Khám phá thế giới<br />
                <span className="bg-gradient-to-r from-yellow-200 to-pink-200 bg-clip-text text-transparent">
                  Audiobook
                </span><br />
                không giới hạn
              </h1>

              <p className="text-xl text-slate-800 text-opacity-90 max-w-lg leading-relaxed">
                Hàng ngàn cuốn sách hay đang chờ bạn. Nghe mọi lúc mọi nơi với chất lượng âm thanh tuyệt vời.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link
                  to="/audiobooks"
                  className="bg-slate-800 text-cyan-600, emerald-500 font-semibold py-4 px-8 rounded-xl hover:shadow-2xl transition transform hover:scale-105 flex items-center gap-2"
                >
                  Khám phá ngay
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link
                  to="/audiobooks?isFree=true"
                  className="bg-slate-800 bg-opacity-10 shadow-md-sm text-slate-800 font-semibold py-4 px-8 rounded-xl hover:bg-opacity-20 transition border-2 border-slate-800 border-opacity-30"
                >
                  Dùng thử miễn phí
                </Link>
              </div>

              <div className="flex gap-8 pt-4">
                <div className="text-center">
                  <div className="text-4xl font-bold text-slate-800">10K+</div>
                  <div className="text-sm text-slate-800 text-opacity-80 mt-1">Audiobooks</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-slate-800">50K+</div>
                  <div className="text-sm text-slate-800 text-opacity-80 mt-1">Người dùng</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-slate-800">4.8</div>
                  <div className="text-sm text-slate-800 text-opacity-80 mt-1">Đánh giá</div>
                </div>
              </div>
            </div>

            <div className="hidden lg:block relative z-10">
              <div className="grid grid-cols-2 gap-4 relative">
                <div className="col-span-2 relative group">
                  <div className="absolute inset-0 bg-gradient-to-t from-teal-500 from-opacity-80 to-transparent rounded-2xl z-10"></div>
                  <img
                    src="https://images.unsplash.com/photo-1589998059171-988d887df646?w=600&h=400&fit=crop"
                    alt="Main"
                    className="w-full h-80 object-cover rounded-2xl shadow-2xl group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute bottom-4 left-4 z-20">
                    <div className="bg-slate-800 bg-opacity-20 shadow-md-sm rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                        <span className="text-slate-800 text-sm font-medium">Đang nghe: 2,543 người</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-t from-blue-900 from-opacity-60 to-transparent rounded-xl z-10"></div>
                  <img
                    src="https://images.unsplash.com/photo-1512820790803-83ca734da794?w=300&h=300&fit=crop"
                    alt="Book 1"
                    className="w-full h-48 object-cover rounded-xl shadow-xl group-hover:scale-105 transition duration-500"
                  />
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-t from-pink-900 from-opacity-60 to-transparent rounded-xl z-10"></div>
                  <img
                    src="https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=300&h=300&fit=crop"
                    alt="Book 2"
                    className="w-full h-48 object-cover rounded-xl shadow-xl group-hover:scale-105 transition duration-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {loading && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
          <div className="text-slate-800 text-lg">Đang tải dữ liệu...</div>
        </div>
      )}

      {genres.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Thể loại</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {genres.slice(0, 12).map((genre) => (
              <Link
                key={genre}
                to={`/audiobooks?genre=${encodeURIComponent(genre)}`}
                className="bg-slate-800 bg-opacity-10 shadow-md-sm rounded-xl p-4 text-center hover:bg-opacity-20 transition"
              >
                <span className="text-slate-800 font-medium">{genre}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {newReleases.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Mới phát hành</h2>
            <Link to="/audiobooks?sortBy=createdAt" className="text-indigo-300 hover:text-slate-800 text-sm font-medium">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newReleases.map((book) => (
              <AudiobookCard key={book._id} book={book} />
            ))}
          </div>
        </section>
      )}

      {trending.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Thịnh hành</h2>
            <Link to="/audiobooks?sortBy=popular" className="text-indigo-300 hover:text-slate-800 text-sm font-medium">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trending.map((book) => (
              <AudiobookCard key={book._id} book={book} />
            ))}
          </div>
        </section>
      )}

      {recommended.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Đề xuất cho bạn</h2>
            <Link to="/audiobooks?sortBy=rating" className="text-indigo-300 hover:text-slate-800 text-sm font-medium">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommended.map((book) => (
              <AudiobookCard key={book._id} book={book} />
            ))}
          </div>
        </section>
      )}

      {!loading && newReleases.length === 0 && trending.length === 0 && recommended.length === 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <div className="text-slate-800 text-lg mb-4">Chưa có dữ liệu audiobook</div>
          <p className="text-slate-700">Vui lòng kiểm tra kết nối API hoặc thêm dữ liệu mẫu</p>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-blue-900 text-slate-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-b from-purple-500 to-teal-500 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🎧</span>
                </div>
                <span className="text-xl font-bold">AudioBook</span>
              </div>
              <p className="text-slate-600 text-sm">
                Nền tảng audiobook hàng đầu Việt Nam. Mang đến trải nghiệm đọc sách tuyệt vời.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Liên kết nhanh</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/audiobooks" className="text-slate-600 hover:text-slate-800">Khám phá</Link></li>
                <li><Link to="/library" className="text-slate-600 hover:text-slate-800">Thư viện</Link></li>
                <li><Link to="/wishlist" className="text-slate-600 hover:text-slate-800">Danh sách yêu thích</Link></li>
                <li><Link to="/orders" className="text-slate-600 hover:text-slate-800">Đơn hàng</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Hỗ trợ</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="text-slate-600 hover:text-slate-800">Trung tâm trợ giúp</a></li>
                <li><a href="#" className="text-slate-600 hover:text-slate-800">Điều khoản sử dụng</a></li>
                <li><a href="#" className="text-slate-600 hover:text-slate-800">Chính sách bảo mật</a></li>
                <li><a href="#" className="text-slate-600 hover:text-slate-800">Liên hệ</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Kết nối với chúng tôi</h3>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 bg-slate-800 bg-opacity-10 rounded-full flex items-center justify-center hover:bg-opacity-20 transition">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                <a href="#" className="w-10 h-10 bg-slate-800 bg-opacity-10 rounded-full flex items-center justify-center hover:bg-opacity-20 transition">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                  </svg>
                </a>
                <a href="#" className="w-10 h-10 bg-slate-800 bg-opacity-10 rounded-full flex items-center justify-center hover:bg-opacity-20 transition">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-indigo-400 border-opacity-10 mt-8 pt-8 text-center text-sm text-slate-600">
            <p>&copy; 2024 AudioBook. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Floating Action Button */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-8 right-8 bg-slate-800 bg-opacity-10 rounded-full p-4 shadow-xl hover:scale-110 transition z-40"
      >
        <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </div>
  );
};

export default Home;