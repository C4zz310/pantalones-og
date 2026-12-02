import React from 'react';
import { AccountPage } from './features/account/AccountPage';
import { AdminPage } from './features/admin/AdminPage';
import { CatalogPage, ProductDetailPage } from './features/catalog/CatalogPage';
import { DesignerWorkspace } from './features/designer/DesignerWorkspace';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { AppProvider, useApp } from './store/appStore';
import { DesignerProvider } from './store/designerStore';

const AppContent: React.FC = () => {
  const { route } = useApp();

  return (
    <MainLayout>
      {route === 'home' && <HomePage />}
      {route === 'designer' && <DesignerWorkspace />}
      {route === 'catalog' && <CatalogPage />}
      {route === 'product' && <ProductDetailPage />}
      {route === 'account' && <AccountPage />}
      {route === 'admin' && <AdminPage />}
    </MainLayout>
  );
};

export default function App() {
  return (
    <DesignerProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </DesignerProvider>
  );
}
