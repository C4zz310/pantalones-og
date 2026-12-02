import React, { useEffect, useState } from 'react';
import { ArrowRight, Ruler, Scissors, ShieldCheck } from 'lucide-react';
import { apiClient, type ApiProduct } from '../services/apiClient';
import { formatCop, useApp } from '../store/appStore';

export const HomePage: React.FC = () => {
  const { navigate } = useApp();
  const [featured, setFeatured] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .listProducts()
      .then((res) => setFeatured(res.products.slice(0, 6)))
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-[#F8F7F4]">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E4E2DC] rounded-xl overflow-hidden">
          <div className="lg:col-span-5 p-8 lg:p-12 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="text-xs font-mono text-[#5C5B56] tracking-wide">
                Patronaje 2D Paramétrico · Confección a Medida
              </div>
              <h1
                className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#141413] leading-[1.08]"
                style={{ fontFamily: 'Outfit, sans-serif', textWrap: 'balance' }}
              >
                Diseña pantalones con geometría de confección real.
              </h1>
              <p className="text-base text-[#52524E] leading-relaxed max-w-md">
                Ajusta cintura, cadera, tiro y caídas en centímetros, personaliza bolsillos y
                materiales textiles 2D, y exporta tu ficha técnica lista para taller.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-8">
              <button
                type="button"
                onClick={() => navigate('designer')}
                className="px-5 py-3 text-sm font-semibold rounded-lg bg-[#1E3A5F] text-white hover:bg-[#162C49] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                Abrir Diseñador 2D
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('catalog')}
                className="px-5 py-3 text-sm font-medium rounded-lg border border-[#141413] text-[#141413] hover:bg-[#F2F0EB] transition-colors whitespace-nowrap shrink-0"
              >
                Ver Catálogo
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[320px] lg:min-h-[480px] relative bg-[#EAE7DF]">
            <img
              src="/src/assets/images/hero_atelier_denim_1796241023060.jpg"
              alt="Mesa de patronaje y confección en Pantalones Studio"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Featured Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between border-b border-[#E4E2DC] pb-4 mb-8">
          <div>
            <h2
              className="text-2xl font-semibold text-[#141413]"
              style={{ fontFamily: 'Outfit, sans-serif' }}
            >
              Colección de Taller
            </h2>
            <p className="text-sm text-[#5C5B56] mt-1">
              Prendas base disponibles para compra directa o personalización en el editor 2D.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="text-sm font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0"
          >
            Explorar todo
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-xl bg-white border border-[#E4E2DC] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((prod) => (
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
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-mono tabular-nums font-semibold text-[#141413]">
                      {formatCop(prod.price_cop)}
                    </span>
                    <span className="text-xs text-[#5C5B56]">
                      {prod.stock > 0 ? 'Disponible' : 'Agotado'}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Craftsmanship Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white border border-[#E4E2DC] rounded-xl p-8">
          <div className="space-y-2">
            <Scissors className="w-5 h-5 text-[#1E3A5F]" />
            <h3 className="text-base font-semibold text-[#141413]">12 Cortes Diferenciados</h3>
            <p className="text-sm text-[#5C5B56] leading-relaxed">
              Desde Skinny hasta Baggy, Barrel, Wide Leg, Flare y Mom Jeans con holguras y curvas
              propias.
            </p>
          </div>
          <div className="space-y-2">
            <Ruler className="w-5 h-5 text-[#1E3A5F]" />
            <h3 className="text-base font-semibold text-[#141413]">Patronaje en Centímetros</h3>
            <p className="text-sm text-[#5C5B56] leading-relaxed">
              Separación clara entre medida corporal, holgura de confección y medida de prenda
              terminada.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#1E3A5F]" />
            <h3 className="text-base font-semibold text-[#141413]">Ficha Técnica PDF y SVG</h3>
            <p className="text-sm text-[#5C5B56] leading-relaxed">
              Descarga vistas frontal y posterior en SVG editable, PNG de alta resolución y PDF de
              taller.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
