import { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/Breadcrumbs';
import { SITE_NAME, SITE_URL } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Sobre Nosotros — Equipo Editorial y Metodología Culinaria',
  description:
    'Conoce el proyecto editorial detrás de Chef Experto: cómo verificamos recetas internacionales, temperaturas de cocción, equivalencias y reseñas de utensilios.',
  alternates: { canonical: `${SITE_URL}/sobre-nosotros/` },
};

export default function SobreNosotrosPage() {
  const breadcrumbItems = [
    { label: 'Inicio', href: '/' },
    { label: 'Sobre Nosotros' },
  ];

  const aboutSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: `${SITE_URL}/sobre-nosotros/`,
    name: `Sobre Nosotros — ${SITE_NAME}`,
    mainEntity: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      email: 'info@charlielingan.com',
      founder: {
        '@type': 'Person',
        name: 'Carlos Eden Lingan Borja',
        alternateName: 'Charlie Lingan',
      },
    },
  };

  return (
    <>
      <Header />
      <main className="min-h-screen">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }}
        />
        <div className="container mx-auto px-4 py-6">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
        <div className="container mx-auto px-4 pb-12">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-10 max-w-3xl mx-auto space-y-6 text-gray-700 leading-relaxed">
            <h1 className="text-3xl font-bold text-gray-900">
              Sobre Nosotros y Metodología Editorial
            </h1>

            <p>
              <strong>{SITE_NAME}</strong> es una publicación gastronómica en español dedicada a reunir recetas tradicionales de Iberoamérica y el mundo, guías técnicas de cocina, sustituciones de ingredientes y comparativas prácticas de menaje y utensilios.
            </p>

            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900">
                Estándares de Verificación Culinaria
              </h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Medidas y temperaturas reproducibles:</strong> Estandarizamos proporciones en gramos, mililitros y temperaturas internas en °C/°F para que cada receta funcione tanto en cocinas domésticas como profesionales.
                </li>
                <li>
                  <strong>Seguridad alimentaria:</strong> En carnes, aves, pescados y conservas seguimos referencias de inocuidad alimentaria (puntos de cocción segura, refrigeración y cadena de frío).
                </li>
                <li>
                  <strong>Análisis independiente de utensilios:</strong> Evaluamos materiales como hierro fundido, acero inoxidable tricapa, acero al carbono y cerámica libre de PFOA por conductividad térmica, durabilidad y mantenimiento real.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-bold text-gray-900">
                Transparencia, Titularidad y Afiliados
              </h2>
              <p>
                Este sitio web es editado y gestionado por{' '}
                <Link href="/carlos-eden-lingan-borja/" className="font-semibold text-red-700 hover:underline">
                  CARLOS EDEN LINGAN BORJA
                </Link>{' '}
                (Charlie Lingan, Lima, Perú). {SITE_NAME} se financia mediante publicidad display (Google AdSense) y la participación en el Programa de Afiliados de Amazon, lo que nos permite mantener todo el recetario y guías técnicas gratuitos sin coste extra para el lector.
              </p>
              <p>
                Si deseas sugerir una receta, reportar una corrección en tiempos o proporciones o proponer una colaboración editorial, visita nuestra página de{' '}
                <Link href="/hola-hablamos/" className="font-semibold text-red-700 hover:underline">
                  Contacto
                </Link>{' '}
                o escríbenos a{' '}
                <a href="mailto:info@charlielingan.com" className="font-semibold text-red-700 hover:underline">
                  info@charlielingan.com
                </a>
                . También puedes consultar nuestro{' '}
                <Link href="/aviso-legal/" className="font-semibold text-red-700 hover:underline">
                  Aviso Legal
                </Link>{' '}
                y{' '}
                <Link href="/privacy-policy/" className="font-semibold text-red-700 hover:underline">
                  Política de Privacidad
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
