import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumbs from '@/components/Breadcrumbs';
import pagesData from '../../../data/pages.json';
import { SITE_NAME, SITE_URL } from '@/lib/data';

const page = pagesData.find((p: any) => p.slug === 'aviso-legal');

export const metadata: Metadata = {
  title: 'Aviso Legal',
  description: 'Aviso legal de Chef Experto. Términos y condiciones de uso del sitio web.',
  alternates: { canonical: `${SITE_URL}/aviso-legal/` },
};

export default function AvisoLegalPage() {
  const breadcrumbItems = [
    { label: 'Inicio', href: '/' },
    { label: 'Aviso Legal' },
  ];

  return (
    <>
      <Header />
      <main className="min-h-screen">
        <div className="container mx-auto px-4 py-6">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
        <div className="container mx-auto px-4 pb-12">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8 max-w-3xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-900 mb-6">Aviso Legal</h1>
            {page ? (
              <div className="article-content" dangerouslySetInnerHTML={{ __html: page.content }} />
            ) : (
              <div className="article-content">
                <p>Este es el aviso legal de {SITE_NAME}.</p>
              </div>
            )}

            {/* Declaración Oficial de Afiliación de Amazon Associates */}
            <div className="mt-8 pt-6 border-t border-gray-200 article-content">
              <h2 className="text-xl font-bold text-gray-900 mb-3">
                Participación en el Programa de Afiliados de Amazon
              </h2>
              <p className="text-gray-700 leading-relaxed mb-3">
                <strong>{SITE_NAME}</strong> (<code>chefexperto.com</code>) participa en el Programa de Afiliados de Amazon EU y Amazon Services LLC Associates Program, programas de publicidad para afiliados diseñados para ofrecer a sitios web un modo de obtener comisiones por publicidad, publicitando e incluyendo enlaces a <strong>Amazon.es</strong> (ID de seguimiento: <code>chefexperto-21</code>) y <strong>Amazon.com</strong> (ID de seguimiento: <code>chefexperto-20</code>).
              </p>
              <p className="text-gray-700 leading-relaxed">
                En calidad de Afiliado de Amazon, obtenemos ingresos por las compras adscritas que cumplen los requisitos aplicables. Esto no supone ningún coste adicional para el usuario y nos ayuda a mantener las más de 5,700 guías culinarias, recetas verificadas y herramientas gratuitas de este portal.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
