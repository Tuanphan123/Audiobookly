import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { User, MapPin, Calendar, BookOpen, Facebook, Twitter, Instagram, Globe, Phone, Star, Headphones } from 'lucide-react';
import apiClient from '../../utils/axios';
import CustomerLayout from '../../layouts/CustomerLayout';

interface Author {
    _id: string;
    userId: {
        _id: string;
        name: string;
        email: string;
        avatar?: string;
    };
    bio?: string;
    phone?: string;
    location?: string;
    specialization?: string;
    yearsOfExperience?: number;
    socialLinks?: {
        facebook?: string;
        twitter?: string;
        instagram?: string;
        website?: string;
    };
    stats?: {
        totalAudiobooks: number;
        totalFollowers: number;
        totalListens: number;
        averageRating: number;
    };
}

interface Audiobook {
    _id: string;
    title: string;
    coverImage: string;
    price: number;
    isFree: boolean;
    rating: number;
    totalReviews: number;
    totalListens: number;
    duration: number;
    genre: string;
    description: string;
}

const AuthorDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [author, setAuthor] = useState<Author | null>(null);
    const [audiobooks, setAudiobooks] = useState<Audiobook[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAuthorData();
    }, [id]);

    const loadAuthorData = async () => {
        try {
            setLoading(true);
            
            // Load author profile
            const authorResponse = await apiClient.get(`/authors/${id}`);
            if (authorResponse.data.success) {
                setAuthor(authorResponse.data.data);
            }

            // Load author's audiobooks
            const audiobooksResponse = await apiClient.get(`/audiobooks?author=${id}`);
            if (audiobooksResponse.data.success) {
                setAudiobooks(audiobooksResponse.data.data.audiobooks || []);
            }
        } catch (error) {
            console.error('Error loading author:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
            </CustomerLayout>
        );
    }

    if (!author) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-slate-800 mb-4">Không tìm thấy tác giả</h2>
                        <Link to="/audiobooks" className="text-blue-600 hover:text-slate-800">
                            Quay lại danh sách
                        </Link>
                    </div>
                </div>
            </CustomerLayout>
        );
    }

    const avatarUrl = author.userId.avatar 
        ? `${import.meta.env.VITE_API_URL}${author.userId.avatar}?t=${Date.now()}`
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(author.userId.name)}&size=128&background=8b5cf6&color=fff`;

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 min-h-screen">
                {/* Breadcrumb */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <nav className="flex items-center gap-2 text-sm text-slate-600">
                        <Link to="/home" className="hover:text-slate-800">Trang chủ</Link>
                        <span>/</span>
                        <Link to="/audiobooks" className="hover:text-slate-800">Audiobooks</Link>
                        <span>/</span>
                        <span className="text-slate-800">Tác giả: {author.userId.name}</span>
                    </nav>
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Author Header */}
                    <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl shadow-2xl p-6 sm:p-8 mb-8 text-slate-800">
                        <div className="flex flex-col md:flex-row items-start gap-6">
                            <div className="flex-shrink-0">
                                <img
                                    src={avatarUrl}
                                    alt={author.userId.name}
                                    className="w-32 h-32 rounded-full border-4 border-slate-800 shadow-xl object-cover"
                                    onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(author.userId.name)}&size=128&background=8b5cf6&color=fff`;
                                    }}
                                />
                            </div>

                            <div className="flex-1">
                                <h1 className="text-3xl sm:text-4xl font-bold mb-2">{author.userId.name}</h1>
                                {author.specialization && (
                                    <p className="text-purple-100 mb-4 text-base sm:text-lg">{author.specialization}</p>
                                )}

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-6">
                                    <div className="bg-slate-800/10 shadow-lg-sm rounded-lg p-3 text-center">
                                        <div className="text-xl sm:text-2xl font-bold">{author.stats?.totalAudiobooks || 0}</div>
                                        <div className="text-xs sm:text-sm text-purple-100">Audiobooks</div>
                                    </div>
                                    <div className="bg-slate-800/10 shadow-lg-sm rounded-lg p-3 text-center">
                                        <div className="text-xl sm:text-2xl font-bold">{author.stats?.totalFollowers?.toLocaleString() || 0}</div>
                                        <div className="text-xs sm:text-sm text-purple-100">Followers</div>
                                    </div>
                                    <div className="bg-slate-800/10 shadow-lg-sm rounded-lg p-3 text-center">
                                        <div className="text-xl sm:text-2xl font-bold">{author.stats?.totalListens?.toLocaleString() || 0}</div>
                                        <div className="text-xs sm:text-sm text-purple-100">Lượt nghe</div>
                                    </div>
                                    <div className="bg-slate-800/10 shadow-lg-sm rounded-lg p-3 text-center">
                                        <div className="text-xl sm:text-2xl font-bold">{author.stats?.averageRating?.toFixed(1) || 0}</div>
                                        <div className="text-xs sm:text-sm text-purple-100">Đánh giá TB</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
                        {/* Left Column - Author Info */}
                        <div className="lg:col-span-1 space-y-6">
                            {/* Biography */}
                            {author.bio && (
                                <div className="bg-blue-50/50 shadow-lg-sm rounded-xl p-6 border border-slate-800/10">
                                    <h2 className="flex items-center gap-2 text-xl font-bold text-slate-800 mb-4">
                                        <BookOpen className="w-5 h-5 text-blue-500" />
                                        Giới thiệu
                                    </h2>
                                    <p className="text-slate-800/80 leading-relaxed slate-800space-pre-wrap text-sm sm:text-base">
                                        {author.bio}
                                    </p>
                                </div>
                            )}

                            {/* Personal Info */}
                            <div className="bg-blue-50/50 shadow-lg-sm rounded-xl p-6 border border-slate-800/10">
                                <h2 className="flex items-center gap-2 text-xl font-bold text-slate-800 mb-4">
                                    <User className="w-5 h-5 text-blue-500" />
                                    Thông tin cá nhân
                                </h2>
                                <div className="space-y-3">
                                    {author.location && (
                                        <div className="flex items-center gap-3 text-slate-800/80 text-sm sm:text-base">
                                            <MapPin className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                            <span>{author.location}</span>
                                        </div>
                                    )}
                                    {author.yearsOfExperience && (
                                        <div className="flex items-center gap-3 text-slate-800/80 text-sm sm:text-base">
                                            <Calendar className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                            <span>{author.yearsOfExperience} năm kinh nghiệm</span>
                                        </div>
                                    )}
                                    {author.phone && (
                                        <div className="flex items-center gap-3 text-slate-800/80 text-sm sm:text-base">
                                            <Phone className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                            <span>{author.phone}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Social Links */}
                            {author.socialLinks && Object.values(author.socialLinks).some(link => link) && (
                                <div className="bg-blue-50/50 shadow-lg-sm rounded-xl p-6 border border-slate-800/10">
                                    <h2 className="flex items-center gap-2 text-xl font-bold text-slate-800 mb-4">
                                        <Globe className="w-5 h-5 text-blue-500" />
                                        Mạng xã hội
                                    </h2>
                                    <div className="space-y-3">
                                        {author.socialLinks.facebook && (
                                            <a
                                                href={author.socialLinks.facebook}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 text-slate-800/80 hover:text-slate-800 transition text-sm sm:text-base"
                                            >
                                                <Facebook className="w-5 h-5 text-blue-600 flex-shrink-0" />
                                                <span className="truncate">Facebook</span>
                                            </a>
                                        )}
                                        {author.socialLinks.twitter && (
                                            <a
                                                href={author.socialLinks.twitter}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 text-slate-800/80 hover:text-slate-800 transition text-sm sm:text-base"
                                            >
                                                <Twitter className="w-5 h-5 text-sky-600 flex-shrink-0" />
                                                <span className="truncate">Twitter / X</span>
                                            </a>
                                        )}
                                        {author.socialLinks.instagram && (
                                            <a
                                                href={author.socialLinks.instagram}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 text-slate-800/80 hover:text-slate-800 transition text-sm sm:text-base"
                                            >
                                                <Instagram className="w-5 h-5 text-pink-600 flex-shrink-0" />
                                                <span className="truncate">Instagram</span>
                                            </a>
                                        )}
                                        {author.socialLinks.website && (
                                            <a
                                                href={author.socialLinks.website}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 text-slate-800/80 hover:text-slate-800 transition text-sm sm:text-base"
                                            >
                                                <Globe className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                                                <span className="truncate">Website</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Right Column - Audiobooks */}
                        <div className="lg:col-span-2">
                            <div className="bg-blue-50/50 shadow-lg-sm rounded-xl p-6 border border-slate-800/10">
                                <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mb-6">
                                    Audiobooks của tác giả ({audiobooks.length})
                                </h2>

                                {audiobooks.length === 0 ? (
                                    <div className="text-center py-12">
                                        <BookOpen className="w-16 h-16 text-white mx-auto mb-4" />
                                        <p className="text-slate-800/60">Chưa có audiobook nào</p>
                                    </div>
                                ) : (
                                    <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
                                        {audiobooks.map((book) => (
                                            <Link
                                                key={book._id}
                                                to={`/audiobooks/${book._id}`}
                                                className="bg-blue-50/30 rounded-lg overflow-hidden hover:bg-blue-50/50 transition group"
                                            >
                                                <div className="relative aspect-square">
                                                    <img
                                                        src={`${import.meta.env.VITE_API_URL}${book.coverImage}`}
                                                        alt={book.title}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                                        onError={(e) => {
                                                            const target = e.target as HTMLImageElement;
                                                            target.src = 'https://via.placeholder.com/400x400?text=No+Cover';
                                                        }}
                                                    />
                                                    {book.isFree && (
                                                        <div className="absolute top-2 right-2 bg-emerald-500 text-slate-800 px-2 py-1 rounded text-xs font-bold">
                                                            MIỄN PHÍ
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="p-4">
                                                    <h3 className="text-slate-800 font-semibold mb-2 line-clamp-2 group-hover:text-blue-600 transition text-sm sm:text-base">
                                                        {book.title}
                                                    </h3>

                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center gap-1 text-amber-500">
                                                            <Star className="w-4 h-4 fill-current" />
                                                            <span className="text-sm font-medium">{book.rating.toFixed(1)}</span>
                                                            <span className="text-white  text-xs">({book.totalReviews})</span>
                                                        </div>
                                                        <div className="flex items-center gap-1 text-slate-800/60 text-xs sm:text-sm">
                                                            <Headphones className="w-4 h-4" />
                                                            <span>{book.totalListens.toLocaleString()}</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between">
                                                        <span className="text-blue-600 text-xs font-medium">{book.genre}</span>
                                                        {book.isFree ? (
                                                            <span className="text-emerald-600 font-bold text-sm">Miễn phí</span>
                                                        ) : (
                                                            <span className="text-slate-800 font-bold text-sm">
                                                                {book.price.toLocaleString('vi-VN')} ₫
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </CustomerLayout>
    );
};

export default AuthorDetail;