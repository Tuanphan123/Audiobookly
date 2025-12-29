import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../utils/axios';
import CustomerLayout from '../../layouts/CustomerLayout';

import {
    Heart,
    ShoppingCart,
    Trash2,
    Bell,
    BellOff,
    Share2,
    TrendingDown,
    ArrowLeft,
    Star,
    Clock,
    AlertCircle,
    Check,
    X,
    Eye
} from 'lucide-react';

interface Audiobook {
    _id: string;
    title: string;
    author: string;
    price: number;
    coverImage: string;
    genre: string;
    rating: number;
    totalReviews: number;
    duration: number;
    language: string;
    isFree: boolean;
}

interface WishlistItem {
    _id: string;
    audiobook: Audiobook;
    addedAt: string;
    notifyOnDiscount: boolean;
    originalPrice: number;
    currentPrice: number;
    hasDiscount: boolean;
    discountPercentage: number;
}

interface PriceAlert {
    _id: string;
    audiobookId: Audiobook;
    originalPrice: number;
    currentPrice: number;
    discountPercentage: number;
    createdAt: string;
    notified: boolean;
}

const Wishlist = () => {
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [alerts, setAlerts] = useState<PriceAlert[]>([]);
    const [loading, setLoading] = useState(true);
    const [shareUrl, setShareUrl] = useState('');
    const [showShareModal, setShowShareModal] = useState(false);
    const [showAlerts, setShowAlerts] = useState(false);
    const [copied, setCopied] = useState(false);
    const [processingIds, setProcessingIds] = useState<string[]>([]);

    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

    useEffect(() => {
        fetchWishlist();
        fetchAlerts();
    }, []);

    const fetchWishlist = async () => {
        try {
            const response = await apiClient.get('/wishlist');
            setItems(response.data.data.items);
        } catch (error: any) {
            console.error('Error fetching wishlist:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAlerts = async () => {
        try {
            const response = await apiClient.get('/wishlist/alerts');
            setAlerts(response.data.data);
        } catch (error) {
            console.error('Error fetching alerts:', error);
        }
    };

    const handleRemoveItem = async (itemId: string) => {
        if (!window.confirm('Remove this item from wishlist?')) return;

        setProcessingIds(prev => [...prev, itemId]);
        try {
            await apiClient.delete(`/wishlist/item/${itemId}`);
            setItems(items.filter(item => item._id !== itemId));
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to remove item');
        } finally {
            setProcessingIds(prev => prev.filter(id => id !== itemId));
        }
    };

    const handleToggleNotification = async (itemId: string) => {
        setProcessingIds(prev => [...prev, itemId]);
        try {
            const response = await apiClient.put(`/wishlist/item/${itemId}/notification`);
            setItems(items.map(item =>
                item._id === itemId
                    ? { ...item, notifyOnDiscount: response.data.data.notifyOnDiscount }
                    : item
            ));
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to update notification');
        } finally {
            setProcessingIds(prev => prev.filter(id => id !== itemId));
        }
    };

    const handleAddToCart = async (audiobookId: string) => {
        setProcessingIds(prev => [...prev, audiobookId]);
        try {
            await apiClient.post('/cart/add', { audiobookId, quantity: 1 });
            alert('Added to cart successfully!');
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to add to cart');
        } finally {
            setProcessingIds(prev => prev.filter(id => id !== audiobookId));
        }
    };

    const handleGenerateShareLink = async () => {
        try {
            const response = await apiClient.post('/wishlist/share');
            setShareUrl(response.data.data.shareUrl);
            setShowShareModal(true);
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to generate share link');
        }
    };

    const handleCopyLink = () => {
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleMarkAlertAsRead = async (alertId: string) => {
        try {
            await apiClient.put(`/wishlist/alerts/${alertId}/read`);
            setAlerts(alerts.filter(alert => alert._id !== alertId));
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to mark alert as read');
        }
    };

    const formatDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        return `${hours}h ${minutes}m`;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-cyan-600 border-solid mx-auto mb-4"></div>
                    <p className="text-slate-700-700-700 font-medium">Loading your wishlist...</p>
                </div>
            </div>
        );
    }

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 min-h-screen">
                {/* Header */}
                <div className="bg-blue-50/50 shadow-sm border-shadow-md sticky top-0 z-10">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Link
                                    to="/audiobooks"
                                    className="p-2 hover:bg-shadow-md rounded-full transition-colors"
                                >
                                    <ArrowLeft className="w-5 h-5 text-slate-700-700-700" />
                                </Link>
                                <div className="flex items-center gap-3">
                                    <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl">
                                        <Heart className="w-6 h-6 text-slate-700-700-700 fill-current" />
                                    </div>
                                    <div>
                                        <h1 className="text-2xl font-bold text-slate-700-700-700">My Wishlist</h1>
                                        <p className="text-sm text-slate-700-700-700">{items.length} items saved</p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                {alerts.length > 0 && (
                                    <button
                                        onClick={() => setShowAlerts(!showAlerts)}
                                        className="relative px-4 py-2 bg-amber-500/100/20 text-amber-700 rounded-xl hover:bg-amber-500/100/30 transition-all flex items-center gap-2 font-medium"
                                    >
                                        <AlertCircle className="w-5 h-5" />
                                        Price Alerts
                                        <span className="absolute -top-1 -right-1 bg-amber-500/100/200 text-slate-700-700-700 text-xs w-5 h-5 rounded-full flex items-center justify-center">
                                            {alerts.length}
                                        </span>
                                    </button>
                                )}

                                {items.length > 0 && (
                                    <button
                                        onClick={handleGenerateShareLink}
                                        className="px-4 py-2 bg-cyan-600 text-slate-700-700-700 rounded-xl hover:bg-cyan-600 transition-all flex items-center gap-2 font-medium"
                                    >
                                        <Share2 className="w-5 h-5" />
                                        Share Wishlist
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Price Alerts Panel */}
                    {showAlerts && alerts.length > 0 && (
                        <div className="mb-6 bg-blue-50/50 rounded-2xl shadow-lg border-2 border-shadow-lg overflow-hidden animate-fade-in">
                            <div className="bg-gradient-to-r from-amber-500 to-amber-500 px-6 py-4 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <TrendingDown className="w-6 h-6 text-slate-700-700-700" />
                                    <h2 className="text-xl font-bold text-slate-700-700-700">Price Drop Alerts</h2>
                                </div>
                                <button
                                    onClick={() => setShowAlerts(false)}
                                    className="p-2 hover:bg-blue-50/50/20 rounded-lg transition-colors"
                                >
                                    <X className="w-5 h-5 text-slate-700-700-700" />
                                </button>
                            </div>

                            <div className="p-6 space-y-4">
                                {alerts.map((alert) => (
                                    <div
                                        key={alert._id}
                                        className="flex items-center gap-4 p-4 bg-amber-500/100/20 rounded-xl border border-shadow-lg"
                                    >
                                        <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                                            <img
                                                src={`${baseUrl}${alert.audiobookId.coverImage}`}
                                                alt={alert.audiobookId.title}
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64"%3E%3Crect width="64" height="64" fill="%23a855f7"/%3E%3C/svg%3E';
                                                }}
                                            />
                                        </div>

                                        <div className="flex-1">
                                            <h3 className="font-semibold text-slate-700-700-700 mb-1">
                                                {alert.audiobookId.title}
                                            </h3>
                                            <div className="flex items-center gap-3 text-sm">
                                                <span className="text-slate-700-700-700 line-through">
                                                    {alert.originalPrice.toLocaleString('vi-VN')}₫
                                                </span>
                                                <span className="text-amber-700 font-bold">
                                                    {alert.currentPrice.toLocaleString('vi-VN')}₫
                                                </span>
                                                <span className="px-2 py-1 bg-amber-500/100/200 text-slate-700-700-700 rounded-full text-xs font-bold">
                                                    {alert.discountPercentage}% OFF
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => handleAddToCart(alert.audiobookId._id)}
                                                className="px-4 py-2 bg-amber-500/100/200 text-slate-700-700-700 rounded-lg hover:bg-orange-600 transition-colors font-medium"
                                            >
                                                Add to Cart
                                            </button>
                                            <button
                                                onClick={() => handleMarkAlertAsRead(alert._id)}
                                                className="p-2 hover:bg-amber-100 rounded-lg transition-colors"
                                            >
                                                <Check className="w-5 h-5 text-amber-700" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Empty State */}
                    {items.length === 0 ? (
                        <div className="bg-blue-50/50 rounded-2xl shadow-lg p-12 text-center">
                            <div className="max-w-md mx-auto">
                                <div className="w-24 h-24 bg-gradient-to-br from-cyan-100 to-cyan-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <Heart className="w-12 h-12 text-blue-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-slate-700-700-700 mb-3">
                                    Your Wishlist is Empty
                                </h2>
                                <p className="text-slate-700-700-700 mb-8">
                                    Start adding audiobooks you love and get notified when prices drop!
                                </p>
                                <Link
                                    to="/audiobooks"
                                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-600 to-cyan-600 text-slate-700-700-700 rounded-xl hover:from-indigo-700 hover:to-blue-700 transition-all font-medium"
                                >
                                    Browse Audiobooks
                                </Link>
                            </div>
                        </div>
                    ) : (
                        // Thay thế phần render items trong Wishlist.tsx

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {items
                                .filter(item => item.audiobook) // ✅ Lọc bỏ items không có audiobook
                                .map((item) => (
                                    <div
                                        key={item._id}
                                        className="bg-blue-50/50 rounded-xl shadow-md overflow-hidden hover:bg-blue-50/70 transition-all duration-300 group relative"
                                    >
                                        {/* Discount Badge */}
                                        {item.hasDiscount && (
                                            <div className="absolute top-2 right-2 z-10 px-2 py-0.5 bg-gradient-to-r from-amber-500 to-amber-500 text-slate-700-700-700 rounded-full text-xs font-bold shadow-lg">
                                                {item.discountPercentage}% OFF
                                            </div>
                                        )}

                                        <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-cyan-100 to-cyan-100">
                                            <img
                                                src={`${baseUrl}${item.audiobook.coverImage}`}
                                                alt={item.audiobook.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                onError={(e) => {
                                                    e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%23a855f7"/%3E%3C/svg%3E';
                                                }}
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                                            {/* Quick Actions Overlay */}
                                            <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                <Link
                                                    to={`/audiobook/${item.audiobook._id}`}
                                                    className="p-2 bg-blue-50/50 rounded-full shadow-lg hover:bg-shadow-md transition-colors"
                                                >
                                                    <Eye className="w-4 h-4 text-slate-700-700-700" />
                                                </Link>
                                                <button
                                                    onClick={() => handleAddToCart(item.audiobook._id)}
                                                    disabled={processingIds.includes(item.audiobook._id)}
                                                    className="p-2 bg-cyan-600 rounded-full shadow-lg hover:bg-cyan-600 transition-colors disabled:opacity-50"
                                                >
                                                    {processingIds.includes(item.audiobook._id) ? (
                                                        <div className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                                                    ) : (
                                                        <ShoppingCart className="w-4 h-4 text-slate-700-700-700" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Content */}
                                        <div className="p-3">
                                            {/* Title & Author */}
                                            <Link to={`/audiobook/${item.audiobook._id}`}>
                                                <h3 className="font-semibold text-slate-700-700-700 text-sm mb-0.5 hover:text-blue-600 transition-colors line-clamp-1">
                                                    {item.audiobook.title}
                                                </h3>
                                            </Link>
                                            <p className="text-xs text-slate-700-700-700 mb-2 line-clamp-1">
                                                {item.audiobook.author}
                                            </p>

                                            {/* Rating & Genre */}
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="flex items-center gap-0.5 text-xs">
                                                    <Star className="w-3 h-3 text-yellow-400 fill-current" />
                                                    <span className="font-semibold text-slate-700-700-700">
                                                        {item.audiobook.rating.toFixed(1)}
                                                    </span>
                                                </div>
                                                <span className="px-1.5 py-0.5 bg-cyan-100 text-blue-600 rounded text-xs font-medium">
                                                    {item.audiobook.genre}
                                                </span>
                                            </div>

                                            {/* Duration */}
                                            <div className="flex items-center gap-1 text-xs text-slate-700-700-700 mb-2">
                                                <Clock className="w-3 h-3" />
                                                <span>{formatDuration(item.audiobook.duration)}</span>
                                            </div>

                                            {/* Price */}
                                            <div className="mb-2">
                                                {item.hasDiscount ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-xs text-slate-700-700-700 line-through">
                                                            {item.originalPrice.toLocaleString('vi-VN')}₫
                                                        </span>
                                                        <span className="text-lg font-bold text-amber-700">
                                                            {item.currentPrice.toLocaleString('vi-VN')}₫
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="text-lg font-bold text-slate-700-700-700">
                                                        {item.currentPrice.toLocaleString('vi-VN')}₫
                                                    </div>
                                                )}
                                            </div>

                                            {/* Actions */}
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    onClick={() => handleAddToCart(item.audiobook._id)}
                                                    disabled={processingIds.includes(item.audiobook._id)}
                                                    className="flex-1 py-1.5 bg-gradient-to-r from-cyan-600 to-cyan-600 text-slate-700-700-700 rounded-lg hover:from-indigo-700 hover:to-blue-700 transition-all text-xs font-medium flex items-center justify-center gap-1 disabled:opacity-50"
                                                >
                                                    {processingIds.includes(item.audiobook._id) ? (
                                                        <div className="w-3 h-3 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                                                    ) : (
                                                        <>
                                                            <ShoppingCart className="w-3 h-3" />
                                                            Add
                                                        </>
                                                    )}
                                                </button>

                                                <button
                                                    onClick={() => handleToggleNotification(item._id)}
                                                    disabled={processingIds.includes(item._id)}
                                                    className={`p-1.5 rounded-lg transition-all ${item.notifyOnDiscount
                                                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-100'
                                                            : 'bg-shadow-md text-slate-700-700-700 hover:bg-slate-300'
                                                        } disabled:opacity-50`}
                                                    title={item.notifyOnDiscount ? 'Notifications On' : 'Notifications Off'}
                                                >
                                                    {processingIds.includes(item._id) ? (
                                                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                                    ) : item.notifyOnDiscount ? (
                                                        <Bell className="w-4 h-4" />
                                                    ) : (
                                                        <BellOff className="w-4 h-4" />
                                                    )}
                                                </button>

                                                <button
                                                    onClick={() => handleRemoveItem(item._id)}
                                                    disabled={processingIds.includes(item._id)}
                                                    className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all disabled:opacity-50"
                                                    title="Remove from wishlist"
                                                >
                                                    {processingIds.includes(item._id) ? (
                                                        <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                                                    ) : (
                                                        <Trash2 className="w-4 h-4" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                        </div>
                    )}
                </div>

                {/* Share Modal */}
                {showShareModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
                        <div className="bg-blue-50/50 rounded-2xl shadow-2xl max-w-md w-full p-6">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-cyan-100 rounded-lg">
                                        <Share2 className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <h2 className="text-xl font-bold text-slate-700-700-700">Share Wishlist</h2>
                                </div>
                                <button
                                    onClick={() => {
                                        setShowShareModal(false);
                                        setCopied(false);
                                    }}
                                    className="p-2 hover:bg-shadow-md rounded-lg transition-colors"
                                >
                                    <X className="w-5 h-5 text-slate-700-700-700" />
                                </button>
                            </div>

                            <p className="text-slate-700-700-700 mb-4">
                                Share your wishlist with friends and family!
                            </p>

                            <div className="flex items-center gap-2 mb-4">
                                <input
                                    type="text"
                                    value={shareUrl}
                                    readOnly
                                    className="flex-1 px-4 py-3 bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 border border-slate-300 rounded-xl text-sm text-slate-700-700-700"
                                />
                                <button
                                    onClick={handleCopyLink}
                                    className={`px-4 py-3 rounded-xl transition-all font-medium ${copied
                                        ? 'bg-emerald-500 text-slate-700'
                                        : 'bg-cyan-600 text-slate-700 hover:bg-cyan-600'
                                        }`}
                                >
                                    {copied ? (
                                        <Check className="w-5 h-5" />
                                    ) : (
                                        'Copy'
                                    )}
                                </button>
                            </div>

                            {copied && (
                                <div className="flex items-center gap-2 text-emerald-400 text-sm">
                                    <Check className="w-4 h-4" />
                                    <span>Link copied to clipboard!</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </CustomerLayout>
    );
};

export default Wishlist;
