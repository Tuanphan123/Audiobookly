import { Routes, Route, Navigate } from 'react-router-dom';
import { AudioPlayerProvider } from '../contexts/AudioPlayerContext';
// ❌ XÓA DÒNG NÀY
// import { CustomerRoute } from '../components/routes/ProtectedRoute';
import { CartProvider } from '../contexts/CartContext';

import AudiobookList from '../pages/customer/AudiobookList';
import AudiobookDetail from '../pages/customer/AudiobookDetail';
import Cart from '../pages/customer/Cart';
import Checkout from '../pages/customer/Checkout';
import OrderHistory from '../pages/customer/OrderHistory';
import OrderDetail from '../pages/customer/OrderDetail';
import Library from '../pages/customer/Library';
import Profile from '../pages/customer/Profile';
import Search from '../pages/customer/Search';
import Wishlist from '../pages/customer/Wishlist';
import PaymentSuccess from '../pages/customer/PaymentSuccess';
import PaymentFailed from '../pages/customer/PaymentFailed';
import PaymentQR from '../pages/customer/VietcombankQRment';
import AuthorPublicProfile from '../pages/customer/AuthorPublicProfile';

const CustomerRoutes = () => {
    console.log('📄 CustomerRoutes rendered');
    
    return (
        // ✅ BỎ <CustomerRoute> RA NGOÀI
        <AudioPlayerProvider>
            <CartProvider>
                <Routes>
                    <Route path="/audiobooks" element={<AudiobookList />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/library" element={<Library />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/search" element={<Search />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/orders" element={<OrderHistory />} />
                    
                    <Route path="/payment/success" element={<PaymentSuccess />} />
                    <Route path="/payment/failed" element={<PaymentFailed />} />
                    <Route path="/payment/qr" element={<PaymentQR />} />
                    
                    <Route path="/authors/:authorName" element={<AuthorPublicProfile />} />
                    <Route path="/orders/:id" element={<OrderDetail />} />
                    
                    <Route path="/audiobooks/:id" element={<AudiobookDetail />} />
                    <Route path="/audiobook/:id" element={<AudiobookDetail />} />
                    
                    <Route path="/home" element={<Navigate to="/audiobooks" replace />} />
                    <Route path="/" element={<Navigate to="/audiobooks" replace />} />
                </Routes>
            </CartProvider>
        </AudioPlayerProvider>
    );
};

export default CustomerRoutes;