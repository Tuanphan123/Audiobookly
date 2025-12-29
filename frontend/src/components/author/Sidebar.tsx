import { LayoutDashboard, BookOpen, DollarSign, Settings, LogOut, Home, Eye } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthorService from '../../services/AuthorService';

const Sidebar: React.FC = () => {
    const navigate = useNavigate();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [authorName, setAuthorName] = useState<string>('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadAuthorInfo = async () => {
            try {
                setLoading(true);
                console.log('📄 Loading author profile...');
                
                const authorData = await AuthorService.getProfile();
                console.log('🔥 Full Author data:', JSON.stringify(authorData, null, 2));
                
                const fetchedAuthorName = authorData.userId?.name || authorData.name;
                console.log('✅ Author name found:', fetchedAuthorName);
                
                if (fetchedAuthorName) {
                    setAuthorName(fetchedAuthorName);
                    console.log('💾 Author name saved to state:', fetchedAuthorName);
                    
                    // ✅ Test URL generation
                    const testUrl = `/author/${encodeURIComponent(fetchedAuthorName)}`;
                    console.log('🔗 Generated URL:', testUrl);
                } else {
                    console.error('❌ No author name found in data structure');
                }
            } catch (error) {
                console.error('❌ Error loading author info:', error);
            } finally {
                setLoading(false);
            }
        };

        loadAuthorInfo();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        navigate('/auth/login');
    };

    // ✅ Generate public profile URL
    const publicProfilePath = authorName 
        ? `/author/${encodeURIComponent(authorName)}`
        : null;

    const menuItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/author/dashboard' },
        { icon: BookOpen, label: 'My Books', path: '/author/books' },
        { icon: DollarSign, label: 'Revenue', path: '/author/revenue' },
        { icon: Settings, label: 'Profile', path: '/author/profile' },
        { icon: Home, label: 'Trang chủ', path: '/home' }
    ];

    console.log('🎯 Current authorName in state:', authorName);
    console.log('🔗 Link path will be:', publicProfilePath);

    return (
        <aside
            className={`fixed lg:sticky top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out z-20 ${
                sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            }`}
        >
            <nav className="p-4 space-y-1">
                {menuItems.map((item) => (
                    <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setSidebarOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg transition text-gray-700 hover:bg-purple-50 hover:text-purple-600 cursor-pointer"
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="font-medium">{item.label}</span>
                    </Link>
                ))}
                
                {/* ✅ Separate Public Profile Button */}
                {publicProfilePath ? (
                    <a
                        href={publicProfilePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                            console.log('🖱️ Clicking public profile link');
                            console.log('🔗 URL:', publicProfilePath);
                            console.log('👤 Author name:', authorName);
                        }}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg transition text-gray-700 hover:bg-purple-50 hover:text-purple-600 cursor-pointer"
                    >
                        <Eye className="w-5 h-5" />
                        <span className="font-medium">Xem trang công khai</span>
                    </a>
                ) : (
                    <div className="flex items-center gap-3 px-4 py-3 rounded-lg opacity-50 cursor-not-allowed text-gray-400">
                        <Eye className="w-5 h-5" />
                        <span className="font-medium">Xem trang công khai</span>
                        {loading && <span className="ml-auto text-xs">...</span>}
                    </div>
                )}

                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition"
                >
                    <LogOut className="w-5 h-5" />
                    <span className="font-medium">Logout</span>
                </button>
            </nav>
        </aside>
    );
}

export default Sidebar;