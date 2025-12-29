import React from 'react';
import { useNavigate } from 'react-router-dom';

const ImpersonationBanner: React.FC = () => {
    const navigate = useNavigate();
    const isImpersonating = localStorage.getItem('impersonating') === 'true';
    const impersonatedUser = JSON.parse(localStorage.getItem('impersonatedUser') || '{}');

    const handleStopImpersonation = () => {
        const adminToken = localStorage.getItem('adminToken');

        if (adminToken) {
            localStorage.setItem('accessToken', adminToken);
        }

        localStorage.removeItem('adminToken');
        localStorage.removeItem('impersonating');
        localStorage.removeItem('impersonatedUser');

        navigate('/admin/users');
        window.location.reload();
    };

    if (!isImpersonating) {
        return null;
    }

    return (
        <div className="bg-purple-600 text-white px-4 py-2 text-center">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="font-semibold">⚠️ Impersonating:</span>
                    <span>{impersonatedUser.name} ({impersonatedUser.email})</span>
                </div>
                <button
                    onClick={handleStopImpersonation}
                    className="bg-white text-purple-600 px-4 py-1 rounded hover:bg-gray-100 font-semibold"
                >
                    Stop Impersonation
                </button>
            </div>
        </div>
    );
};

export default ImpersonationBanner;

