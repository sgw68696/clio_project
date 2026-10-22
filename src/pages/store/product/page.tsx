import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCart } from '@/hooks/useCart';
import { sanitizeShopifyHtml } from '@/lib/sanitize-html';
import RelatedDocuments from './RelatedDocuments';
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

const ProductDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const { addItem } = useCart();
  const [product, setProduct] = useState<ShopifyProduct | null>(null);
  const [allProducts, setAllProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ShopifyVariant | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${SUPABASE_URL}/functions/v1/shopify-store-products`);
        if (!res.ok) throw new Error('Failed to fetch products');
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        const allFetched: ShopifyProduct[] = data.products || [];
        setAllProducts(allFetched);
        const gid = `gid://shopify/Product/${id}`;
        const found = allFetched.find((p: ShopifyProduct) => p.id === gid);
        if (!found) throw new Error('Product not found');
        setProduct(found);
        const firstVariant = found.variants?.edges?.[0]?.node || null;
        setSelectedVariant(firstVariant);
        setSelectedImage(found.featuredImage?.url || null);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchProduct();
  }, [id]);

  const handleAddToCart = () => {
    if (!product || !selectedVariant) return;
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      title: product.title,
      variantTitle: selectedVariant.title,
      price: selectedVariant.price.amount,
      currencyCode: selectedVariant.price.currencyCode,
      imageUrl: product.featuredImage?.url || '',
      quantity: qty,
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2500);
  };

  const handleBuyNow = () => {
    if (!product || !selectedVariant) return;
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      title: product.title,
      variantTitle: selectedVariant.title,
      price: selectedVariant.price.amount,
      currencyCode: selectedVariant.price.currencyCode,
      imageUrl: product.featuredImage?.url || '',
      quantity: qty,
    });
  };

  const allImages = product
    ? [
        ...(product.featuredImage ? [product.featuredImage] : []),
        ...product.images.edges.map(e => e.node).filter(img => img.url !== product.featuredImage?.url),
      ]
    : [];

  const maxQty = selectedVariant?.quantityAvailable && selectedVariant.quantityAvailable > 0
    ? selectedVariant.quantityAvailable
    : 99;

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Navbar />
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-[#00cfff] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 text-sm">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Navbar />
        <div className="text-center">
          <i className="ri-error-warning-line text-4xl text-red-400 mb-3 block"></i>
          <p className="text-gray-600 text-sm mb-4">{error || 'Product not found'}</p>
          <Link to="/store" className="px-6 py-2 bg-[#00cfff] text-gray-900 font-semibold text-sm rounded-lg cursor-pointer">
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  const variants = product.variants.edges.map(e => e.node);
  const currentPrice = selectedVariant?.price || product.priceRange.minVariantPrice;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto px-6 py-4 pt-[100px]">
        <nav className="flex items-center gap-2 text-xs text-gray-400">
          <Link to="/" className="hover:text-gray-700 cursor-pointer">Home</Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/store" className="hover:text-gray-700 cursor-pointer">Store</Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-gray-700 font-medium truncate max-w-xs">{product.title}</span>
        </nav>
      </div>

      {/* Product Layout */}
      <div className="max-w-6xl mx-auto px-6 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Images */}
          <div>
            <div className="w-full h-96 bg-gray-50 rounded-lg overflow-hidden mb-3">
              <img
                src={selectedImage || product.featuredImage?.url || 'https://readdy.ai/api/search-image?query=legal%20document%20professional%20clean%20white%20background%20minimalist%20paper%20contract&width=600&height=600&seq=detail-placeholder&orientation=squarish'}
                alt={product.title}
                className="w-full h-full object-top object-cover"
              />
            </div>
            {allImages.length > 1 && (
              <div className="flex gap-2 flex-wrap">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(img.url)}
                    className={`w-16 h-16 rounded-md overflow-hidden border-2 cursor-pointer transition-colors ${
                      selectedImage === img.url ? 'border-[#00cfff]' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <img src={img.url} alt={img.altText || product.title} className="w-full h-full object-cover object-top" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col">
            {product.productType && (
              <span className="text-xs font-semibold text-[#00cfff] uppercase tracking-wide mb-2">{product.productType}</span>
            )}
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 mb-3 leading-tight">{product.title}</h1>

            <div className="text-3xl font-black text-gray-900 mb-4">
              {formatPrice(currentPrice.amount, currentPrice.currencyCode)}
            </div>

            {!product.availableForSale && (
              <div className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-xs font-semibold px-3 py-1.5 rounded-full mb-4 w-fit">
                <i className="ri-close-circle-line"></i> Out of Stock
              </div>
            )}

            {/* Variants */}
            {variants.length > 1 && (
              <div className="mb-5">
                <p className="text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Options</p>
                <div className="flex flex-wrap gap-2">
                  {variants.map(v => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      disabled={!v.availableForSale}
                      className={`px-4 py-2 text-xs font-semibold rounded-md border cursor-pointer transition-colors whitespace-nowrap ${
                        selectedVariant?.id === v.id
                          ? 'bg-[#00cfff] border-[#00cfff] text-gray-900'
                          : v.availableForSale
                          ? 'bg-white border-gray-200 text-gray-700 hover:border-[#00cfff]'
                          : 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed line-through'
                      }`}
                    >
                      {v.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            {product.availableForSale && (
              <div className="mb-6">
                <p className="text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Quantity</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setQty(q => Math.max(1, q - 1))}
                    className="w-8 h-8 flex items-center justify-center border border-gray-200 rounded-md cursor-pointer hover:border-gray-400 text-gray-700"
                  >
                    <i className="ri-subtract-line text-sm"></i>
                  </button>
                  <span className="text-sm font-bold text-gray-900 w-6 text-center">{qty}</span>
                  <button
                    onClick={() => setQty(q => Math.min(maxQty, q + 1))}
                    className="w-8 h-8 flex items-center justify-center border border-gray-200 rounded-md cursor-pointer hover:border-gray-400 text-gray-700"
                  >
                    <i className="ri-add-line text-sm"></i>
                  </button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                onClick={handleBuyNow}
                disabled={!product.availableForSale}
                className="flex-1 bg-black text-white font-bold text-sm py-3.5 whitespace-nowrap cursor-pointer hover:bg-gray-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ borderRadius: '0' }}
              >
                Buy Now
              </button>
              <button
                onClick={handleAddToCart}
                disabled={!product.availableForSale}
                className={`flex-1 border-2 font-bold text-sm py-3.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  addedToCart
                    ? 'bg-[#00cfff] border-[#00cfff] text-gray-900'
                    : 'bg-white border-black text-gray-900 hover:bg-gray-50'
                }`}
                style={{ borderRadius: '0' }}
              >
                {addedToCart ? (
                  <span className="flex items-center justify-center gap-2">
                    <i className="ri-check-line"></i> Added to Cart!
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <i className="ri-shopping-cart-2-line"></i> Add to Cart
                  </span>
                )}
              </button>
            </div>

            {/* Tags */}
            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-6">
                {product.tags.map(tag => (
                  <span key={tag} className="text-xs bg-gray-100 text-gray-500 px-2.5 py-1 rounded-full">{tag}</span>
                ))}
              </div>
            )}

            {/* Trust badges */}
            <div className="border-t border-gray-100 pt-5 grid grid-cols-3 gap-3 text-center">
              <div className="flex flex-col items-center gap-1">
                <div className="w-8 h-8 flex items-center justify-center text-[#00cfff]">
                  <i className="ri-shield-check-line text-xl"></i>
                </div>
                <span className="text-xs text-gray-500 font-medium">Secure Checkout</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-8 h-8 flex items-center justify-center text-[#00cfff]">
                  <i className="ri-download-line text-xl"></i>
                </div>
                <span className="text-xs text-gray-500 font-medium">Instant Download</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-8 h-8 flex items-center justify-center text-[#00cfff]">
                  <i className="ri-customer-service-2-line text-xl"></i>
                </div>
                <span className="text-xs text-gray-500 font-medium">Expert Support</span>
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        {product.descriptionHtml && (
          <div className="mt-14 border-t border-gray-100 pt-10">
            <h2 className="text-xl font-black text-gray-900 mb-5">Product Description</h2>
            <div
              className="prose prose-sm max-w-none text-gray-600 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: sanitizeShopifyHtml(product.descriptionHtml) }}
            />
          </div>
        )}

        {/* Related Documents */}
        <RelatedDocuments
          currentProductId={product.id}
          currentProductType={product.productType}
          currentTags={product.tags}
          allProducts={allProducts}
        />

        {/* Back link */}
        <div className="mt-12 pt-8 border-t border-gray-100">
          <Link
            to="/store"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900 cursor-pointer transition-colors"
          >
            <i className="ri-arrow-left-line"></i> Back to Store
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ProductDetailPage;
