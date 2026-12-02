import React, { useEffect, useState } from 'react';
import { ArrowLeft, Search, SlidersHorizontal } from 'lucide-react';
import { createInitialDesign } from '../designer/data/patternsAndSizes';
import { apiClient, type ApiProduct } from '../../services/apiClient';
import { formatCop, useApp } from '../../store/appStore';
import { useDesigner } from '../../store/designerStore';
import type { CutCode, MaterialCode, SizeCode } from '../../types/designer';

export const CatalogPage: React.FC = () => {
  const { navigate } = useApp();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categories, setCategories] = useState<Array<{ slug: string; name: string }>>([]);
  const [patterns, setPatterns] = useState<Array<{ cut_code: string; name: string }>>([]);
  const [materials, setMaterials] = useState<Array<{ code: string; name: string }>>([]);

  const [category, setCategory] = useState('');
  const [cut, setCut] = useState('');
  const [material, setMaterial] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .getMetadata()
      .then((meta) => {
        setCategories(meta.categories);
        setPatterns(meta.patterns);
        setMaterials(meta.materials);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setLoading(true);
    apiClient
      .listProducts({
        category: category || undefined,
        cut: cut || undefined,
        material: material || undefined,
        search: search || undefined,
      })
      .then((res) => setProducts(res.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category, cut, material, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E2DC] pb-5">
        <div>
          <h1
            className="text-3xl font-semibold text-[#141413]"
            style={{ fontFamily: 'Outfit, sans-serif' }}
          >
            Catálogo de Pantalones
          </h1>
          <p className="text-sm text-[#5C5B56] mt-1">
            Prendas listas para pedido o base para personalización 2D en Pantalones Studio.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6B6A65] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o SKU..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E2DC] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-[#E4E2DC]">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C5B56] px-2">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filtros:
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="text-xs px-3 py-2 rounded-md border border-[#E4E2DC] bg-[#F8F7F4]"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={cut}
          onChange={(e) => setCut(e.target.value)}
          className="text-xs px-3 py-2 rounded-md border border-[#E4E2DC] bg-[#F8F7F4]"
        >
          <option value="">Todos los cortes</option>
          {patterns.map((p) => (
            <option key={p.cut_code} value={p.cut_code}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={material}
          onChange={(e) => setMaterial(e.target.value)}
          className="text-xs px-3 py-2 rounded-md border border-[#E4E2DC] bg-[#F8F7F4]"
        >
          <option value="">Todos los materiales</option>
          {materials.map((m) => (
            <option key={m.code} value={m.code}>
              {m.name}
            </option>
          ))}
        </select>

        {(category || cut || material || search) && (
          <button
            type="button"
            onClick={() => {
              setCategory('');
              setCut('');
              setMaterial('');
              setSearch('');
            }}
            className="text-xs text-[#1E3A5F] underline ml-auto px-2"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 rounded-xl bg-white border border-[#E4E2DC] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#E4E2DC] rounded-xl p-12 text-center space-y-2">
          <p className="text-base font-medium text-[#141413]">
            No encontramos pantalones con esos criterios.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('');
              setCut('');
              setMaterial('');
              setSearch('');
            }}
            className="text-sm text-[#1E3A5F] underline"
          >
            Ver todo el catálogo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((prod) => (
            <article
              key={prod.id}
              onClick={() => navigate('product', prod.id)}
              className="group bg-white border border-[#E4E2DC] rounded-xl overflow-hidden cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] bg-[#F2F0EB] overflow-hidden">
                <img
                  src={prod.image_url}
                  alt={prod.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-4 space-y-1.5">
                <div className="text-xs text-[#6B6A65] font-mono">
                  {prod.category_name} · {prod.cut_name || 'Recto'} · {prod.material_name || 'Denim'}
                </div>
                <h3 className="text-base font-semibold text-[#141413]">{prod.name}</h3>
                <p className="text-xs text-[#5C5B56] line-clamp-2">{prod.description}</p>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-sm font-mono tabular-nums font-semibold text-[#141413]">
                    {formatCop(prod.price_cop)}
                  </span>
                  <span className="text-xs text-[#5C5B56]">Stock: {prod.stock}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProductDetailPage: React.FC = () => {
  const { selectedProductId, navigate, notify, refreshCart, setCartDrawerOpen } = useApp();
  const { loadDesign } = useDesigner();
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [sizeCode, setSizeCode] = useState<SizeCode>('M');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedProductId) return;
    setLoading(true);
    apiClient
      .getProduct(selectedProductId)
      .then((res) => setProduct(res.product))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [selectedProductId]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 rounded-xl bg-white border border-[#E4E2DC] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-base text-[#141413]">Producto no encontrado.</p>
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="px-4 py-2 text-sm rounded-lg border border-[#E4E2DC] bg-white"
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  const handleAdd = async () => {
    try {
      await apiClient.addToCart({
        itemType: 'product',
        productId: product.id,
        sizeCode,
        quantity: qty,
      });
      await refreshCart();
      setCartDrawerOpen(true);
      notify(`${product.name} agregado al carrito`, 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleCustomizeInStudio = () => {
    const base = createInitialDesign(
      (product.cut_code as CutCode) || 'recto',
      sizeCode,
      (product.material_code as MaterialCode) || 'denim',
    );
    loadDesign({ ...base, name: `${product.name} (Personalizado)` });
    navigate('designer');
    notify('Base cargada en el diseñador 2D', 'info');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate('catalog')}
        className="inline-flex items-center gap-1.5 text-sm text-[#5C5B56] hover:text-[#141413]"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al catálogo
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white border border-[#E4E2DC] rounded-xl p-6 lg:p-8">
        <div className="lg:col-span-7 aspect-[4/3] bg-[#F2F0EB] rounded-lg overflow-hidden">
          <img
            src={product.image_url}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="text-xs font-mono text-[#6B6A65]">
              {product.sku} · {product.category_name}
            </div>
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#141413]"
              style={{ fontFamily: 'Outfit, sans-serif' }}
            >
              {product.name}
            </h1>
            <div className="text-2xl font-mono tabular-nums font-semibold text-[#1E3A5F]">
              {formatCop(product.price_cop)}
            </div>
            <p className="text-sm text-[#52524E] leading-relaxed">{product.description}</p>

            <div className="grid grid-cols-2 gap-3 pt-2 text-xs font-mono border-t border-[#E4E2DC]">
              <div>
                <span className="text-[#6B6A65] block">Corte</span>
                <span className="font-semibold text-[#141413]">{product.cut_name || 'Recto'}</span>
              </div>
              <div>
                <span className="text-[#6B6A65] block">Material</span>
                <span className="font-semibold text-[#141413]">
                  {product.material_name || 'Denim'}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="text-xs font-semibold text-[#141413] block">Seleccionar Talla</span>
              <div className="grid grid-cols-6 gap-1.5">
                {(product.available_sizes || ['XS', 'S', 'M', 'L', 'XL', 'XXL']).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSizeCode(sz as SizeCode)}
                    className={`py-2 text-xs font-mono font-semibold rounded-md border ${
                      sizeCode === sz
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#141413] border-[#E4E2DC]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <span className="text-xs font-semibold text-[#141413]">Cantidad:</span>
              <div className="flex items-center border border-[#E4E2DC] rounded-md">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-sm hover:bg-[#F2F0EB]"
                >
                  -
                </button>
                <span className="px-3 py-1.5 text-xs font-mono tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 20, q + 1))}
                  className="px-3 py-1.5 text-sm hover:bg-[#F2F0EB]"
                >
                  +
                </button>
              </div>
              <span className="text-xs text-[#6B6A65]">
                {product.stock > 0 ? `${product.stock} disponibles` : 'Agotado'}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E4E2DC]">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!product.is_available || product.stock <= 0}
              className="w-full py-3 text-sm font-semibold rounded-lg bg-[#1E3A5F] text-white hover:bg-[#162C49] disabled:opacity-45 transition-colors"
            >
              Agregar al Carrito
            </button>
            <button
              type="button"
              onClick={handleCustomizeInStudio}
              className="w-full py-3 text-sm font-medium rounded-lg border border-[#141413] text-[#141413] hover:bg-[#F2F0EB] transition-colors"
            >
              Personalizar este corte en el Estudio 2D
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
