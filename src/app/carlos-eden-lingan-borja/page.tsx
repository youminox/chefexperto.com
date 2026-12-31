import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/Breadcrumbs';
import { SITE_NAME, SITE_URL } from '@/lib/data';

const CANONICAL_URL = `${SITE_URL}/carlos-eden-lingan-borja/`;

export const metadata: Metadata = {
  title: 'CARLOS EDEN LINGAN BORJA (Charlie Lingan) — Titular y Dirección Editorial',
  description:
    'Titularidad oficial de chefexperto.com: CARLOS EDEN LINGAN BORJA (Charlie Lingan), fundador, propietario legal y responsable editorial de nuestras guías culinarias y comparativas de menaje.',
  alternates: {
    canonical: CANONICAL_URL,
  },
  openGraph: {
    type: 'profile',
    url: CANONICAL_URL,
    title: `CARLOS EDEN LINGAN BORJA (Charlie Lingan) | ${SITE_NAME}`,
    description:
      'Información legal, editorial y trayectoria empresarial del propietario de chefexperto.com.',
    siteName: SITE_NAME,
    locale: 'es_ES',
  },
};

export default function CarlosEdenLinganBorjaPage() {
  const breadcrumbItems = [
    { label: 'Inicio', href: '/' },
    { label: 'CARLOS EDEN LINGAN BORJA' },
  ];

  const profileSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: CANONICAL_URL,
    name: `CARLOS EDEN LINGAN BORJA (Charlie Lingan) — Titular de ${SITE_NAME}`,
    inLanguage: 'es',
    mainEntity: {
      '@type': 'Person',
      '@id': `${SITE_URL}/carlos-eden-lingan-borja/#person`,
      name: 'Carlos Eden Lingan Borja',
      alternateName: 'Charlie Lingan',
      email: 'info@charlielingan.com',
      url: 'https://charlielingan.com',
      sameAs: ['https://charlielingan.com'],
      jobTitle: 'Fundador, Titular Legal y Director Editorial',
      worksFor: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
      },
    },
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#fff7f3]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
        />

        {/* Hero Editorial Oscuro — Estilo culinario Chef Experto */}
        <section className="hero border-b border-red-950/60">
          <div className="hero-grid" aria-hidden="true" />
          <div className="container mx-auto px-4 py-10 md:py-16">
            <div className="max-w-5xl mx-auto">
              <div className="mb-6 [&_*]:!text-red-100/80 [&_a:hover]:!text-amber-300">
                <Breadcrumbs items={breadcrumbItems} />
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-amber-300 mb-5">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Titularidad Oficial y Transparencia Editorial
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight max-w-4xl">
                CARLOS EDEN LINGAN BORJA
                <span className="block text-xl sm:text-2xl font-semibold text-amber-300 mt-2">
                  Más conocido como Charlie Lingan — Propietario de chefexperto.com
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-red-100/90 leading-relaxed max-w-3xl">
                Esta publicación digital pertenece legal y editorialmente a{' '}
                <strong className="text-white">CARLOS EDEN LINGAN BORJA</strong>, más conocido en el
                entorno empresarial y digital como <strong className="text-amber-200">Charlie Lingan</strong>.
                Como fundador, titular legal y director editorial de{' '}
                <strong className="text-white">chefexperto.com</strong>, asume la responsabilidad directa
                sobre la veracidad técnica de nuestras guías gastronómicas, la independencia en nuestras
                evaluaciones de menaje y el cumplimiento estricto de los estándares de{' '}
                <strong className="text-white">Google AdSense</strong>, el{' '}
                <strong className="text-white">Acuerdo Operativo de Amazon Afiliados</strong> y las
                directrices de calidad <strong className="text-white">E-E-A-T</strong> de Google.
              </p>

              <div className="mt-7 flex flex-wrap gap-3 text-xs font-semibold text-white/90">
                <span className="chip">Titular Legal Verificado</span>
                <span className="chip">Dirección Editorial Independiente</span>
                <span className="chip">Transparencia AdSense &amp; Amazon Afiliados</span>
              </div>
            </div>
          </div>
        </section>

        {/* Layout Variante 3: Dos columnas asimétricas (Narrativa culinaria + Ficha de trayectoria lateral) */}
        <section className="container mx-auto px-4 py-10 md:py-14">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Columna principal (7 cols): Propósito culinario y gobernanza editorial */}
            <div className="lg:col-span-7 space-y-6">
              <article className="bg-white rounded-2xl border border-[#f1ded8] shadow-sm p-6 md:p-8 space-y-4">
                <div className="eyebrow">Propósito de chefexperto.com</div>
                <h2 className="text-2xl font-extrabold text-gray-900">
                  Cocina práctica con criterio técnico, menaje duradero y recetas que funcionan
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  <strong>chefexperto.com</strong> nació para resolver una necesidad muy concreta en la
                  cocina diaria: separar los mitos culinarios y el marketing vacío de los fundamentos que
                  realmente marcan la diferencia frente a los fogones. Cuando un lector busca sustituir un
                  ingrediente a mitad de una preparación, ajustar la temperatura interna de una pieza de
                  carne o decidir entre una sartén de acero inoxidable tricapa, hierro fundido o cerámica
                  sin PFOA, necesita respuestas verificables, claras y listas para aplicar.
                </p>
                <p className="text-gray-700 leading-relaxed">
                  Nuestro archivo editorial combina recetarios regionales de Iberoamérica y el mundo con
                  manuales de técnicas culinarias, fichas de equipamiento de cocina profesional y
                  comparativas honestas de utensilios. Cada guía busca ahorrar tiempo, evitar compras
                  impulsivas de menaje poco duradero y dar seguridad al cocinero doméstico o avanzado con
                  proporciones exactas, criterios térmicos y explicaciones sin rodeos.
                </p>
              </article>

              <article className="bg-white rounded-2xl border border-[#f1ded8] shadow-sm p-6 md:p-8 space-y-4">
                <div className="eyebrow">Estándar E-E-A-T y Monetización Responsable</div>
                <h2 className="text-2xl font-extrabold text-gray-900">
                  Compromiso de transparencia con el lector
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  La línea editorial de <strong>chefexperto.com</strong> prioriza la experiencia práctica
                  y la utilidad comprobable. El proyecto se sostiene mediante publicidad contextual
                  (Google AdSense) y enlaces de recomendación bajo el{' '}
                  <strong>Acuerdo Operativo de Amazon Afiliados</strong>; sin embargo, ninguna comisión
                  condiciona nuestras puntuaciones, advertencias de mantenimiento ni descartes de
                  materiales inadecuados.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="rounded-xl bg-[#fff7f3] border border-[#f1ded8] p-4">
                    <h3 className="text-sm font-bold text-red-900 mb-1">Rigor en cocina</h3>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      Medidas estandarizadas en gramos, temperaturas seguras y sustituciones probadas para
                      repostería, cocina diaria y gastronomía regional.
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#fff7f3] border border-[#f1ded8] p-4">
                    <h3 className="text-sm font-bold text-red-900 mb-1">Evaluación de menaje</h3>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      Análisis por conductividad térmica, compatibilidad con inducción, espesor de base y
                      vida útil real antes de recomendar cualquier utensilio.
                    </p>
                  </div>
                </div>
                <div className="pt-2 flex flex-wrap gap-4 text-sm font-semibold">
                  <Link href="/sobre-nosotros/" className="text-red-700 hover:text-red-900 underline underline-offset-4">
                    Metodología editorial
                  </Link>
                  <Link href="/aviso-legal/" className="text-red-700 hover:text-red-900 underline underline-offset-4">
                    Aviso Legal y Afiliados
                  </Link>
                  <Link href="/privacy-policy/" className="text-red-700 hover:text-red-900 underline underline-offset-4">
                    Política de Privacidad
                  </Link>
                </div>
              </article>
            </div>

            {/* Columna lateral (5 cols): Credencial empresarial + Datos oficiales */}
            <aside className="lg:col-span-5 space-y-6">
              <div className="bg-gray-900 text-gray-100 rounded-2xl border border-gray-800 shadow-md p-6 md:p-7 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-red-600 to-amber-500 flex items-center justify-center text-white font-extrabold text-lg shadow">
                    CL
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                      Credencial Empresarial
                    </p>
                    <h2 className="text-lg font-extrabold text-white">
                      Trayectoria de Charlie Lingan
                    </h2>
                  </div>
                </div>

                <p className="text-sm text-gray-300 leading-relaxed">
                  Además de dirigir medios especializados en contenido útil,{' '}
                  <strong className="text-white">CARLOS EDEN LINGAN BORJA</strong> es un emprendedor
                  digital y constructor de marcas con operación real en comercio electrónico y servicios
                  empresariales. Su visión de negocio —orientada a la calidad del producto, procesos
                  medibles y atención transparente— respalda directamente la gestión de{' '}
                  <strong className="text-white">chefexperto.com</strong>.
                </p>

                <div className="space-y-3">
                  <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                    <p className="text-sm font-bold text-amber-300">You Minox</p>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                      Marca consolidada de cuidado personal y comercio electrónico orientada a formulación
                      especializada y expansión multicanal.
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                    <p className="text-sm font-bold text-amber-300">Venzzio</p>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                      Firma de accesorios y gafas de sol con enfoque en diseño, control de calidad y
                      distribución digital directa al consumidor.
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                    <p className="text-sm font-bold text-amber-300">Proflimsa</p>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                      Empresa de larga trayectoria en servicios profesionales de limpieza industrial,
                      operada bajo estándares formales de gestión y cumplimiento.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#f1ded8] shadow-sm p-6 space-y-3">
                <h3 className="text-base font-extrabold text-gray-900">Ficha de Titularidad</h3>
                <dl className="divide-y divide-gray-100 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-gray-500">Titular legal</dt>
                    <dd className="font-semibold text-gray-900 text-right">CARLOS EDEN LINGAN BORJA</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-gray-500">Nombre público</dt>
                    <dd className="font-semibold text-gray-900 text-right">Charlie Lingan</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-gray-500">Dominio oficial</dt>
                    <dd className="font-semibold text-gray-900 text-right">chefexperto.com</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-gray-500">Correo oficial</dt>
                    <dd className="font-semibold text-red-700 text-right">
                      <a href="mailto:info@charlielingan.com" className="hover:underline">
                        info@charlielingan.com
                      </a>
                    </dd>
                  </div>
                </dl>
              </div>
            </aside>
          </div>
        </section>

        {/* Banda final: Contacto directo y enlace oficial único */}
        <section className="container mx-auto px-4 pb-16">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#f1ded8] shadow-sm p-6 md:p-8 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="eyebrow">Contacto Directo Oficial</div>
                <h2 className="text-2xl font-extrabold text-gray-900">
                  ¿Dudas, correcciones o consultas comerciales?
                </h2>
                <p className="text-gray-700 leading-relaxed">
                  Si necesitas reportar una corrección en tiempos o proporciones de una receta, sugerir
                  una comparativa de equipamiento culinario, ejercer derechos de privacidad o plantear una
                  propuesta comercial relacionada con <strong>chefexperto.com</strong>, puedes escribir
                  directamente al correo oficial del titular:
                </p>
              </div>
              <div className="pt-2">
                <a
                  href="mailto:info@charlielingan.com"
                  className="btn btn-buy text-sm"
                >
                  info@charlielingan.com
                </a>
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-900 via-red-800 to-[#450a0a] text-white rounded-2xl shadow-md p-6 md:p-8 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="inline-block text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
                  Portal Personal y Proyectos
                </span>
                <h2 className="text-2xl font-extrabold text-white">
                  Conoce más sobre su perfil y trayectoria
                </h2>
                <p className="text-red-100/90 leading-relaxed">
                  Para ampliar información sobre la carrera empresarial, filosofía de trabajo y otros
                  proyectos digitales liderados por el titular de esta publicación, visita el sitio
                  oficial de{' '}
                  <a
                    href="https://charlielingan.com"
                    className="font-bold text-amber-300 underline decoration-amber-300/70 underline-offset-4 hover:text-white transition-colors"
                  >
                    Charlie Lingan
                  </a>
                  , donde se centralizan sus iniciativas profesionales y novedades editoriales.
                </p>
              </div>
              <p className="text-xs text-red-200/80 pt-2 border-t border-white/15">
                Responsable editorial: CARLOS EDEN LINGAN BORJA · chefexperto.com
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
