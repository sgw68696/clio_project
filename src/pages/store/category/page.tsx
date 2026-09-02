import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import Navbar from '@/components/feature/Navbar';
import Footer from '@/components/feature/Footer';

interface ShopifyVariant {
  id: string;
  title: string;
  price: { amount: string; currencyCode: string };
  availableForSale: boolean;
  quantityAvailable: number;
}

interface ShopifyProduct {
  id: string;
  title: string;
  handle: string;
  description: string;
  descriptionHtml: string;
  productType: string;
  tags: string[];
  featuredImage: { url: string; altText: string } | null;
  images: { edges: { node: { url: string; altText: string } }[] };
  priceRange: {
    minVariantPrice: { amount: string; currencyCode: string };
    maxVariantPrice: { amount: string; currencyCode: string };
  };
  variants: { edges: { node: ShopifyVariant }[] };
  availableForSale: boolean;
}

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

const formatPrice = (amount: string, currencyCode: string) => {
  const num = parseFloat(amount);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode }).format(num);
};

const extractNumericId = (gid: string) => gid.split('/').pop() || '';

// Map URL slugs to display names and Shopify productType values
const CATEGORY_MAP: Record<string, { label: string; description: string; icon: string; heroImage: string }> = {
  evictions: {
    label: 'Evictions',
    description: 'Professional eviction document packages to help landlords navigate the legal process with confidence.',
    icon: 'ri-home-2-line',
    heroImage: 'https://readdy.ai/api/search-image?query=professional%20legal%20eviction%20notice%20document%20on%20clean%20white%20desk%20with%20gavel%20and%20pen%2C%20minimalist%20law%20office%20setting%2C%20neutral%20tones%2C%20high%20contrast%2C%20sharp%20focus%2C%20modern%20legal%20aesthetic&width=1400&height=500&seq=cat-evictions&orientation=landscape',
  },
  divorces: {
    label: 'Divorces',
    description: 'Complete divorce document packages designed to simplify the legal separation process step by step.',
    icon: 'ri-scales-3-line',
    heroImage: 'https://readdy.ai/api/search-image?query=professional%20legal%20divorce%20document%20papers%20on%20clean%20white%20desk%20with%20wedding%20ring%20and%20pen%2C%20minimalist%20law%20office%2C%20neutral%20tones%2C%20high%20contrast%2C%20modern%20legal%20aesthetic&width=1400&height=500&seq=cat-divorces&orientation=landscape',
  },
  mediations: {
    label: 'Mediations',
    description: 'Structured mediation document packages to help parties reach fair agreements outside of court.',
    icon: 'ri-shake-hands-line',
    heroImage: 'https://readdy.ai/api/search-image?query=professional%20legal%20mediation%20agreement%20document%20on%20clean%20white%20desk%20with%20two%20pens%20and%20handshake%20concept%2C%20minimalist%20law%20office%2C%20neutral%20tones%2C%20modern%20legal%20aesthetic&width=1400&height=500&seq=cat-mediations&orientation=landscape',
  },
  'small-claims': {
    label: 'Small Claims',
    description: 'Ready-to-file small claims court document packages for individuals seeking justice without an attorney.',
    icon: 'ri-bank-line',
    heroImage: 'https://readdy.ai/api/search-image?query=professional%20legal%20small%20claims%20court%20document%20on%20clean%20white%20desk%20with%20gavel%20and%20legal%20forms%2C%20minimalist%20law%20office%2C%20neutral%20tones%2C%20modern%20legal%20aesthetic&width=1400&height=500&seq=cat-smallclaims&orientation=landscape',
  },
  'business-formation': {
    label: 'Business Formation',
    description: 'Essential business formation document packages to legally establish your LLC, corporation, or partnership.',
    icon: 'ri-building-2-line',
    heroImage: 'https://readdy.ai/api/search-image?query=professional%20business%20formation%20legal%20document%20on%20clean%20white%20desk%20with%20pen%20and%20corporate%20seal%2C%20minimalist%20modern%20office%2C%20neutral%20tones%2C%20high%20contrast%2C%20modern%20legal%20aesthetic&width=1400&height=500&seq=cat-bizformation&orientation=landscape',
  },
};

