import { X, Menu, BookOpen } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const Header: React.FC = () => {

    const [sidebarOpen, setSidebarOpen] = useState(false);
        const user = JSON.parse(localStorage.getItem('user') || '{}');
    
        
    return(
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
                <div className="px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => setSidebarOpen(!sidebarOpen)}
                                className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
                            >
                                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                            </button>
                            <Link to="/author/dashboard" className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                                    <BookOpen className="w-5 h-5 text-white" />
                                </div>
                                <span className="text-xl font-bold text-gray-900">Author Portal</span>
                            </Link>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-3">
                                <img
                                    src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}`}
                                    alt={user.name}
                                    className="w-8 h-8 rounded-full"
                                />
                                <div className="hidden sm:block">
                                    <p className="text-sm font-medium text-gray-900">{user.name}</p>
                                    <p className="text-xs text-gray-500">Author</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>
    )
}

export default Header
