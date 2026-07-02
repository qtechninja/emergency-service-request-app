import { Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ui/Toast';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import MyRequestsPage from './pages/MyRequestsPage';
import TrackTechnicianPage from './pages/TrackTechnicianPage';
import QuotePaymentPage from './pages/QuotePaymentPage';
import RateTechnicianPage from './pages/RateTechnicianPage';

export default function App() {
  return (
    <ToastProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/requests" element={<MyRequestsPage />} />
          <Route path="/track" element={<TrackTechnicianPage />} />
          <Route path="/quote" element={<QuotePaymentPage />} />
          <Route path="/rate" element={<RateTechnicianPage />} />
        </Routes>
      </Layout>
    </ToastProvider>
  );
}
