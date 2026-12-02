import React, { useEffect, useState } from 'react';
import { BarChart3, Layers, Package, Ruler, Scissors, Trash2, Users } from 'lucide-react';
import { apiClient, type ApiProduct } from '../../services/apiClient';
import { formatCop, useApp } from '../../store/appStore';

type AdminTab = 'summary' | 'catalog' | 'sizes' | 'orders' | 'users';

export const AdminPage: React.FC = () => {
  const { user, notify, navigate } = useApp();
  const [tab, setTab] = useState<AdminTab>('summary');
  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalUsers: 0,
    availableProducts: 0,
    customDesigns: 0,
    totalSalesCop: 0,
  });
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; slug: string; name: string }>>([]);
  const [materials, setMaterials] = useState<Array<Record<string, unknown>>>([]);
  const [sizeCharts, setSizeCharts] = useState<Array<Record<string, unknown>>>([]);
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [users, setUsers] = useState<Array<Record<string, unknown>>>([]);
  const [designs, setDesigns] = useState<Array<Record<string, unknown>>>([]);

  const [newProd, setNewProd] = useState({
    sku: '',
    slug: '',
    name: '',
    description: '',
    priceCop: 210000,
    categoryId: 1,
    stock: 20,
    imageUrl: '/src/assets/images/product_recto_selvedge_1796241022722.jpg',
  });
  const [newCat, setNewCat] = useState({ slug: '', name: '', description: '' });

  const loadAllAdminData = async () => {
    try {
      const [sumRes, prodRes, metaRes, ordRes, usrRes, desRes] = await Promise.all([
        apiClient.adminSummary(),
        apiClient.adminProducts(),
        apiClient.getMetadata(),
        apiClient.adminOrders(),
        apiClient.adminUsers(),
        apiClient.adminDesigns(),
      ]);
      setSummary(sumRes.summary);
      setProducts(prodRes.products);
      setCategories(metaRes.categories);
      setMaterials(metaRes.materials);
      setSizeCharts(metaRes.sizeCharts);
      setOrders(ordRes.orders);
      setUsers(usrRes.users);
      setDesigns(desRes.designs);
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    if (user?.role === 'administrador') {
      void loadAllAdminData();
    }
  }, [user]);

  if (!user || user.role !== 'administrador') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-semibold text-[#141413]">Acceso Administrativo Restringido</h2>
        <p className="text-sm text-[#5C5B56]">
          Debes iniciar sesión con una cuenta con rol Administrador verificada en el servidor.
        </p>
        <button
          type="button"
          onClick={() => navigate('account')}
          className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1E3A5F] text-white"
        >
          Ir a Cuenta / Acceso Admin
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E2DC] pb-4">
        <div>
          <h1
            className="text-2xl font-semibold text-[#141413]"
            style={{ fontFamily: 'Outfit, sans-serif' }}
          >
            Panel de Administración
          </h1>
          <p className="text-xs text-[#5C5B56] mt-0.5">
            Gestión directa conectada a PostgreSQL (catálogo, tallas, materiales, pedidos y clientes).
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-[#F2F0EB] rounded-lg border border-[#E4E2DC]">
          {(
            [
              { id: 'summary', label: 'Resumen', icon: BarChart3 },
              { id: 'catalog', label: 'Catálogo', icon: Layers },
              { id: 'sizes', label: 'Tallas y Telas', icon: Ruler },
              { id: 'orders', label: 'Pedidos', icon: Package },
              { id: 'users', label: 'Clientes y Diseños', icon: Users },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 ${
                  tab === t.id ? 'bg-white text-[#141413] shadow-xs' : 'text-[#5C5B56]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUMMARY KPI STRIP */}
      {tab === 'summary' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Ventas Registradas', value: formatCop(summary.totalSalesCop) },
              { label: 'Total Pedidos', value: String(summary.totalOrders) },
              { label: 'Usuarios Registrados', value: String(summary.totalUsers) },
              { label: 'Productos Disponibles', value: String(summary.availableProducts) },
              { label: 'Diseños Personalizados', value: String(summary.customDesigns) },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E4E2DC] rounded-xl p-5">
                <div className="text-xs text-[#5C5B56]">{kpi.label}</div>
                <div className="text-xl font-mono tabular-nums font-semibold text-[#141413] mt-2">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATALOG CRUD */}
      {tab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiClient.adminCreateProduct(newProd);
                  notify('Producto creado en PostgreSQL', 'success');
                  setNewProd({ ...newProd, sku: '', slug: '', name: '', description: '' });
                  await loadAllAdminData();
                } catch (err) {
                  notify((err as Error).message, 'error');
                }
              }}
              className="bg-white border border-[#E4E2DC] rounded-xl p-5 space-y-3 text-xs"
            >
              <h3 className="text-sm font-semibold text-[#141413]">Crear Nuevo Producto</h3>
              <input
                required
                placeholder="SKU (ej. PS-CAR-007)"
                value={newProd.sku}
                onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                className="w-full p-2 rounded border border-[#E4E2DC]"
              />
              <input
                required
                placeholder="Slug URL (ej. cargo-dril-arena)"
                value={newProd.slug}
                onChange={(e) => setNewProd({ ...newProd, slug: e.target.value })}
                className="w-full p-2 rounded border border-[#E4E2DC]"
              />
              <input
                required
                placeholder="Nombre del pantalón"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="w-full p-2 rounded border border-[#E4E2DC]"
              />
              <textarea
                required
                rows={2}
                placeholder="Descripción"
                value={newProd.description}
                onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                className="w-full p-2 rounded border border-[#E4E2DC]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  placeholder="Precio COP"
                  value={newProd.priceCop}
                  onChange={(e) => setNewProd({ ...newProd, priceCop: Number(e.target.value) })}
                  className="w-full p-2 rounded border border-[#E4E2DC] font-mono"
                />
                <input
                  required
                  type="number"
                  placeholder="Stock"
                  value={newProd.stock}
                  onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                  className="w-full p-2 rounded border border-[#E4E2DC] font-mono"
                />
              </div>
              <select
                value={newProd.categoryId}
                onChange={(e) => setNewProd({ ...newProd, categoryId: Number(e.target.value) })}
                className="w-full p-2 rounded border border-[#E4E2DC]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1E3A5F] text-white font-semibold"
              >
                Guardar Producto
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiClient.adminCreateCategory(newCat);
                  notify('Categoría creada', 'success');
                  setNewCat({ slug: '', name: '', description: '' });
                  await loadAllAdminData();
                } catch (err) {
                  notify((err as Error).message, 'error');
                }
              }}
              className="bg-white border border-[#E4E2DC] rounded-xl p-5 space-y-3 text-xs"
            >
              <h3 className="text-sm font-semibold text-[#141413]">Nueva Categoría</h3>
              <input
                required
                placeholder="Slug (ej. edicion-limitada)"
                value={newCat.slug}
                onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })}
                className="w-full p-2 rounded border border-[#E4E2DC]"
              />
              <input
                required
                placeholder="Nombre"
                value={newCat.name}
                onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                className="w-full p-2 rounded border border-[#E4E2DC]"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg border border-[#141413] text-[#141413] font-semibold"
              >
                Crear Categoría
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E4E2DC] rounded-xl p-5 overflow-x-auto">
            <h3 className="text-sm font-semibold text-[#141413] mb-3">
              Productos en Catálogo ({products.length})
            </h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4E2DC] text-left text-[#5C5B56]">
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Nombre</th>
                  <th className="py-2 pr-3">Precio COP</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-[#F2F0EB]">
                    <td className="py-2.5 pr-3 font-mono">{p.sku}</td>
                    <td className="py-2.5 pr-3 font-medium">{p.name}</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums">
                      {formatCop(p.price_cop)}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums">{p.stock}</td>
                    <td className="py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminUpdateProduct(p.id, {
                            stock: p.stock + 5,
                            isAvailable: true,
                          });
                          notify('Stock actualizado (+5)', 'success');
                          await loadAllAdminData();
                        }}
                        className="text-[#1E3A5F] hover:underline"
                      >
                        +5 Stock
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminDeleteProduct(p.id);
                          notify('Producto eliminado', 'info');
                          await loadAllAdminData();
                        }}
                        className="text-[#B91C1C] hover:underline inline-flex items-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SIZE CHARTS & MATERIALS */}
      {tab === 'sizes' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 overflow-x-auto">
            <h3 className="text-sm font-semibold text-[#141413] mb-3">
              Tabla Base de Tallas (XS–XXL) en PostgreSQL
            </h3>
            <table className="w-full text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b border-[#E4E2DC] text-left text-[#5C5B56]">
                  <th className="py-2">Talla</th>
                  <th className="py-2">Cintura Corp.</th>
                  <th className="py-2">Cadera Corp.</th>
                  <th className="py-2">Entrepierna</th>
                  <th className="py-2">Largo</th>
                  <th className="py-2 text-right">Ajuste Rápido</th>
                </tr>
              </thead>
              <tbody>
                {sizeCharts.map((sc) => (
                  <tr key={String(sc.size_code)} className="border-b border-[#F2F0EB]">
                    <td className="py-2 font-semibold">{String(sc.size_code)}</td>
                    <td className="py-2">{String(sc.body_waist_cm)} cm</td>
                    <td className="py-2">{String(sc.body_hip_cm)} cm</td>
                    <td className="py-2">{String(sc.body_inseam_cm)} cm</td>
                    <td className="py-2">{String(sc.body_outseam_cm)} cm</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminUpdateSizeChart(String(sc.size_code), {
                            bodyWaistCm: Number(sc.body_waist_cm) + 1,
                            bodyHipCm: Number(sc.body_hip_cm),
                            bodyInseamCm: Number(sc.body_inseam_cm),
                            bodyOutseamCm: Number(sc.body_outseam_cm),
                            baseFrontRiseCm: Number(sc.base_front_rise_cm),
                            baseBackRiseCm: Number(sc.base_back_rise_cm),
                            baseThighCm: Number(sc.base_thigh_cm),
                            baseKneeCm: Number(sc.base_knee_cm),
                            baseHemCm: Number(sc.base_hem_cm),
                            baseWaistHeightCm: Number(sc.base_waist_height_cm),
                            baseKneePositionCm: Number(sc.base_knee_position_cm),
                            baseHipHeightCm: Number(sc.base_hip_height_cm),
                          });
                          notify(`Talla ${sc.size_code} actualizada`, 'success');
                          await loadAllAdminData();
                        }}
                        className="text-[#1E3A5F] hover:underline"
                      >
                        +1 cm cintura
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 overflow-x-auto">
            <h3 className="text-sm font-semibold text-[#141413] mb-3">Materiales Textiles</h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4E2DC] text-left text-[#5C5B56]">
                  <th className="py-2">Material</th>
                  <th className="py-2">Gramaje</th>
                  <th className="py-2">Recargo COP</th>
                  <th className="py-2 text-right">Estado</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((m) => (
                  <tr key={String(m.id)} className="border-b border-[#F2F0EB]">
                    <td className="py-2 font-medium">{String(m.name)}</td>
                    <td className="py-2 font-mono">{String(m.weight_gsm)} gsm</td>
                    <td className="py-2 font-mono tabular-nums">
                      {formatCop(Number(m.price_modifier_cop))}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiClient.adminUpdateMaterial(Number(m.id), {
                            isActive: !m.is_active,
                          });
                          notify('Material actualizado', 'success');
                          await loadAllAdminData();
                        }}
                        className="text-[#1E3A5F] hover:underline"
                      >
                        {m.is_active ? 'Activo (Desactivar)' : 'Inactivo (Activar)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 overflow-x-auto">
          <h3 className="text-sm font-semibold text-[#141413] mb-3">
            Pedidos Registrados ({orders.length})
          </h3>
          {orders.length === 0 ? (
            <p className="text-xs text-[#6B6A65]">Sin pedidos registrados aún.</p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4E2DC] text-left text-[#5C5B56]">
                  <th className="py-2">N° Pedido</th>
                  <th className="py-2">Cliente</th>
                  <th className="py-2">Ciudad</th>
                  <th className="py-2">Total COP</th>
                  <th className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={String(ord.id)} className="border-b border-[#F2F0EB]">
                    <td className="py-2.5 font-mono font-semibold">{String(ord.order_number)}</td>
                    <td className="py-2.5">{String(ord.customer_name)}</td>
                    <td className="py-2.5">{String(ord.shipping_city)}</td>
                    <td className="py-2.5 font-mono tabular-nums">
                      {formatCop(Number(ord.total_cop))}
                    </td>
                    <td className="py-2.5">
                      <select
                        value={String(ord.status)}
                        onChange={async (e) => {
                          await apiClient.adminUpdateOrderStatus(Number(ord.id), e.target.value);
                          notify('Estado de pedido actualizado', 'success');
                          await loadAllAdminData();
                        }}
                        className="p-1.5 rounded border border-[#E4E2DC] bg-[#F8F7F4]"
                      >
                        <option value="pendiente_de_pago">Pendiente de pago</option>
                        <option value="confirmado">Confirmado</option>
                        <option value="en_confeccion">En confección</option>
                        <option value="control_de_calidad">Control de calidad</option>
                        <option value="enviado">Enviado</option>
                        <option value="entregado">Entregado</option>
                        <option value="cancelado">Cancelado</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* USERS & DESIGNS */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E4E2DC] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#141413] mb-3">
              Clientes y Usuarios ({users.length})
            </h3>
            <div className="space-y-2 text-xs">
              {users.map((u) => (
                <div
                  key={String(u.id)}
                  className="p-3 rounded-lg border border-[#E4E2DC] flex justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#141413]">{String(u.full_name)}</div>
                    <div className="text-[#5C5B56] font-mono">{String(u.email)}</div>
                  </div>
                  <span className="font-mono text-[#1E3A5F]">{String(u.role_code)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E4E2DC] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#141413] mb-3 flex items-center gap-1.5">
              <Scissors className="w-4 h-4 text-[#1E3A5F]" />
              Diseños Guardados ({designs.length})
            </h3>
            <div className="space-y-2 text-xs">
              {designs.map((d) => (
                <div
                  key={String(d.id)}
                  className="p-3 rounded-lg border border-[#E4E2DC] flex justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#141413]">{String(d.name)}</div>
                    <div className="text-[#5C5B56] font-mono">
                      {String(d.cut_code)} · {String(d.size_code)} · {String(d.material_code)}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums">
                    {formatCop(Number(d.estimated_price_cop))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
