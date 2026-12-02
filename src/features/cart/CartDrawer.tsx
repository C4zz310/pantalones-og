import React, { useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { formatCop, useApp } from '../../store/appStore';

export const CartDrawer: React.FC = () => {
  const { cart, cartDrawerOpen, setCartDrawerOpen, refreshCart, notify, user } = useApp();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [orderCreated, setOrderCreated] = useState<{
    order_number: string;
    total_cop: number;
    status: string;
  } | null>(null);

  const [form, setForm] = useState({
    customerName: user?.fullName || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    shippingCity: user?.city || 'Bogotá',
    shippingAddress: user?.address || '',
    notes: '',
  });

  if (!cartDrawerOpen) return null;

  const updateQty = async (itemId: number, quantity: number) => {
    try {
      await apiClient.updateCartQuantity(itemId, quantity);
      await refreshCart();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const removeItem = async (itemId: number) => {
    try {
      await apiClient.removeCartItem(itemId);
      await refreshCart();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiClient.createOrder({
        customerName: form.customerName || user?.fullName || '',
        customerEmail: form.customerEmail || user?.email || '',
        customerPhone: form.customerPhone,
        shippingCity: form.shippingCity,
        shippingAddress: form.shippingAddress,
        notes: form.notes || undefined,
      });
      const ord = res.order as { order_number: string; total_cop: number; status: string };
      setOrderCreated(ord);
      setCheckoutOpen(false);
      await refreshCart();
      notify(`Pedido ${ord.order_number} registrado en estado Pendiente de pago`, 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
      onClick={() => setCartDrawerOpen(false)}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E4E2DC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E2DC]">
          <h2 className="text-base font-semibold text-[#141413]">
            Carrito de Compras ({cart.items.length})
          </h2>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="p-1.5 rounded hover:bg-[#F2F0EB]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {orderCreated ? (
            <div className="p-5 rounded-xl bg-[#F8F7F4] border border-[#E4E2DC] space-y-3">
              <div className="text-xs font-mono text-[#1E3A5F] font-semibold">
                Pedido Registrado · {orderCreated.order_number}
              </div>
              <h3 className="text-lg font-semibold text-[#141413]">
                Estado: Pendiente de pago
              </h3>
              <p className="text-xs text-[#5C5B56] leading-relaxed">
                Tu pedido fue guardado en PostgreSQL con toda la configuración de tus prendas. No
                se ha procesado ningún cobro automático en línea.
              </p>
              <div className="text-sm font-mono tabular-nums font-semibold pt-2 border-t border-[#E4E2DC]">
                Total a pagar: {formatCop(orderCreated.total_cop)}
              </div>
              <button
                type="button"
                onClick={() => {
                  setOrderCreated(null);
                  setCartDrawerOpen(false);
                }}
                className="w-full py-2.5 text-xs font-semibold rounded-lg bg-[#141413] text-white"
              >
                Continuar explorando
              </button>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="text-center py-16 space-y-2">
              <p className="text-sm text-[#5C5B56]">Tu carrito está vacío.</p>
              <p className="text-xs text-[#6B6A65]">
                Agrega pantalones del catálogo o envía un diseño personalizado desde el Estudio 2D.
              </p>
            </div>
          ) : checkoutOpen ? (
            <form id="checkout-form" onSubmit={handleCheckout} className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[#E4E2DC]">
                <h3 className="text-sm font-semibold text-[#141413]">Datos de Envío y Registro</h3>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="text-xs text-[#1E3A5F] underline"
                >
                  Volver al carrito
                </button>
              </div>
              <label className="block">
                <span className="font-medium text-[#141413]">Nombre completo</span>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                  className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
                />
              </label>
              <label className="block">
                <span className="font-medium text-[#141413]">Correo electrónico</span>
                <input
                  required
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => setForm((f) => ({ ...f, customerEmail: e.target.value }))}
                  className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
                />
              </label>
              <label className="block">
                <span className="font-medium text-[#141413]">Teléfono / WhatsApp</span>
                <input
                  required
                  value={form.customerPhone}
                  onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))}
                  className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
                />
              </label>
              <label className="block">
                <span className="font-medium text-[#141413]">Ciudad (Colombia)</span>
                <input
                  required
                  value={form.shippingCity}
                  onChange={(e) => setForm((f) => ({ ...f, shippingCity: e.target.value }))}
                  className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
                />
              </label>
              <label className="block">
                <span className="font-medium text-[#141413]">Dirección de entrega</span>
                <input
                  required
                  value={form.shippingAddress}
                  onChange={(e) => setForm((f) => ({ ...f, shippingAddress: e.target.value }))}
                  className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
                />
              </label>
              <label className="block">
                <span className="font-medium text-[#141413]">Notas de confección (opcional)</span>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full mt-1 p-2 rounded border border-[#E4E2DC]"
                />
              </label>
              <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E4E2DC] text-[11px] text-[#5C5B56]">
                Al confirmar se registrará el pedido con estado <strong>Pendiente de pago</strong> en
                pesos colombianos (COP) para validación y coordinación en taller.
              </div>
            </form>
          ) : (
            cart.items.map((item) => {
              const title =
                item.item_type === 'product'
                  ? item.product_name || 'Pantalón Catálogo'
                  : item.design_name || (item.snapshot?.name as string) || 'Diseño Personalizado 2D';
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-lg border border-[#E4E2DC] bg-[#F8F7F4] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono text-[#6B6A65]">
                        {item.item_type === 'custom_design' ? 'Diseño Personalizado 2D' : 'Catálogo'} · Talla {item.size_code}
                      </div>
                      <h4 className="text-sm font-semibold text-[#141413]">{title}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1 text-[#B91C1C] hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center border border-[#E4E2DC] rounded bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, Math.max(1, item.quantity - 1))}
                        className="p-1.5 hover:bg-[#F2F0EB]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-mono tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity + 1)}
                        className="p-1.5 hover:bg-[#F2F0EB]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-mono tabular-nums font-semibold text-[#141413]">
                      {formatCop(item.unit_price_cop * item.quantity)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.items.length > 0 && !orderCreated && (
          <div className="p-5 border-t border-[#E4E2DC] bg-[#F8F7F4] space-y-3">
            <div className="space-y-1 text-xs font-mono tabular-nums">
              <div className="flex justify-between text-[#5C5B56]">
                <span>Subtotal</span>
                <span>{formatCop(cart.subtotalCop)}</span>
              </div>
              <div className="flex justify-between text-[#5C5B56]">
                <span>Envío nacional (gratis desde $350.000 COP)</span>
                <span>{cart.shippingCop === 0 ? 'Gratis' : formatCop(cart.shippingCop)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#141413] pt-1 border-t border-[#E4E2DC]">
                <span>Total</span>
                <span>{formatCop(cart.totalCop)}</span>
              </div>
            </div>

            {checkoutOpen ? (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full py-3 text-sm font-semibold rounded-lg bg-[#1E3A5F] text-white hover:bg-[#162C49]"
              >
                {submitting ? 'Registrando pedido...' : 'Confirmar Pedido (Pendiente de Pago)'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setForm((f) => ({
                    ...f,
                    customerName: f.customerName || user?.fullName || '',
                    customerEmail: f.customerEmail || user?.email || '',
                    customerPhone: f.customerPhone || user?.phone || '',
                    shippingCity: f.shippingCity || user?.city || 'Bogotá',
                    shippingAddress: f.shippingAddress || user?.address || '',
                  }));
                  setCheckoutOpen(true);
                }}
                className="w-full py-3 text-sm font-semibold rounded-lg bg-[#1E3A5F] text-white hover:bg-[#162C49]"
              >
                Finalizar Pedido
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
