import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Nav } from './components/layout/Nav';
import { CompareTray, ConnectionDialog, Footer, ScrollToTop } from './components/layout/Chrome';
import { CommandPalette } from './components/layout/CommandPalette';
import { Toasts } from './components/ui/Bits';
import { EASE } from './components/ui/Motion';
import Home from './pages/Home';
import Market from './pages/Market';
import ListingDetail from './pages/ListingDetail';
import Sell from './pages/Sell';
import LabHub from './pages/lab/LabHub';
import DamageLab from './pages/lab/DamageLab';
import PriceLab from './pages/lab/PriceLab';
import SuitabilityLab from './pages/lab/SuitabilityLab';
import Compare from './pages/Compare';
import Exchange from './pages/Exchange';
import Donate from './pages/Donate';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';

export default function App() {
  const location = useLocation();
  // Group lab sub-routes so the dark shell doesn't re-animate between tools unnecessarily.
  const key = location.pathname;

  return (
    <MotionConfig reducedMotion="user">
      <div className="grain min-h-screen">
        <ScrollToTop />
        <Nav />
        <AnimatePresence mode="wait">
          <motion.main
            id="main"
            key={key}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="relative"
          >
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/market" element={<Market />} />
              <Route path="/listing/:id" element={<ListingDetail />} />
              <Route path="/sell" element={<Sell />} />
              <Route path="/lab" element={<LabHub />} />
              <Route path="/lab/damage" element={<DamageLab />} />
              <Route path="/lab/price" element={<PriceLab />} />
              <Route path="/lab/suitability" element={<SuitabilityLab />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/exchange" element={<Exchange />} />
              <Route path="/donate" element={<Donate />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </motion.main>
        </AnimatePresence>
        <Footer />
        <CompareTray />
        <ConnectionDialog />
        <CommandPalette />
        <Toasts />
      </div>
    </MotionConfig>
  );
}
