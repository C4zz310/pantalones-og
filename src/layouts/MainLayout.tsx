import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { CartDrawer } from '../features/cart/CartDrawer';
import { useApp, type AppRoute } from '../store/appStore';

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, navigate, user, cart, setCartDrawerOpen, toasts } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: Array<{ id: AppRoute; label: string }> = [
    { id: 'home', label: 'Inicio' },
    { id: 'designer', label: 'Diseñador 2D' },
    { id: 'catalog', label: 'Catálogo' },
    { id: 'account', label: user ? 'Mi Cuenta' : 'Ingresar' },
    ...(user?.role === 'administrador' ? [{ id: 'admin' as AppRoute, label: 'Administración' }] : []),
  ];

  const cartCount = cart.items.reduce((sum, i) => sum + Number(i.quantity), 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#141413]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E4E2DC] px-4 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#designer"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
          className="text-lg font-bold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'Outfit, sans-serif' }}
        >
          Pantalones Studio
        </a>

        {/* Zone 2: Concise Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5B56]">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => navigate(link.id)}
              className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                route === link.id || (route === 'product' && link.id === 'catalog')
                  ? 'text-[#141413] border-b-2 border-[#1E3A5F]'
                  : 'hover:text-[#141413]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#141413] text-white hover:bg-[#2B2B29] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 font-mono tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Carrito ({cartCount})
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Menú"
            className="md:hidden p-2 rounded-lg border border-[#E4E2DC]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-[#E4E2DC] px-4 py-3 flex flex-col gap-2">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                navigate(link.id);
                setMobileMenuOpen(false);
              }}
              className={`text-left py-2 px-3 rounded-md text-sm font-medium ${
                route === link.id ? 'bg-[#F2F0EB] text-[#141413]' : 'text-[#5C5B56]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </div>
      )}

      <main className="flex-1">{children}</main>

      {route !== 'designer' && (
        <footer className="bg-white border-t border-[#E4E2DC] py-8 px-4 lg:px-8 mt-12">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B6A65]">
            <span>© {new Date().getFullYear()} Pantalones Studio · Diseño 2D y Confección</span>
            <div className="flex items-center gap-6">
              <button type="button" onClick={() => navigate('designer')} className="hover:text-[#141413]">
                Diseñador 2D
              </button>
              <button type="button" onClick={() => navigate('catalog')} className="hover:text-[#141413]">
                Catálogo
              </button>
              <button type="button" onClick={() => navigate('account')} className="hover:text-[#141413]">
                Cuenta
              </button>
            </div>
          </div>
        </footer>
      )}

      <CartDrawer />

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-lg text-xs font-medium shadow-md border pointer-events-auto ${
              t.tone === 'error'
                ? 'bg-red-950 text-white border-red-800'
                : t.tone === 'success'
                  ? 'bg-[#1E3A5F] text-white border-[#162C49]'
                  : 'bg-[#141413] text-white border-[#2E2E2B]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
};
