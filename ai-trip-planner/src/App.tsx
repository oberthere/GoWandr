import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Link, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Header } from './components/custom/Header';
import { Landing } from './components/custom/Landing';
import { Footer } from './view-trip/Footer';
import './App.css';

// Splits the heavier routes so their Firebase/Gemini code only loads once the
// user navigates to them. The landing page stays eager so home paints instantly.
const CreateTrip = lazy(() => import('./create-trip'));
const ViewTrip = lazy(() => import('./view-trip'));
const MyTrips = lazy(() => import('./my-trips'));

function RouteFallback() {
  return (
    <div
      role="status"
      className="mx-auto max-w-[min(1600px,92vw)] px-6 py-20 text-center font-mono text-sm text-muted2"
    >
      Loading...
    </div>
  );
}

// The router keeps the old scroll position across pages; every page should open at the top.
// Manual restoration stops the browser putting a reloaded page part-way down too.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function ScrollToTop() {
  const { pathname } = useLocation();
  // Braces matter: newer browsers return a value from scrollTo, and React treats an effect's return as cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="mx-auto max-w-[min(1600px,92vw)] px-6 py-20 text-center">
      <h1 className="font-display text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 leading-relaxed text-muted2">
        This page doesn't exist. <Link to="/" className="font-semibold text-ink underline">Go home</Link>
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="min-h-screen bg-background font-sans text-foreground">
        <Header />
        <main>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/create-trip" element={<CreateTrip />} />
              <Route path="/view-trip/:tripId" element={<ViewTrip />} />
              <Route path="/my-trips" element={<MyTrips />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
        <Toaster position="bottom-center" />
      </div>
    </BrowserRouter>
  );
}
