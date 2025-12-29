import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search as SearchIcon, X, Clock, TrendingUp, Star } from 'lucide-react';
import axios from 'axios';

const Search = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<any[]>([]);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const [trending, setTrending] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const saved = localStorage.getItem('recentSearches');
        if (saved) {
            setRecentSearches(JSON.parse(saved));
        }
        fetchTrending();
    }, []);

    useEffect(() => {
        if (searchTerm.length > 2) {
            const timer = setTimeout(() => {
                performSearch();
            }, 500);
            return () => clearTimeout(timer);
        } else {
            setResults([]);
        }
    }, [searchTerm]);

    const fetchTrending = async () => {
        try {
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/audiobooks?sortBy=popular&limit=5`);
            setTrending(response.data.data.audiobooks);
        } catch (error) {
            console.error('Error fetching trending:', error);
        }
    };

    const performSearch = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/audiobooks?search=${searchTerm}`);
            setResults(response.data.data.audiobooks);
        } catch (error) {
            console.error('Error searching:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (term: string) => {
        setSearchTerm(term);
        if (term && !recentSearches.includes(term)) {
            const updated = [term, ...recentSearches.slice(0, 9)];
            setRecentSearches(updated);
            localStorage.setItem('recentSearches', JSON.stringify(updated));
        }
    };

    const clearRecentSearches = () => {
        setRecentSearches([]);
        localStorage.removeItem('recentSearches');
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50">
            {/* Search Header */}
            <div className="bg-blue-50/50 shadow-xl, border-slate-200 sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <div className="relative">
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-700" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search audiobooks, authors, genres..."
                            className="w-full pl-10 pr-10 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            autoFocus
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-700 hover:text-slate-800"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 py-6">
                {/* Search Results */}
                {searchTerm && results.length > 0 && (
                    <div>
                        <h2 className="text-xl font-bold text-slate-800 mb-4">Search Results</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                            {results.map((book) => (
                                <Link
                                    key={book._id}
                                    to={`/audiobook/${book._id}`}
                                    className="bg-blue-50/50 rounded-lg shadow-xl, border-slate-200 overflow-hidden hover:shadow-xl, border-slate-200 transition-shadow"
                                >
                                    <div className="aspect-square bg-gradient-to-br from-blue-600 to-cyan-500"></div>
                                    <div className="p-4">
                                        <h3 className="font-semibold text-slate-800 mb-1 line-clamp-2">{book.title}</h3>
                                        <p className="text-sm text-slate-600 line-clamp-1">{book.author}</p>
                                        <div className="flex items-center justify-between mt-2">
                                            <div className="flex items-center">
                                                <Star className="w-4 h-4 text-amber-500 fill-current" />
                                                <span className="text-sm ml-1 text-slate-800">{book.rating || 0}</span>
                                            </div>
                                            <span className="text-blue-600 font-semibold text-sm">
                                                {book.isFree ? 'Free' : `$${book.price}`}
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {/* Loading */}
                {loading && (
                    <div className="flex justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                    </div>
                )}

                {/* No Results */}
                {searchTerm && !loading && results.length === 0 && (
                    <div className="text-center py-12">
                        <SearchIcon className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-slate-800 mb-2">No results found</h2>
                        <p className="text-slate-600">Try searching with different keywords</p>
                    </div>
                )}

                {/* Recent Searches */}
                {!searchTerm && recentSearches.length > 0 && (
                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-bold text-slate-800">Recent Searches</h2>
                            <button
                                onClick={clearRecentSearches}
                                className="text-sm text-blue-600 hover:text-blue-700"
                            >
                                Clear All
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {recentSearches.map((term, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleSearch(term)}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-50/50 rounded-full shadow-xl, border-slate-200 hover:shadow-xl, border-slate-200 transition-shadow"
                                >
                                    <Clock className="w-4 h-4 text-slate-700" />
                                    <span className="text-slate-800">{term}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Trending */}
                {!searchTerm && trending.length > 0 && (
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <TrendingUp className="w-5 h-5 text-blue-600" />
                            <h2 className="text-xl font-bold text-slate-800">Trending Now</h2>
                        </div>
                        <div className="space-y-4">
                            {trending.map((book, index) => (
                                <Link
                                    key={book._id}
                                    to={`/audiobook/${book._id}`}
                                    className="flex items-center gap-4 bg-blue-50/50 rounded-lg shadow-xl, border-slate-200 p-4 hover:shadow-xl, border-slate-200 transition-shadow"
                                >
                                    <span className="text-2xl font-bold text-slate-700 w-8">{index + 1}</span>
                                    <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-lg flex-shrink-0"></div>
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-slate-800">{book.title}</h3>
                                        <p className="text-sm text-slate-600">{book.author}</p>
                                    </div>
                                    <div className="flex items-center">
                                        <Star className="w-4 h-4 text-amber-500 fill-current mr-1" />
                                        <span className="text-sm font-medium text-slate-800">{book.rating || 0}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Search;
