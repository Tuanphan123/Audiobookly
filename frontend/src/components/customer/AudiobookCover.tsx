// src/components/customer/AudiobookCover.tsx

import React from 'react';

interface Audiobook {
    _id: string;
    title: string;
    author: string;
    narrator: string;
    coverImage: string;
    price: number;
    isFree: boolean;
    rating: number;
}

interface AudiobookCoverProps {
    audiobook: Audiobook;
    hasAccess: boolean;
    isInWishlist: boolean;
    isOwnAudiobook?: boolean; // ✅ THÊM prop mới
    onAddToCart: () => void;
    onAddToLibrary: () => void;
    onNavigateToPlayer: () => void;
    onToggleWishlist: () => void;
}

const AudiobookCover: React.FC<AudiobookCoverProps> = ({
    audiobook,
    hasAccess,
    isInWishlist,
    isOwnAudiobook = false, // ✅ Default false
    onAddToCart,
    onAddToLibrary,
    onNavigateToPlayer,
    onToggleWishlist
}) => {

    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
    const [imageKey, setImageKey] = React.useState(Date.now());
    
    React.useEffect(() => {
        setImageKey(Date.now());
    }, [audiobook._id, audiobook.coverImage]);
    
    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
    };

    return (
        <>
            {/* Cover Image */}
            <div className="relative group">
                <img
                    src={`${baseUrl}${audiobook.coverImage}`}
                    alt={audiobook.title}
                    className="w-full rounded-2xl shadow-2xl"
                    onError={(e) => {
                        e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%234f46e5"/%3E%3C/svg%3E';
                    }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition">
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                        {/* ✅ LOGIC MỚI: Ưu tiên isOwnAudiobook */}
                        {isOwnAudiobook || hasAccess || audiobook.isFree ? (
                            <button
                                onClick={onNavigateToPlayer}
                                className={`${
                                    isOwnAudiobook 
                                        ? 'bg-green-600 hover:bg-green-700' 
                                        : 'bg-blue-600 hover:bg-cyan-600'
                                } text-slate-800 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:shadow-xl transition`}
                            >
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                                </svg>
                                {isOwnAudiobook ? 'Nghe audiobook của bạn' : 'Nghe ngay'}
                            </button>
                        ) : (
                            <button
                                onClick={onAddToCart}
                                className="bg-blue-600 text-slate-800 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:shadow-xl transition hover:bg-cyan-600"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                Thêm vào giỏ hàng
                            </button>
                        )}
                    </div>
                </div>
                
                {/* ✅ Badge cho audiobook của author */}
                {isOwnAudiobook && (
                    <div className="absolute top-4 left-4">
                        <span className="bg-emerald-500 text-slate-800 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Của bạn
                        </span>
                    </div>
                )}
                
                {/* Free badge - chỉ hiển thị nếu không phải audiobook của mình */}
                {!isOwnAudiobook && audiobook.isFree && (
                    <div className="absolute top-4 left-4">
                        <span className="bg-emerald-500 text-slate-800 px-3 py-1 rounded-full text-sm font-semibold">
                            Miễn phí
                        </span>
                    </div>
                )}
                
                {audiobook.rating >= 4.5 && (
                    <div className="absolute top-4 right-4">
                        <span className="bg-yellow-500 text-slate-800 px-3 py-1 rounded-full text-sm font-semibold">
                            Bestseller
                        </span>
                    </div>
                )}
            </div>

            {/* Price & Actions */}
            <div className="mt-6 space-y-4">
                <div className="bg-blue-600/10 backdrop-blur-sm rounded-xl p-6">
                    {/* ✅ Ẩn giá nếu là audiobook của mình */}
                    {!isOwnAudiobook && (
                        <div className="text-center mb-4">
                            {audiobook.isFree ? (
                                <span className="text-3xl font-bold text-emerald-600">Miễn phí</span>
                            ) : (
                                <div>
                                    <span className="text-3xl font-bold text-slate-800">{formatPrice(audiobook.price)}</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ✅ LOGIC MỚI cho buttons */}
                    {isOwnAudiobook ? (
                        // Author: Chỉ nút "Nghe ngay" màu xanh lá
                        <button
                            onClick={onNavigateToPlayer}
                            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-slate-800 py-3 rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 transition flex items-center justify-center gap-2 mb-3 shadow-lg"
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                            </svg>
                            Nghe ngay
                        </button>
                    ) : hasAccess ? (
                        // User đã mua
                        <button
                            onClick={onNavigateToPlayer}
                            className="w-full bg-green-600 text-slate-800 py-3 rounded-xl font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2 mb-3"
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
                            </svg>
                            Nghe ngay
                        </button>
                    ) : audiobook.isFree ? (
                        // Audiobook miễn phí
                        <button
                            onClick={onAddToLibrary}
                            className="w-full bg-green-600 text-slate-800 py-3 rounded-xl font-semibold hover:bg-green-700 transition flex items-center justify-center gap-2 mb-3"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Thêm vào thư viện
                        </button>
                    ) : (
                        // User chưa mua
                        <button
                            onClick={onAddToCart}
                            className="w-full bg-purple-600 text-slate-800 py-3 rounded-xl font-semibold hover:bg-purple-700 transition flex items-center justify-center gap-2 mb-3"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            Thêm vào giỏ hàng
                        </button>
                    )}

                    {/* Wishlist button */}
                    <button
                        onClick={onToggleWishlist}
                        className="w-full bg-blue-600/10 text-slate-800 py-3 rounded-xl font-semibold hover:bg-blue-600/20 transition flex items-center justify-center gap-2"
                    >
                        <svg
                            className="w-5 h-5"
                            fill={isInWishlist ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                        {isInWishlist ? 'Đã thêm vào yêu thích' : 'Thêm vào yêu thích'}
                    </button>
                </div>
            </div>
        </>
    );
};

export default AudiobookCover;