import { useState } from 'react';
import {  Outlet } from 'react-router-dom';
import Header from '../components/author/Header';
import Sidebar from '../components/author/Sidebar';

interface AuthorLayoutProps {
    children?: React.ReactNode;
}

const AuthorLayout = ({ children }: AuthorLayoutProps) => {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen bg-gray-50">

            <Header />

            <div className="flex">

                <Sidebar />

                {/* Main Content */}
                <main className="flex-1 p-6 lg:p-8">
                    {children || <Outlet />}
                </main>
            </div>

            {/* Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-10 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
};

export default AuthorLayout;

