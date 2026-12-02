import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, setAuthToken, type ApiCart, type ApiUser } from '../services/apiClient';
import { useDesigner } from './designerStore';

export type AppRoute = 'home' | 'designer' | 'catalog' | 'product' | 'cart' | 'account' | 'admin';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  route: AppRoute;
  selectedProductId: number | null;
  user: ApiUser | null;
  cart: ApiCart;
  cartDrawerOpen: boolean;
  toasts: ToastMessage[];
  navigate: (route: AppRoute, productId?: number) => void;
  setCartDrawerOpen: (open: boolean) => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  loginSuccess: (token: string, user: ApiUser) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const EMPTY_CART: ApiCart = {
  cartId: 0,
  items: [],
  subtotalCop: 0,
  shippingCop: 0,
  totalCop: 0,
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>('designer');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [user, setUser] = useState<ApiUser | null>(null);
  const [cart, setCart] = useState<ApiCart>(EMPTY_CART);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const { updateSizeChartsFromApi } = useDesigner();

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const nextCart = await apiClient.getCart();
      setCart(nextCart);
    } catch {
      // Ignore silent cart fetch errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user: current } = await apiClient.me();
      setUser(current);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshCart();
    void apiClient
      .getMetadata()
      .then((meta) => {
        if (meta.sizeCharts) {
          updateSizeChartsFromApi(meta.sizeCharts);
        }
      })
      .catch(() => undefined);
  }, [refreshCart]);

  const navigate = (nextRoute: AppRoute, productId?: number) => {
    setRoute(nextRoute);
    if (productId !== undefined) setSelectedProductId(productId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loginSuccess = async (token: string, nextUser: ApiUser) => {
    setAuthToken(token);
    setUser(nextUser);
    await refreshCart();
  };

  const logout = async () => {
    setAuthToken(null);
    setUser(null);
    await refreshCart();
    notify('Sesión cerrada correctamente', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        route,
        selectedProductId,
        user,
        cart,
        cartDrawerOpen,
        toasts,
        navigate,
        setCartDrawerOpen,
        notify,
        loginSuccess,
        logout,
        refreshUser,
        refreshCart,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}

export function formatCop(amount: number): string {
  return `$${Math.round(amount).toLocaleString('es-CO')} COP`;
}
