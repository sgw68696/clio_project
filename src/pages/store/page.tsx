import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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

const CATEGORY_ICONS: Record<string, string> = {
  'All': 'ri-store-2-line',
  'Evictions': 'ri-home-2-line',
  'Divorces': 'ri-scales-3-line',
  'Mediations': 'ri-shake-hands-line',
  'Small Claims': 'ri-bank-line',
  'Business Formation': 'ri-building-2-line',
};

const ProductCard = ({ product }: { product: ShopifyProduct }) => {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const numericId = extractNumericId(product.id);
  const price = product.priceRange.minVariantPrice;
  const maxPrice = product.priceRange.maxVariantPrice;
  const hasRange = parseFloat(price.amount) !== parseFloat(maxPrice.amount);
  const imageUrl = product.featuredImage?.url || 'https://readdy.ai/api/search-image?query=legal%20document%20professional%20clean%20white%20background%20minimalist%20paper%20contract&width=400&height=400&seq=store-placeholder&orientation=squarish';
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
          <span className="text-xs font-semibold text-[#00cfff] uppercase tracking-wide mb-1">{product.productType}</span>
        )}
        <Link to={`/store/product/${numericId}`} className="flex-1">
          <h3 className="text-sm font-bold text-gray-900 leading-snug mb-2 hover:text-[#00b8e6] transition-colors">{product.title}</h3>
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
            <span className="text-xs font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">Sold Out</span>
          )}
        </div>
        <button
          onClick={handleAddToCart}
          disabled={!product.availableForSale}
          className={`w-full py-2 text-xs font-bold whitespace-nowrap cursor-pointer transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
            added
              ? 'bg-[#00cfff] text-gray-900'
              : 'bg-gray-900 text-white hover:bg-black'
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

const StorePage = () => {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
        if (!res.ok) throw new Error('Failed to fetch products');
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        setProducts(data.products || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const productTypes = ['All', ...Array.from(new Set(products.map(p => p.productType).filter(Boolean)))];

  // Keywords per category umbrella
  const CATEGORY_KEYWORDS: Record<string, string[]> = {
    divorces: ['divorce', 'family law', 'family-law', 'restraining order', 'restraining-order', 'domestic', 'custody', 'separation', 'spousal'],
    mediations: ['mediation', 'mediations', 'dispute resolution', 'dispute-resolution', 'settlement agreement', 'out-of-court', 'arbitration', 'conciliation'],
    evictions: ['eviction', 'evictions', 'unlawful detainer', 'notice to quit', 'notice to vacate', 'landlord', 'tenant removal'],
    'small claims': ['small claims', 'small-claims', 'small claim'],
    'business formation': ['business formation', 'llc', 'corporation', 'partnership', 'incorporation', 'articles of organization'],
  };

  const matchesCategory = (p: ShopifyProduct, category: string): boolean => {
    if (category === 'All') return true;
    const cat = category.toLowerCase();
    const type = p.productType.toLowerCase();
    const tags = p.tags.map(t => t.toLowerCase());
    const title = p.title.toLowerCase();
    const keywords = CATEGORY_KEYWORDS[cat] || [];

    // Exact type match
    if (type === cat) return true;
    // Keyword match on type, tags, or title
    if (keywords.some(kw => type.includes(kw))) return true;
    if (keywords.some(kw => tags.some(tag => tag.includes(kw)))) return true;
    if (keywords.some(kw => title.includes(kw))) return true;

    return false;
  };

  const filtered = products.filter(p => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase());
    const matchType = matchesCategory(p, filterType);
    return matchSearch && matchType;
  });

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      {/* Hero Banner */}
      <div className="bg-[#00cfff] pt-[88px]">
        <div className="py-14 px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-3">Legal Document Store</h1>
          <p className="text-gray-800 text-lg max-w-xl mx-auto font-medium">
            Professional legal document packages — ready to download, easy to use.
          </p>
        </div>
      </div>

      {/* Browse by Category */}
      <div className="bg-[#00cfff] pb-14 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              {
                slug: 'evictions',
                label: 'Evictions',
                icon: 'ri-home-2-line',
                desc: 'Landlord notices & filings',
                image: 'https://readdy.ai/api/search-image?query=eviction%20notice%20legal%20document%20on%20desk%20with%20house%20key%2C%20clean%20minimal%20white%20background%2C%20top%20down%20view%2C%20professional%20legal%20aesthetic%2C%20warm%20neutral%20tones&width=400&height=300&seq=cat-card-evictions&orientation=landscape',
              },
              {
                slug: 'divorces',
                label: 'Divorces',
                icon: 'ri-scales-3-line',
                desc: 'Separation & settlement docs',
                image: 'https://readdy.ai/api/search-image?query=divorce%20legal%20document%20papers%20on%20clean%20white%20desk%20with%20wedding%20ring%20beside%20pen%2C%20minimal%20professional%20aesthetic%2C%20soft%20neutral%20tones%2C%20top%20down%20view&width=400&height=300&seq=cat-card-divorces&orientation=landscape',
              },
              {
                slug: 'mediations',
                label: 'Mediations',
                icon: 'ri-shake-hands-line',
                desc: 'Out-of-court agreements',
                image: 'https://readdy.ai/api/search-image?query=mediation%20agreement%20document%20on%20clean%20white%20desk%20with%20two%20pens%20side%20by%20side%2C%20minimal%20professional%20legal%20aesthetic%2C%20soft%20neutral%20tones%2C%20top%20down%20view&width=400&height=300&seq=cat-card-mediations&orientation=landscape',
              },
              {
                slug: 'small-claims',
                label: 'Small Claims',
                icon: 'ri-bank-line',
                desc: 'Court filings without a lawyer',
                image: 'https://readdy.ai/api/search-image?query=small%20claims%20court%20legal%20form%20on%20clean%20white%20desk%20with%20gavel%2C%20minimal%20professional%20aesthetic%2C%20soft%20neutral%20tones%2C%20top%20down%20view%2C%20sharp%20focus&width=400&height=300&seq=cat-card-smallclaims&orientation=landscape',
              },
              {
                slug: 'business-formation',
                label: 'Business',
                icon: 'ri-building-2-line',
                desc: 'LLC, corp & partnership docs',
                image: 'https://readdy.ai/api/search-image?query=business%20formation%20legal%20document%20with%20corporate%20seal%20and%20pen%20on%20clean%20white%20desk%2C%20minimal%20professional%20aesthetic%2C%20soft%20neutral%20tones%2C%20top%20down%20view&width=400&height=300&seq=cat-card-bizformation&orientation=landscape',
              },
            ].map((cat) => (
              <Link
                key={cat.slug}
                to={`/store/${cat.slug}`}
                className="group relative rounded-xl overflow-hidden cursor-pointer flex flex-col"
                style={{ minHeight: '180px' }}
              >
                {/* Background image */}
                <div className="absolute inset-0 w-full h-full">
                  <img
                    src={cat.image}
                    alt={cat.label}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-gray-900/30 to-gray-900/10 group-hover:from-gray-900/90 transition-all duration-300"></div>
                </div>
                {/* Content */}
                <div className="relative z-10 flex flex-col justify-between h-full p-4" style={{ minHeight: '180px' }}>
                  <div className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 backdrop-blur-sm group-hover:bg-[#00cfff] transition-colors duration-300">
                    <i className={`${cat.icon} text-base text-white group-hover:text-gray-900 transition-colors duration-300`}></i>
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white leading-tight">{cat.label}</h3>
                    <p className="text-white/70 text-[11px] mt-0.5 leading-snug">{cat.desc}</p>
                    <span className="inline-flex items-center gap-1 mt-2 text-[10px] font-bold text-[#00cfff] group-hover:text-white transition-colors">
                      Browse <i className="ri-arrow-right-line text-xs"></i>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-white border-b border-gray-100 py-14 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#00cfff] mb-2 block">Simple Process</span>
            <h2 className="text-2xl md:text-3xl font-black text-gray-900">How It Works</h2>
            <p className="text-gray-500 text-sm mt-2 max-w-md mx-auto">Get your legal documents in minutes — no lawyer required.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                step: '01',
                icon: 'ri-search-eye-line',
                title: 'Browse & Choose',
                desc: 'Find the document package that fits your situation — eviction, divorce, small claims, and more.',
              },
              {
                step: '02',
                icon: 'ri-shopping-cart-2-line',
                title: 'Add to Cart',
                desc: 'Select your package and check out securely in just a few clicks. No account needed.',
              },
              {
                step: '03',
                icon: 'ri-download-cloud-2-line',
                title: 'Instant Download',
                desc: 'Receive your professionally prepared documents immediately after purchase.',
              },
              {
                step: '04',
                icon: 'ri-file-text-line',
                title: 'File with Confidence',
                desc: 'Follow the included instructions to complete and file your documents correctly.',
              },
            ].map((item, i) => (
              <div key={i} className="flex flex-col items-center text-center group">
                <div className="relative mb-5">
                  <div className="w-16 h-16 flex items-center justify-center rounded-full bg-[#e8faff] group-hover:bg-[#00cfff] transition-colors duration-300">
                    <i className={`${item.icon} text-2xl text-[#00cfff] group-hover:text-gray-900 transition-colors duration-300`}></i>
                  </div>
                  <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center bg-gray-900 text-white text-[10px] font-black rounded-full">{item.step}</span>
                </div>
                <h3 className="text-sm font-black text-gray-900 mb-1.5">{item.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                {i < 3 && (
                  <div className="hidden lg:block absolute" style={{ display: 'none' }}></div>
                )}
              </div>
            ))}
          </div>
          {/* Connector line for desktop */}
          <div className="hidden lg:flex items-center justify-center mt-2 -mb-6 pointer-events-none select-none" aria-hidden="true">
            <div className="w-full max-w-3xl flex items-center gap-0" style={{ marginTop: '-72px', position: 'relative', zIndex: 0 }}>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-8">
          {/* Search */}
          <div className="relative w-full sm:w-80">
            <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
            <input
              type="text"
              placeholder="Search documents..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#00cfff] bg-white"
            />
          </div>

          {/* Type filter */}
          {productTypes.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {productTypes.map(type => {
                const icon = CATEGORY_ICONS[type] || 'ri-file-text-line';
                return (
                  <button
                    key={type}
                    onClick={() => setFilterType(type)}
                    className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap cursor-pointer transition-colors ${
                      filterType === type
                        ? 'bg-[#00cfff] text-gray-900'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <i className={`${icon} text-sm`}></i>
                    {type}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-10 h-10 border-4 border-[#00cfff] border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-500 text-sm">Loading products...</p>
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
            <p className="text-xs text-gray-400 mb-5">{filtered.length} document{filtered.length !== 1 ? 's' : ''} found</p>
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
      {!loading && !error && filtered.length > 0 && (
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

export default StorePage;
