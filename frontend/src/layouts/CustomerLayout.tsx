import Header from '../components/customer/Header';
import Footer from '../components/customer/Footer';
import ScrollToTop from '../components/customer/ScrollToTop';
import MiniPlayer from '../components/customer/MiniPlayer';
import { ChatBubble } from '../components/manager/SharedComponents';

interface CustomerLayoutProps {
    children: React.ReactNode;
}

const CustomerLayout: React.FC<CustomerLayoutProps> = ({ children }) => {
    return (
        <div>
            <Header />
            {children}
            <Footer />
            <ScrollToTop />
            <MiniPlayer />
            <ChatBubble />
        </div>
    )
}

export default CustomerLayout;