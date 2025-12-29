import Header from '../components/admin/Header';
interface AdminLayoutProps {
    children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main>{children}</main>
        </div>
    );
};

export default AdminLayout;

