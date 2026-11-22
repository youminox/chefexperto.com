import Link from 'next/link';
import Image from 'next/image';
import { getAllCategories, getRecentPosts, getCategoryUrl, getPostUrl, getImageUrl } from '@/lib/data';
import AmazonAffiliateBox from '@/components/AmazonAffiliateBox';
import { getContextualAmazonProducts } from '@/lib/amazon';

interface SidebarProps {
  slug?: string;
  category?: string;
  title?: string;
}

export default async function Sidebar({
  slug = 'utensilios',
  category = 'utensilios',
  title = 'Utensilios y Equipos de Cocina',
}: SidebarProps = {}) {
  const categories = await getAllCategories();
  const recentPosts = await getRecentPosts(5); // Get 5 recent posts
  const amazonContext = getContextualAmazonProducts(slug, category, title);

  return (
    <aside className="w-full space-y-8">
      {/* Recomendación Contextual Amazon Associates */}
      <AmazonAffiliateBox
        variant="sidebar"
        sectionTitle={amazonContext.sectionTitle}
        sectionSubtitle={amazonContext.sectionSubtitle}
        products={amazonContext.products}
      />

      {/* Categorías Populares */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4 border-b border-gray-200 pb-2">
          Categorías Populares
        </h3>
        <ul className="space-y-3">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link 
                href={getCategoryUrl(category.slug)}
                className="flex items-center justify-between group"
              >
                <span className="text-gray-700 group-hover:text-red-700 transition-colors">
                  {category.name}
                </span>
                {category.count !== undefined && (
                  <span className="bg-gray-100 text-gray-600 text-xs font-medium px-2 py-1 rounded-full group-hover:bg-red-50 group-hover:text-red-700 transition-colors">
                    {category.count}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Artículos Recientes */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 sticky top-20">
        <h3 className="text-xl font-bold text-gray-900 mb-4 border-b border-gray-200 pb-2">
          Artículos Recientes
        </h3>
        <div className="space-y-4">
          {recentPosts.map((post) => {
            const imageUrl = getImageUrl(post.featuredImageUrl);
            return (
              <Link href={getPostUrl(post)} key={post.slug} className="flex gap-4 group items-center">
                <div className="relative w-20 h-20 flex-shrink-0 rounded-md overflow-hidden bg-gray-100">
                  {imageUrl && (
                    <Image
                      src={imageUrl}
                      alt={post.title}
                      fill
                      sizes="80px"
                      className="object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-gray-900 group-hover:text-red-700 transition-colors line-clamp-2 leading-tight mb-1">
                    {post.title}
                  </h4>
                  <span className="text-xs text-gray-500">
                    {post.date ? new Date(post.date).toLocaleDateString('es-ES', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
