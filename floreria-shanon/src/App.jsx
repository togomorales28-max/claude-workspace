import { lazy, Suspense } from 'react';
import { ROUTER_BASENAME } from './lib/base';
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { config } from './lib/config';
import { AuthProvider, useAuth } from './lib/auth';
import { FullScreenLoader, ToastProvider } from './components/ui';
import { AppStatusBar } from './components/install';

const StorefrontApp = lazy(() => import('./storefront/StorefrontApp'));
const AdminApp = lazy(() => import('./admin/AdminApp'));
const LoginPage = lazy(() => import('./auth/LoginPage'));
const PlatformApp = lazy(() => import('./platform/PlatformApp'));
const InstallPage = lazy(() => import('./pages/InstallPage'));
const PasswordSheet = lazy(() => import('./admin/AccountPage').then((m) => ({ default: m.PasswordSheet })));

function StoreBySlug() {
  const { slug } = useParams();
  return <StorefrontApp slug={slug} />;
}

/** Puerta del panel: sin sesión muestra LoginPage (iniciar sesión / crear cuenta). */
function Gate({ area, children }) {
  const { status, recovery, finishRecovery } = useAuth();
  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'signed-out') return <LoginPage area={area} />;
  return (
    <>
      {children}
      {/* Llegó desde el enlace de "Olvidé mi contraseña": pide la nueva. */}
      {recovery && <PasswordSheet open recovery onClose={finishRecovery} />}
    </>
  );
}

function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="text-5xl">💐</p>
        <h1 className="mt-4 text-xl font-bold">Esta página no existe</h1>
        <Link to="/" className="mt-4 inline-block font-semibold text-brand underline-offset-4 hover:underline">
          Ir al catálogo
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={ROUTER_BASENAME}>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<FullScreenLoader />}>
            <Routes>
              <Route path="/" element={config.panelOnly ? <Navigate to="/admin" replace /> : <StorefrontApp slug={config.singleRestaurant} />} />
              <Route path="/r/:slug/*" element={<StoreBySlug />} />
              {/* La tienda no se instala: /instalar lleva a instalar el panel de la florería. */}
              <Route path="/instalar" element={<Navigate to="/admin/instalar" replace />} />
              <Route path="/admin/instalar" element={<InstallPage target="panel" />} />
              <Route
                path="/admin/*"
                element={
                  <Gate area="Panel de la florería">
                    <AdminApp />
                  </Gate>
                }
              />
              <Route
                path="/platform/*"
                element={
                  <Gate area="Plataforma">
                    <PlatformApp />
                  </Gate>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <AppStatusBar />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
