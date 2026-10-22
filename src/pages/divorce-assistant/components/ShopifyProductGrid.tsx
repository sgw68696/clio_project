import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';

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

// ─── Target product GIDs ────────────────────────────────────────────────────
const TARGET_PRODUCT_IDS = [
  'gid://shopify/Product/10310281789759',
  'gid://shopify/Product/10310178734399',
  'gid://shopify/Product/10310301745471',
  'gid://shopify/Product/10314011705663',
  'gid://shopify/Product/10314012229951',
  'gid://shopify/Product/10314012688703',
  'gid://shopify/Product/10315023483199',
  'gid://shopify/Product/10315221795135',
  'gid://shopify/Product/10315782324543',
  'gid://shopify/Product/10316041617727',
  'gid://shopify/Product/10316044304703',
  'gid://shopify/Product/10317458637119',
  'gid://shopify/Product/10317695254847',
  'gid://shopify/Product/10317694599487',
  'gid://shopify/Product/10317695877439',
  'gid://shopify/Product/10317460635967',
  'gid://shopify/Product/10317459390783',
  'gid://shopify/Product/9961951330623',
  'gid://shopify/Product/9961993208127',
  'gid://shopify/Product/10219904205119',
];

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

const formatPrice = (amount: string, currencyCode: string) => {
  const num = parseFloat(amount);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode }).format(num);
};

const extractNumericId = (gid: string) => gid.split('/').pop() || '';

// ─── Product Card ───────────────────────────────────────────────────────────
const ProductCard = ({ product }: { product: ShopifyProduct }) => {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const numericId = extractNumericId(product.id);
  const price = product.priceRange.minVariantPrice;
  const maxPrice = product.priceRange.maxVariantPrice;
  const hasRange = parseFloat(price.amount) !== parseFloat(maxPrice.amount);
  const imageUrl =
    product.featuredImage?.url ||
    'https://readdy.ai/api/search-image?query=legal%20document%20professional%20clean%20white%20background%20minimalist%20paper%20contract%2C%20sharp%20focus%2C%20soft%20natural%20lighting&width=400&height=400&seq=da-product-fallback&orientation=squarish';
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
      attributes: [
        { key: 'Case Type', value: 'Divorce' },
        { key: 'Selected Package', value: product.title },
      ],
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="group bg-white border border-gray-100 rounded-lg overflow-hidden hover:border-[#00cfff] transition-all duration-300 flex flex-col">
      <Link to={`/store/product/${numericId}`} className="block">
        <div className="w-full h-44 overflow-hidden bg-gray-50">
          <img
            src={imageUrl}
            alt={product.featuredImage?.altText || product.title}
            className="w-full h-full object-top object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        </div>
      </Link>
      <div className="p-4 flex flex-col flex-1">
        {product.productType && (
          <span className="text-13px font-semibold text-[#00cfff] uppercase tracking-wide mb-1">
            {product.productType}
          </span>
        )}
        <Link to={`/store/product/${numericId}`} className="flex-1">
          <h3 className="text-xs font-bold text-gray-900 leading-snug mb-1.5 hover:text-[#00b8e6] transition-colors line-clamp-2">
            {product.title}
          </h3>
        </Link>
        {product.description && (
          <p className="text-14px text-gray-400 mb-3 line-clamp-2">{product.description}</p>
        )}
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-sm font-black text-gray-900">
              {formatPrice(price.amount, price.currencyCode)}
            </span>
            {hasRange && (
              <span className="text-14px text-gray-400 ml-0.5">
                – {formatPrice(maxPrice.amount, maxPrice.currencyCode)}
              </span>
            )}
          </div>
          {!product.availableForSale && (
            <span className="text-13px font-semibold text-red-500 bg-red-50 px-1.5 py-0.5 rounded-full whitespace-nowrap">
              Sold Out
            </span>
          )}
        </div>
        <button
          onClick={handleAddToCart}
          disabled={!product.availableForSale}
          className={`w-full py-2 text-14px font-bold whitespace-nowrap cursor-pointer transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
            added
              ? 'bg-[#00cfff] text-gray-900'
              : 'bg-gray-900 text-white hover:bg-black'
          }`}
          style={{ borderRadius: '0' }}
        >
          {added ? (
            <span className="flex items-center justify-center gap-1">
              <i className="ri-check-line text-xs"></i> Added
            </span>
          ) : (
            <span className="flex items-center justify-center gap-1">
              <i className="ri-shopping-cart-2-line text-xs"></i> Add to Cart
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

// ─── Main Grid Component ────────────────────────────────────────────────────
const ShopifyProductGrid = () => {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(
          `${SUPABASE_URL}/functions/v1/shopify-store-products?action=getProductsByIds`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productIds: TARGET_PRODUCT_IDS }),
          }
        );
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

  return (
    <div className="mt-12" data-product-shop>
      {/* ── Restraining Order Cross-Sell Banner ── */}
      <div className="mb-10 rounded-2xl bg-red-50 border border-red-200 px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-red-100 flex-shrink-0">
            <i className="ri-shield-check-line text-red-500 text-xl"></i>
          </div>
          <div>
            <p className="text-sm font-black text-gray-900 mb-0.5">Need Immediate Protection?</p>
            <p className="text-xs text-gray-500 leading-relaxed max-w-md">
              If your situation involves threats, harassment, or safety concerns, we can help you prepare a restraining order quickly.
            </p>
          </div>
        </div>
        <a
          href="/restraining-order"
          className="flex-shrink-0 bg-red-500 text-white font-black text-sm px-6 py-3 rounded-xl whitespace-nowrap cursor-pointer hover:bg-red-600 transition-colors"
        >
          Start Protection &rarr;
        </a>
      </div>

      {/* ── Section Header ── */}
      <div className="text-center mb-8">
        <p className="text-xs font-semibold tracking-widest text-[#00cfff] uppercase mb-3">
          Ready to Move Forward?
        </p>
        <h3 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight mb-3">
          Choose Your Document Package
        </h3>
        <p className="text-sm text-gray-500 max-w-lg mx-auto leading-relaxed">
          Flat-rate pricing. No hourly surprises. Select the document package that fits your needs and check out securely.
        </p>
      </div>

      {/* ── Loading ── */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-8 h-8 border-3 border-[#00cfff] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 text-sm">Loading document packages...</p>
        </div>
      )}

      {/* ── Error ── */}
      {error && !loading && (
        <div className="text-center py-16">
          <i className="ri-error-warning-line text-3xl text-red-400 mb-3 block"></i>
          <p className="text-gray-600 text-sm mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2 bg-[#00cfff] text-gray-900 font-semibold text-sm rounded-lg cursor-pointer whitespace-nowrap"
          >
            Try Again
          </button>
        </div>
      )}

      {/* ── Empty ── */}
      {!loading && !error && products.length === 0 && (
        <div className="text-center py-16">
          <i className="ri-file-search-line text-3xl text-gray-300 mb-3 block"></i>
          <p className="text-gray-500 text-sm">No document packages found. Please check back soon.</p>
        </div>
      )}

      {/* ── Product Grid ── */}
      {!loading && !error && products.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* ── Checkout Note ── */}
          <p className="mt-6 text-center text-xs text-gray-400">
            All document packages include preparation based on California Courts standard forms. Secure checkout via Shopify.
          </p>
        </>
      )}
    </div>
  );
};

export default ShopifyProductGrid;