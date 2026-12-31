import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { LanguageProvider } from './context/LanguageContext';
import { CatalogProvider } from './context/CatalogContext';
import TopUtilityBar from './components/layout/TopUtilityBar';
import HeaderUspMarquee from './components/layout/HeaderUspMarquee';
import Navbar from './components/layout/Navbar';
import SitePreloader from './components/layout/SitePreloader';
import SawariyaPromiseModal from './components/layout/SawariyaPromiseModal';
import CustomTripPopup from './components/layout/CustomTripPopup';
import MobileBottomBar from './components/layout/MobileBottomBar';
import Footer from './components/layout/Footer';
import ScrollToTop from './components/layout/ScrollToTop';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <SitePreloader />
      <ScrollToTop />
      <AuthProvider>
        <ThemeProvider>
          <CurrencyProvider>
            <LanguageProvider>
              <CatalogProvider>
                <div className="site-header">
                  <TopUtilityBar />
                  <HeaderUspMarquee />
                  <Navbar />
                </div>
                <main><AppRoutes /></main>
                <Footer />
                <MobileBottomBar />
                <SawariyaPromiseModal />
                <CustomTripPopup />
              </CatalogProvider>
            </LanguageProvider>
          </CurrencyProvider>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
