import { useState, useEffect } from 'react';
import { Play, BookOpen, Clock, Star, Grid, List } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import apiClient from '../../utils/axios';
import CustomerLayout from '../../layouts/CustomerLayout';
import { useAudioPlayer } from '../../contexts/AudioPlayerContext';

interface LibraryBook {
  _id: string;
  audiobookId: {
    _id: string;
    title: string;
    author: string;
    narrator: string;
    coverImage: string;
    genre: string;
    rating: number;
    totalReviews: number;
    duration: number;
    language: string;
  };
  progress: number;
  lastPlayed: string | null;
  addedAt: string;
}

const Library = () => {
  const navigate = useNavigate();
  const [library, setLibrary] = useState<LibraryBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filterGenre, setFilterGenre] = useState<string>("all");
  const { playAudiobook } = useAudioPlayer();

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  useEffect(() => {
    fetchLibrary();
  }, []);

  const fetchLibrary = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/library");

      if (response.data.success) {
        setLibrary(response.data.data.library);
      }
    } catch (error) {
      console.error("Error fetching library:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLibrary = library.filter((item) => {
    const matchesGenre =
      filterGenre === "all" || item.audiobookId.genre === filterGenre;

    return matchesGenre;
  });

  // ✅ Danh sách đầy đủ các thể loại
  const allGenres = [
    "Fiction",
    "Non-Fiction", 
    "Mystery",
    "Thriller",
    "Romance",
    "Science Fiction",
    "Fantasy",
    "Biography",
    "History",
    "Self-Help",
    "Business",
    "Technology",
    "Children",
    "Young Adult",
    "Poetry"
  ];

  // Lấy các thể loại có trong thư viện
  const libraryGenres = Array.from(new Set(library.map((item) => item.audiobookId.genre)));
  
  // Kết hợp: hiển thị tất cả thể loại, nhưng chỉ filter những cái có trong library
  const genres = ["all", ...allGenres];

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatProgress = (progress: number) => {
    return Math.round(progress);
  };

  const handlePlay = (e: React.MouseEvent, bookId: string) => {
    e.preventDefault();
    e.stopPropagation();
    playAudiobook(bookId);
  };

  const handleCardClick = (bookId: string) => {
    navigate(`/audiobook/${bookId}`);
  };

  if (loading) {
    return (
      <CustomerLayout>
        <div className="min-h-screen bg-gradient-to-b from-blue-900sky-50 via-blue-50 to-blue-900sky-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-400"></div>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="bg-gradient-to-b from-blue-900sky-50 via-blue-50 to-blue-900sky-50 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">My Library</h1>
              <p className="text-slate-800/70 mt-1">{library.length} audiobooks</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-lg transition ${
                  viewMode === "grid"
                    ? "bg-blue-50/50 text-blue-600"
                    : "bg-blue-50/30 text-slate-800 hover:bg-blue-50/40"
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-lg transition ${
                  viewMode === "list"
                    ? "bg-blue-50/50 text-blue-600"
                    : "bg-blue-50/30 text-slate-800 hover:bg-blue-50/40"
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Filter Only */}
          <div className="mb-6">
            <select
              value={filterGenre}
              onChange={(e) => setFilterGenre(e.target.value)}
              className="bg-blue-50/50 text-slate-800 rounded-xl px-6 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-auto min-w-[200px] cursor-pointer hover:bg-blue-50/60 transition"
            >
              {genres.map((genre) => (
                <option key={genre} value={genre} className="bg-blue-900sky-50">
                  {genre === "all" ? "All Genres" : genre}
                </option>
              ))}
            </select>
          </div>

          {/* Empty State */}
          {filteredLibrary.length === 0 && (
            <div className="text-center py-20">
              <BookOpen className="w-16 h-16 text-blue-100 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-800 mb-2">
                {filterGenre !== "all"
                  ? "No audiobooks found"
                  : "Your library is empty"}
              </h3>
              <p className="text-slate-800/70 mb-6">
                {filterGenre !== "all"
                  ? "Try selecting a different genre"
                  : "Start exploring and add audiobooks to your library"}
              </p>
              {filterGenre === "all" && (
                <button
                  onClick={() => navigate("/audiobooks")}
                  className="bg-blue-600 text-slate-800 px-6 py-2 rounded-lg hover:bg-cyan-600 transition"
                >
                  Browse Audiobooks
                </button>
              )}
            </div>
          )}

          {/* Grid View */}
          {viewMode === "grid" && filteredLibrary.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredLibrary.map((item) => (
                <div
                  key={item._id}
                  onClick={() => handleCardClick(item.audiobookId._id)}
                  className="bg-blue-50/30 backdrop-blur-sm rounded-xl overflow-hidden hover:shadow-xl hover:shadow-blue-500/10 transition group cursor-pointer"
                >
                  <div className="relative h-64 bg-blue-900sky-50">
                    <img
                      src={`${baseUrl}${item.audiobookId.coverImage}`}
                      alt={item.audiobookId.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition"
                      onError={(e) => {
                        e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%236366f1"/%3E%3C/svg%3E';
                      }}
                    />

                    {/* Progress Bar */}
                    {item.progress > 0 && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-200">
                        <div
                          className="h-full bg-blue-500"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {/* Play Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                      <button
                        onClick={(e) => handlePlay(e, item.audiobookId._id)}
                        className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center transform group-hover:scale-110 transition hover:bg-cyan-600"
                      >
                        <Play className="w-8 h-8 text-slate-800 ml-1" fill="currentColor" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="text-slate-800 font-semibold mb-1 line-clamp-1">
                      {item.audiobookId.title}
                    </h3>
                    <p className="text-slate-800/70 text-sm mb-2 line-clamp-1">
                      {item.audiobookId.author}
                    </p>

                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-1 text-slate-800/60">
                        <Clock className="w-4 h-4" />
                        <span>{formatDuration(item.audiobookId.duration)}</span>
                      </div>
                      {item.progress > 0 && (
                        <span className="text-indigo-400 font-medium">
                          {formatProgress(item.progress)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* List View */}
          {viewMode === "list" && filteredLibrary.length > 0 && (
            <div className="space-y-4">
              {filteredLibrary.map((item) => (
                <div
                  key={item._id}
                  onClick={() => handleCardClick(item.audiobookId._id)}
                  className="bg-blue-50/30 backdrop-blur-sm rounded-xl p-4 hover:bg-blue-50/40 transition cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                      <img
                        src={`${baseUrl}${item.audiobookId.coverImage}`}
                        alt={item.audiobookId.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80"%3E%3Crect width="80" height="80" fill="%236366f1"/%3E%3C/svg%3E';
                        }}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-slate-800 font-semibold mb-1 truncate">
                        {item.audiobookId.title}
                      </h3>
                      <p className="text-slate-800/70 text-sm mb-2 truncate">
                        {item.audiobookId.author}
                      </p>

                      {/* Progress Bar */}
                      {item.progress > 0 && (
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                          <span className="text-slate-800/70 text-sm font-medium">
                            {formatProgress(item.progress)}%
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-6 text-slate-800/70 text-sm">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>{formatDuration(item.audiobookId.duration)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-400" fill="currentColor" />
                        <span className="text-slate-800">{item.audiobookId.rating.toFixed(1)}</span>
                      </div>
                    </div>

                    <button
                      onClick={(e) => handlePlay(e, item.audiobookId._id)}
                      className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center hover:bg-cyan-600 transition flex-shrink-0"
                    >
                      <Play className="w-6 h-6 text-slate-800 ml-1" fill="currentColor" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
};

export default Library;