const DEFAULT_CATEGORY = {
  label: 'Documents',
  description: 'Browse our professional legal document packages.',
  icon: 'ri-file-text-line',
  heroImage: 'https://readdy.ai/api/search-image?query=professional%20legal%20documents%20stack%20on%20clean%20white%20desk%20with%20pen%20and%20gavel%2C%20minimalist%20law%20office%20setting%2C%20neutral%20tones%2C%20high%20contrast%2C%20modern%20legal%20aesthetic&width=1400&height=500&seq=cat-default&orientation=landscape',
};

const normalizeType = (type: string) => type.toLowerCase().replace(/\s+/g, '-');

// Keywords per category umbrella (keyed by URL slug)
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  divorces: ['divorce', 'family law', 'family-law', 'restraining order', 'restraining-order', 'domestic', 'custody', 'separation', 'spousal'],
  mediations: ['mediation', 'mediations', 'dispute resolution', 'dispute-resolution', 'settlement agreement', 'out-of-court', 'arbitration', 'conciliation'],
  evictions: ['eviction', 'evictions', 'unlawful detainer', 'notice to quit', 'notice to vacate', 'landlord', 'tenant removal'],
  'small-claims': ['small claims', 'small-claims', 'small claim'],
  'business-formation': ['business formation', 'llc', 'corporation', 'partnership', 'incorporation', 'articles of organization'],
};

const matchesSlug = (p: ShopifyProduct, slug: string): boolean => {
  const typeSlug = normalizeType(p.productType || '');
  const tagSlugs = p.tags.map(t => normalizeType(t));
  const titleLower = p.title.toLowerCase();
  const typeLower = (p.productType || '').toLowerCase();
  const tagsLower = p.tags.map(t => t.toLowerCase());
  const keywords = CATEGORY_KEYWORDS[slug] || [];

  // Exact slug match on type or tags
  if (typeSlug === slug || tagSlugs.includes(slug)) return true;
  // Keyword match on type, tags, or title
  if (keywords.some(kw => typeLower.includes(kw))) return true;
  if (keywords.some(kw => tagsLower.some(tag => tag.includes(kw)))) return true;
  if (keywords.some(kw => titleLower.includes(kw))) return true;

  return false;
};

