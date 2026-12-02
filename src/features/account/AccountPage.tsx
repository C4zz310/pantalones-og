import React, { useEffect, useState } from 'react';
import { LogOut, Package, Scissors, Shield, Trash2, User } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { formatCop, useApp } from '../../store/appStore';
import { useDesigner } from '../../store/designerStore';
import type { TrouserDesignState } from '../../types/designer';

export const AccountPage: React.FC = () => {
  const { user, loginSuccess, logout, notify, navigate, refreshUser } = useApp();
  const { loadDesign } = useDesigner();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'recover' | 'adminSetup'>('login');
  const [adminStatus, setAdminStatus] = useState<{ hasAdmin: boolean; requiresSetupCode: boolean }>({
    hasAdmin: true,
    requiresSetupCode: false,
  });

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    city: '',
    address: '',
  });
  const [adminForm, setAdminForm] = useState({
    fullName: '',
    email: '',
    password: '',
    setupCode: '',
  });
  const [recoverEmail, setRecoverEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [myDesigns, setMyDesigns] = useState<Array<Record<string, unknown>>>([]);
  const [myOrders, setMyOrders] = useState<Array<Record<string, unknown>>>([]);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    city: user?.city || '',
    address: user?.address || '',
  });

  useEffect(() => {
    apiClient
      .adminBootstrapStatus()
      .then(setAdminStatus)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      fullName: user.fullName,
      phone: user.phone || '',
      city: user.city || '',
      address: user.address || '',
    });
    apiClient.getMyDesigns().then((r) => setMyDesigns(r.designs)).catch(() => undefined);
    apiClient.getMyOrders().then((r) => setMyOrders(r.orders)).catch(() => undefined);
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.login(loginForm);
      await loginSuccess(res.token, res.user);
      notify(`Bienvenido, ${res.user.fullName}`, 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.register(regForm);
      await loginSuccess(res.token, res.user);
      notify('Cuenta creada correctamente', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleAdminBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiClient.bootstrapAdmin(adminForm);
      await loginSuccess(res.token, res.user);
      notify('Cuenta administradora configurada', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.updateProfile(profileForm);
      await refreshUser();
      notify('Perfil actualizado en PostgreSQL', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleLoadSavedDesign = (d: Record<string, unknown>) => {
    const loaded: TrouserDesignState = {
      id: Number(d.id),
      name: String(d.name),
      cutCode: d.cutCode as TrouserDesignState['cutCode'],
      sizeCode: d.sizeCode as TrouserDesignState['sizeCode'],
      isCustomMeasurements: Boolean(d.isCustomMeasurements),
      measurements: d.measurements as TrouserDesignState['measurements'],
      fabric: d.fabricSettings as TrouserDesignState['fabric'],
      construction: d.constructionDetails as TrouserDesignState['construction'],
      elements: (d.elements as TrouserDesignState['elements']) || [],
      estimatedPriceCop: Number(d.estimatedPriceCop || 215000),
    };
    loadDesign(loaded);
    navigate('designer');
    notify(`Diseño "${loaded.name}" cargado en el editor`, 'success');
  };

  const handleDeleteDesign = async (id: number) => {
    try {
      await apiClient.deleteDesign(id);
      setMyDesigns((prev) => prev.filter((item) => Number(item.id) !== id));
      notify('Diseño eliminado', 'info');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap gap-1 p-1 bg-[#F2F0EB] rounded-lg">
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`flex-1 py-2 text-xs font-medium rounded-md ${
                authTab === 'login' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#5C5B56]'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`flex-1 py-2 text-xs font-medium rounded-md ${
                authTab === 'register' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#5C5B56]'
              }`}
            >
              Crear Cuenta
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('recover')}
              className={`flex-1 py-2 text-xs font-medium rounded-md ${
                authTab === 'recover' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#5C5B56]'
              }`}
            >
              Recuperar
            </button>
            {!adminStatus.hasAdmin && (
              <button
                type="button"
                onClick={() => setAuthTab('adminSetup')}
                className={`flex-1 py-2 text-xs font-medium rounded-md ${
                  authTab === 'adminSetup' ? 'bg-[#1E3A5F] text-white' : 'text-[#1E3A5F]'
                }`}
              >
                Admin Inicial
              </button>
            )}
          </div>

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4 text-sm">
              <h2 className="text-xl font-semibold text-[#141413]">Ingresar a Pantalones Studio</h2>
              <label className="block">
                <span className="text-xs font-medium text-[#5C5B56]">Correo electrónico</span>
                <input
                  required
                  type="email"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full mt-1 p-2.5 rounded-lg border border-[#E4E2DC]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#5C5B56]">Contraseña</span>
                <input
                  required
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm((f) => ({ ...f, password: e.target.value }))}
                  className="w-full mt-1 p-2.5 rounded-lg border border-[#E4E2DC]"
                />
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1E3A5F] text-white font-semibold hover:bg-[#162C49]"
              >
                Entrar
              </button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3 text-sm">
              <h2 className="text-xl font-semibold text-[#141413]">Registro de Cliente</h2>
              <input
                required
                placeholder="Nombre completo"
                value={regForm.fullName}
                onChange={(e) => setRegForm((f) => ({ ...f, fullName: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
              />
              <input
                required
                type="email"
                placeholder="Correo electrónico"
                value={regForm.email}
                onChange={(e) => setRegForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
              />
              <input
                required
                type="password"
                minLength={8}
                placeholder="Contraseña (mínimo 8 caracteres)"
                value={regForm.password}
                onChange={(e) => setRegForm((f) => ({ ...f, password: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Teléfono"
                  value={regForm.phone}
                  onChange={(e) => setRegForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
                />
                <input
                  placeholder="Ciudad"
                  value={regForm.city}
                  onChange={(e) => setRegForm((f) => ({ ...f, city: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
                />
              </div>
              <input
                placeholder="Dirección"
                value={regForm.address}
                onChange={(e) => setRegForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1E3A5F] text-white font-semibold hover:bg-[#162C49]"
              >
                Registrarme
              </button>
            </form>
          )}

          {authTab === 'recover' && (
            <div className="space-y-4 text-sm">
              <h2 className="text-xl font-semibold text-[#141413]">Recuperación de Contraseña</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await apiClient.forgotPassword(recoverEmail);
                    if (res.resetTokenPreview) setResetToken(res.resetTokenPreview);
                    notify(res.message, 'info');
                  } catch (err) {
                    notify((err as Error).message, 'error');
                  }
                }}
                className="space-y-2"
              >
                <input
                  required
                  type="email"
                  placeholder="Correo registrado"
                  value={recoverEmail}
                  onChange={(e) => setRecoverEmail(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg border border-[#141413] text-[#141413] font-medium"
                >
                  Generar token de recuperación
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await apiClient.resetPassword({ token: resetToken, newPassword });
                    notify(res.message, 'success');
                    setAuthTab('login');
                  } catch (err) {
                    notify((err as Error).message, 'error');
                  }
                }}
                className="space-y-2 pt-3 border-t border-[#E4E2DC]"
              >
                <input
                  required
                  placeholder="Token de recuperación"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[#E4E2DC] font-mono text-xs"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder="Nueva contraseña"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#1E3A5F] text-white font-semibold"
                >
                  Restablecer contraseña
                </button>
              </form>
            </div>
          )}

          {authTab === 'adminSetup' && !adminStatus.hasAdmin && (
            <form onSubmit={handleAdminBootstrap} className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-[#1E3A5F]">
                <Shield className="w-4 h-4" />
                <h2 className="text-lg font-semibold">Configuración Inicial de Administrador</h2>
              </div>
              <p className="text-xs text-[#5C5B56]">
                Aún no existe una cuenta administradora en PostgreSQL. Crea la primera cuenta con
                permisos completos de administración.
              </p>
              <input
                required
                placeholder="Nombre del administrador"
                value={adminForm.fullName}
                onChange={(e) => setAdminForm((f) => ({ ...f, fullName: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
              />
              <input
                required
                type="email"
                placeholder="Correo administrador"
                value={adminForm.email}
                onChange={(e) => setAdminForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
              />
              <input
                required
                type="password"
                minLength={8}
                placeholder="Contraseña segura (mín. 8 caracteres)"
                value={adminForm.password}
                onChange={(e) => setAdminForm((f) => ({ ...f, password: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
              />
              {adminStatus.requiresSetupCode && (
                <input
                  required
                  placeholder="Código ADMIN_SETUP_CODE"
                  value={adminForm.setupCode}
                  onChange={(e) => setAdminForm((f) => ({ ...f, setupCode: e.target.value }))}
                  className="w-full p-2.5 rounded-lg border border-[#E4E2DC]"
                />
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#141413] text-white font-semibold"
              >
                Crear Administrador
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#E4E2DC] rounded-xl p-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#1E3A5F] text-white flex items-center justify-center font-semibold">
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#141413]">{user.fullName}</h1>
            <div className="text-xs text-[#5C5B56] font-mono">
              {user.email} · Rol: {user.role === 'administrador' ? 'Administrador' : 'Cliente'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user.role === 'administrador' && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A5F] text-white"
            >
              Ir al Panel Administrativo
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-[#E4E2DC] hover:bg-[#F2F0EB] flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form */}
        <section className="lg:col-span-4 bg-white border border-[#E4E2DC] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-[#141413]">
            <User className="w-4 h-4 text-[#1E3A5F]" />
            <h2>Datos Personales</h2>
          </div>
          <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
            <label className="block">
              <span className="font-medium text-[#5C5B56]">Nombre</span>
              <input
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))}
                className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-[#5C5B56]">Teléfono</span>
              <input
                value={profileForm.phone}
                onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-[#5C5B56]">Ciudad</span>
              <input
                value={profileForm.city}
                onChange={(e) => setProfileForm((f) => ({ ...f, city: e.target.value }))}
                className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-[#5C5B56]">Dirección</span>
              <input
                value={profileForm.address}
                onChange={(e) => setProfileForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
              />
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#141413] text-white font-semibold"
            >
              Guardar Perfil
            </button>
          </form>
        </section>

        {/* Saved Designs & Order History */}
        <section className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E4E2DC] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[#141413]">
                <Scissors className="w-4 h-4 text-[#1E3A5F]" />
                <h2>Mis Diseños Guardados ({myDesigns.length})</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('designer')}
                className="text-xs font-medium text-[#1E3A5F] hover:underline"
              >
                Nuevo diseño
              </button>
            </div>

            {myDesigns.length === 0 ? (
              <p className="text-xs text-[#6B6A65]">
                Aún no has guardado diseños asociados a tu cuenta.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myDesigns.map((d) => (
                  <div
                    key={String(d.id)}
                    className="p-4 rounded-lg border border-[#E4E2DC] bg-[#F8F7F4] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#141413]">
                          {String(d.name)}
                        </span>
                        <span
                          className="w-4 h-4 rounded-sm border border-black/20"
                          style={{ backgroundColor: String(d.colorHex) }}
                        />
                      </div>
                      <div className="text-xs text-[#5C5B56] font-mono mt-1">
                        {String(d.cutCode)} · Talla {String(d.sizeCode)} ·{' '}
                        {String(d.materialCode)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E4E2DC]">
                      <button
                        type="button"
                        onClick={() => handleLoadSavedDesign(d)}
                        className="text-xs font-semibold text-[#1E3A5F] hover:underline"
                      >
                        Abrir en Diseñador 2D
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDesign(Number(d.id))}
                        className="p-1 text-[#B91C1C] hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E4E2DC] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-[#141413]">
              <Package className="w-4 h-4 text-[#1E3A5F]" />
              <h2>Historial de Pedidos ({myOrders.length})</h2>
            </div>
            {myOrders.length === 0 ? (
              <p className="text-xs text-[#6B6A65]">Todavía no has realizado pedidos.</p>
            ) : (
              <div className="space-y-3">
                {myOrders.map((ord) => (
                  <div
                    key={String(ord.id)}
                    className="p-4 rounded-lg border border-[#E4E2DC] bg-[#F8F7F4] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-mono font-semibold text-[#141413]">
                        {String(ord.order_number)}
                      </div>
                      <div className="text-[#5C5B56] mt-0.5">
                        {String(ord.shipping_city)} · Estado: <strong>{String(ord.status)}</strong>
                      </div>
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-sm text-[#1E3A5F]">
                      {formatCop(Number(ord.total_cop))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
