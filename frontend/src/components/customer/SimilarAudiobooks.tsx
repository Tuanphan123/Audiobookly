import React from 'react';
import { Link } from 'react-router-dom';

interface Audiobook {
    _id: string;
    title: string;
    author: string;
    coverImage: string;
    price: number;
    isFree: boolean;
    rating: number;
}

interface SimilarAudiobooksProps {
    books: Audiobook[];
}

const SimilarAudiobooks: React.FC<SimilarAudiobooksProps> = ({ books }) => {
    const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price).replace(/\s/g, '');
  };

    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

    return (
        <div className="mt-16">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Audiobook tương tự</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
                {books.map((book) => (
                    <Link
                        key={book._id}
                        to={`/audiobook/${book._id}`}
                        className="group"
                    >
                        <div className="bg-blue-50/30 backdrop-blur-sm rounded-xl overflow-hidden hover:bg-blue-50 shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105">
                            {/* Book Cover */}
                            <div className="relative aspect-[1/1] bg-sky-50 overflow-hidden">
                                <img
                                    src={`${baseUrl}${book.coverImage}`}
                                    alt={book.title}
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                                    onError={(e) => {
                                        e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%234f46e5"/%3E%3C/svg%3E';
                                    }}
                                />

                                {/* Overlay khi hover */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                    <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                                        <button className="bg-blue-600 text-slate-800 px-4 py-2 rounded-lg font-semibold text-sm flex items-center gap-2 shadow-lg">
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                                            </svg>
                                            Xem ngay
                                        </button>
                                    </div>
                                </div>

                                {/* Badges */}
                                <div className="absolute top-2 left-2 flex flex-col gap-1">
                                    {book.isFree && (
                                        <span className="bg-emerald-500 text-slate-800 text-xs px-2 py-1 rounded-full font-semibold shadow-lg">
                                            Miễn phí
                                        </span>
                                    )}
                                    {book.rating >= 4.5 && (
                                        <span className="bg-amber-500 text-slate-800 text-xs px-2 py-1 rounded-full font-semibold shadow-lg">
                                            ⭐ Hot
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Book Info */}
                            <div className="p-3 md:p-4">
                                <h3 className="text-slate-800 font-semibold text-sm md:text-base mb-1 line-clamp-2 group-hover:text-blue-600 transition">
                                    {book.title}
                                </h3>
                                <p className="text-slate-800/60 text-xs md:text-sm mb-2 line-clamp-1">{book.author}</p>

                                <div className="flex items-center justify-between">
                                    {/* Rating */}
                                    <div className="flex items-center gap-1">
                                        <svg className="w-3 h-3 md:w-4 md:h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                        </svg>
                                        <span className="text-slate-800 text-xs md:text-sm font-medium">{book.rating.toFixed(1)}</span>
                                    </div>

                                    {/* Price */}
                                    <span className="text-blue-600 font-bold text-xs md:text-sm">
                                        {book.isFree ? 'Miễn phí' : formatPrice(book.price)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default SimilarAudiobooks;