const ProductCard = ({ product }: { product: ShopifyProduct }) => {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const numericId = extractNumericId(product.id);
  const price = product.priceRange.minVariantPrice;
  const maxPrice = product.priceRange.maxVariantPrice;
  const hasRange = parseFloat(price.amount) !== parseFloat(maxPrice.amount);
  const imageUrl =
    product.featuredImage?.url ||
    'https://readdy.ai/api/search-image?query=legal%20document%20professional%20clean%20white%20background%20minimalist%20paper%20contract&width=400&height=400&seq=store-placeholder&orientation=squarish';
  const firstVariant = product.variants?.edges?.[0]?.node;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstVariant || !product.availableForSale) return;
    addItem({
      variantId: firstVariant.id,
      productId: product.id,
      title: product.title,
      variantTitle: firstVariant.title,
      price: firstVariant.price.amount,
      currencyCode: firstVariant.price.currencyCode,
      imageUrl: product.featuredImage?.url || '',
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="group bg-white border border-gray-100 rounded-lg overflow-hidden hover:border-[#00cfff] transition-all duration-300 flex flex-col">
      <Link to={`/store/product/${numericId}`} className="block">
        <div className="w-full h-48 overflow-hidden bg-gray-50">
          <img
            src={imageUrl}
            alt={product.featuredImage?.altText || product.title}
            className="w-full h-full object-top object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      </Link>
      <div className="p-4 flex flex-col flex-1">
        {product.productType && (
          <span className="text-xs font-semibold text-[#00cfff] uppercase tracking-wide mb-1">
            {product.productType}
          </span>
        )}
        <Link to={`/store/product/${numericId}`} className="flex-1">
          <h3 className="text-sm font-bold text-gray-900 leading-snug mb-2 hover:text-[#00b8e6] transition-colors">
            {product.title}
          </h3>
        </Link>
        {product.description && (
          <p className="text-xs text-gray-400 mb-3 line-clamp-2">{product.description}</p>
        )}
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-base font-black text-gray-900">
              {formatPrice(price.amount, price.currencyCode)}
            </span>
            {hasRange && (
              <span className="text-xs text-gray-400 ml-1">
                – {formatPrice(maxPrice.amount, maxPrice.currencyCode)}
              </span>
            )}
          </div>
          {!product.availableForSale && (
            <span className="text-xs font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
              Sold Out
            </span>
          )}
        </div>
        <button
          onClick={handleAddToCart}
          disabled={!product.availableForSale}
          className={`w-full py-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
            added ? 'bg-[#00cfff] text-gray-900' : 'bg-gray-900 text-white hover:bg-black'
          }`}
          style={{ borderRadius: '0' }}
        >
          {added ? (
            <span className="flex items-center justify-center gap-1.5">
              <i className="ri-check-line"></i> Added to Cart
            </span>
          ) : (
            <span className="flex items-center justify-center gap-1.5">
              <i className="ri-shopping-cart-2-line"></i> Add to Cart
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

const CategoryStorePage = () => {
  const { category } = useParams<{ category: string }>();
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const slug = category?.toLowerCase() || '';
  const meta = CATEGORY_MAP[slug] || DEFAULT_CATEGORY;

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
        if (!res.ok) throw new Error('Failed to fetch products');
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        const all: ShopifyProduct[] = data.products || [];

        // Match by productType (normalized), tags, or divorce-umbrella keywords
        const matched = all.filter(p => matchesSlug(p, slug));

        setProducts(matched);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [slug]);

  const filtered = products.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      {/* Hero Banner */}
      <div className="relative w-full h-[280px] md:h-[340px] overflow-hidden mt-[88px]">
        <img
          src={meta.heroImage}
          alt={meta.label}
          className="w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/60"></div>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <div className="w-14 h-14 flex items-center justify-center bg-[#00cfff] rounded-full mb-4">
            <i className={`${meta.icon} text-2xl text-gray-900`}></i>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-3">{meta.label} Documents</h1>
          <p className="text-white/80 text-base max-w-xl mx-auto">{meta.description}</p>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-6 pt-6 pb-2">
        <nav className="flex items-center gap-2 text-xs text-gray-400">
          <Link to="/" className="hover:text-gray-700 cursor-pointer">Home</Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/store" className="hover:text-gray-700 cursor-pointer">Store</Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-gray-700 font-medium">{meta.label}</span>
        </nav>
      </div>

      {/* Category pills — quick nav to other categories */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex flex-wrap gap-2">
          <Link
            to="/store"
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap cursor-pointer transition-colors bg-gray-100 text-gray-600 hover:bg-gray-200"
          >
            <i className="ri-store-2-line text-sm"></i>
            All Documents
          </Link>
          {Object.entries(CATEGORY_MAP).map(([s, c]) => (
            <Link
              key={s}
              to={`/store/${s}`}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap cursor-pointer transition-colors ${
                s === slug
                  ? 'bg-[#00cfff] text-gray-900'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <i className={`${c.icon} text-sm`}></i>
              {c.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Search + count */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-6">
          <div className="relative w-full sm:w-80">
            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
            <input
              type="text"
              placeholder={`Search ${meta.label.toLowerCase()} documents...`}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#00cfff] bg-white"
            />
          </div>
          {!loading && !error && (
            <p className="text-xs text-gray-400 whitespace-nowrap">
              {filtered.length} document{filtered.length !== 1 ? 's' : ''} found
            </p>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-10 h-10 border-4 border-[#00cfff] border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-500 text-sm">Loading documents...</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="text-center py-24">
            <i className="ri-error-warning-line text-4xl text-red-400 mb-3 block"></i>
            <p className="text-gray-600 text-sm">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-6 py-2 bg-[#00cfff] text-gray-900 font-semibold text-sm rounded-lg cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Products Grid */}
        {!loading && !error && (
          <>
            {filtered.length === 0 ? (
              <div className="text-center py-24">
                <i className="ri-file-search-line text-4xl text-gray-300 mb-3 block"></i>
                <p className="text-gray-500 text-sm">No documents match your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                {filtered.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom CTA */}
      {!loading && !error && (
        <div className="bg-gray-50 border-t border-gray-100 py-14 text-center mt-12">
          <h2 className="text-2xl font-black text-gray-900 mb-2">Need a Custom Document?</h2>
          <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
            Can&apos;t find what you&apos;re looking for? Our team can prepare custom legal documents tailored to your situation.
          </p>
          <Link
            to="/contact-us"
            className="inline-block bg-black text-white font-bold text-sm px-8 py-3 whitespace-nowrap cursor-pointer hover:bg-gray-900 transition-colors"
            style={{ borderRadius: '0' }}
          >
            Contact Us
          </Link>
        </div>
      )}
      <Footer />
    </div>
  );
};

export default CategoryStorePage;
