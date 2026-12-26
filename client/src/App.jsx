import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { LanguageProvider } from './context/LanguageContext';
import TopUtilityBar from './components/layout/TopUtilityBar';
import HeaderUspMarquee from './components/layout/HeaderUspMarquee';
import Navbar from './components/layout/Navbar';
import CustomTripPopup from './components/layout/CustomTripPopup';
import MobileBottomBar from './components/layout/MobileBottomBar';
import Footer from './components/layout/Footer';
import ScrollToTop from './components/layout/ScrollToTop';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ThemeProvider>
        <CurrencyProvider>
          <LanguageProvider>
            <div className="site-header">
              <TopUtilityBar />
              <HeaderUspMarquee />
              <Navbar />
            </div>
            <main><AppRoutes /></main>
            <Footer />
            <MobileBottomBar />
            <CustomTripPopup />
          </LanguageProvider>
        </CurrencyProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
