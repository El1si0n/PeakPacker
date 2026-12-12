import { lazy, Suspense, useRef } from "react";
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";
import { AnimatedPage } from "./components/AnimatedPage";
import { FloatingNav } from "./components/FloatingNav";
import { useAuth } from "./contexts/useAuth";

const Inventaire = lazy(() => import("./pages/Inventaire"));
const Sac = lazy(() => import("./pages/Sac"));
const CheckPoint = lazy(() => import("./pages/CheckPoint"));
const Bivouac = lazy(() => import("./pages/Bivouac"));
const Radar = lazy(() => import("./pages/Radar"));
const Auth = lazy(() => import("./pages/Auth"));
const SharePack = lazy(() => import("./pages/SharePack"));

const SWIPE_ROUTES = ["/", "/sac", "/checkpoint", "/bivouac", "/radar"] as const;

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Loader2 className="animate-spin text-[var(--color-primary)] w-9 h-9" />
    </div>
  );
}

function shouldIgnoreSwipe(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return true;
  if (
    target.closest(
      'dialog, [role="dialog"], [data-no-swipe], .leaflet-container, input, textarea, select, button, a'
    )
  ) {
    return true;
  }
  // Ignore tout conteneur scrollable horizontalement (carrousels, tableaux, onglets)
  let el: HTMLElement | null = target;
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 4) {
      const overflowX = window.getComputedStyle(el).overflowX;
      if (overflowX === "auto" || overflowX === "scroll") {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

function AnimatedRoutes() {
  const location = useLocation();
  const navigate = useNavigate();
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    if (shouldIgnoreSwipe(e.target) || e.targetTouches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const firstTouch = e.targetTouches[0];
    if (!firstTouch) return;

    // Évite le conflit avec le geste système "Retour" des bords d'écran iOS/Android
    if (firstTouch.clientX < 28 || firstTouch.clientX > window.innerWidth - 28) {
      touchStartRef.current = null;
      return;
    }

    touchStartRef.current = {
      x: firstTouch.clientX,
      y: firstTouch.clientY,
    };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || shouldIgnoreSwipe(e.target)) return;

    const endTouch = e.changedTouches[0];
    if (!endTouch) return;

    const distanceX = start.x - endTouch.clientX;
    const distanceY = start.y - endTouch.clientY;

    if (Math.abs(distanceX) < 85 || Math.abs(distanceX) < Math.abs(distanceY) * 2.2) {
      return;
    }

    const currentIndex = SWIPE_ROUTES.indexOf(location.pathname as (typeof SWIPE_ROUTES)[number]);
    if (currentIndex === -1) return;

    if (distanceX > 0) {
      const nextRoute = SWIPE_ROUTES[currentIndex + 1];
      if (nextRoute) navigate(nextRoute, { state: { direction: "left" } });
    } else {
      const prevRoute = SWIPE_ROUTES[currentIndex - 1];
      if (prevRoute) navigate(prevRoute, { state: { direction: "right" } });
    }
  };

  const routeKey = location.pathname.startsWith("/sac/") ? "/sac/:id" : location.pathname;

  return (
    <div
      className="flex-1 h-full w-full flex flex-col"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <Suspense fallback={<PageLoader />}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={routeKey}>
            <Route path="/" element={<AnimatedPage><Inventaire /></AnimatedPage>} />
            <Route path="/sac" element={<AnimatedPage><Sac /></AnimatedPage>} />
            <Route path="/sac/:id" element={<AnimatedPage><Sac /></AnimatedPage>} />
            <Route path="/checkpoint" element={<AnimatedPage><CheckPoint /></AnimatedPage>} />
            <Route path="/bivouac" element={<AnimatedPage><Bivouac /></AnimatedPage>} />
            <Route path="/radar" element={<AnimatedPage><Radar /></AnimatedPage>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </Suspense>
    </div>
  );
}

export default function App() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-color)] flex items-center justify-center">
        <Loader2 className="animate-spin text-[var(--color-primary)] w-10 h-10" />
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen relative flex flex-col">
        <Suspense
          fallback={
            <div className="min-h-screen bg-[var(--bg-color)] flex items-center justify-center">
              <Loader2 className="animate-spin text-[var(--color-primary)] w-10 h-10" />
            </div>
          }
        >
          <Routes>
            <Route path="/share/:id" element={<SharePack />} />
            <Route
              path="*"
              element={
                !session ? (
                  <Auth />
                ) : (
                  <>
                    <FloatingNav />
                    <main className="flex-1 overflow-x-hidden">
                      <AnimatedRoutes />
                    </main>
                  </>
                )
              }
            />
          </Routes>
        </Suspense>
      </div>
    </Router>
  );
}
