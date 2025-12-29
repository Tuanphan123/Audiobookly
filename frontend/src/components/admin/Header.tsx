import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Header: React.FC = () => {

    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        navigate('/auth/login');
    };

    return (
        <header className="bg-white shadow">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <div className="flex items-center">
                        <Link to="/admin/users" className="text-2xl font-bold text-purple-600">
                            Admin Panel
                        </Link>
                        <nav className="ml-10 flex space-x-8">
                            <Link
                                to="/admin/users"
                                className="text-gray-700 hover:text-purple-600 px-3 py-2 text-sm font-medium"
                            >
                                Users
                            </Link>
                            <Link
                                to="/admin/audiobooks"
                                className="text-gray-700 hover:text-purple-600 px-3 py-2 text-sm font-medium"
                            >
                                Content
                            </Link>
                            <Link
                                to="/admin/genres"
                                className="text-gray-700 hover:text-purple-600 px-3 py-2 text-sm font-medium"
                            >
                                Genres
                            </Link>
                            <Link
                                to="/admin/pages"
                                className="text-gray-700 hover:text-purple-600 px-3 py-2 text-sm font-medium"
                            >
                                Pages
                            </Link>
                        </nav>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="text-gray-700 hover:text-purple-600 px-3 py-2 text-sm font-medium"
                    >
                        Logout
                    </button>
                </div>
            </div>
        </header>
    )

}
export default Header;

