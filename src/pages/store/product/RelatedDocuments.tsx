import { useState } from 'react';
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
  productType: string;
  tags: string[];
  featuredImage: { url: string; altText: string } | null;
  priceRange: {
    minVariantPrice: { amount: string; currencyCode: string };
    maxVariantPrice: { amount: string; currencyCode: string };
  };
  variants: { edges: { node: ShopifyVariant }[] };
  availableForSale: boolean;
}

interface RelatedDocumentsProps {
  currentProductId: string;
  currentProductType: string;
  currentTags: string[];
  allProducts: ShopifyProduct[];
}

const formatPrice = (amount: string, currencyCode: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currencyCode }).format(parseFloat(amount));

const extractNumericId = (gid: string) => gid.split('/').pop() || '';

const RelatedCard = ({ product }: { product: ShopifyProduct }) => {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const numericId = extractNumericId(product.id);
  const price = product.priceRange.minVariantPrice;
  const firstVariant = product.variants?.edges?.[0]?.node;
  const imageUrl =
    product.featuredImage?.url ||
    'https://readdy.ai/api/search-image?query=professional%20legal%20document%20paper%20contract%20clean%20minimal%20white%20background&width=400&height=300&seq=related-doc-placeholder&orientation=landscape';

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
        <div className="w-full h-40 overflow-hidden bg-gray-50">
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
        <Link to={`/store/product/${numericId}`} className="flex-1 mb-2">
          <h4 className="text-sm font-bold text-gray-900 leading-snug hover:text-[#00b8e6] transition-colors line-clamp-2">
            {product.title}
          </h4>
        </Link>
        <div className="flex items-center justify-between mb-3">
          <span className="text-base font-black text-gray-900">
            {formatPrice(price.amount, price.currencyCode)}
          </span>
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
              <i className="ri-check-line"></i> Added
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

const RelatedDocuments = ({
  currentProductId,
  currentProductType,
  currentTags,
  allProducts,
}: RelatedDocumentsProps) => {
  const others = allProducts.filter(p => p.id !== currentProductId);

  // Score each product by relevance: same type = 3pts, shared tag = 1pt each
  const scored = others.map(p => {
    let score = 0;
    if (p.productType && p.productType === currentProductType) score += 3;
    currentTags.forEach(tag => {
      if (p.tags.includes(tag)) score += 1;
    });
    return { product: p, score };
  });

  // Sort by score desc, then shuffle ties, take top 4
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return Math.random() - 0.5;
  });

  const related = scored.slice(0, 4).map(s => s.product);

  if (related.length === 0) return null;

  return (
    <section className="mt-16 border-t border-gray-100 pt-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-xl font-black text-gray-900">Related Documents</h2>
          <p className="text-sm text-gray-400 mt-1">
            {currentProductType
              ? `More from ${currentProductType}`
              : 'You might also need these'}
          </p>
        </div>
        <Link
          to="/store"
          className="text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          View all <i className="ri-arrow-right-line"></i>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {related.map(product => (
          <RelatedCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
};

export default RelatedDocuments;
