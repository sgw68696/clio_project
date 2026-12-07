import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const segment = parts[1];
    const padded = segment + "=".repeat((4 - (segment.length % 4)) % 4);
    const json = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
    const value: unknown = JSON.parse(json);
    return value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

type ClientAuth =
  | { ok: true; userId: string }
  | { ok: false; error: "unauthenticated" | "mfa_required" };

async function verifyClientUser(req: Request): Promise<ClientAuth> {
  try {
    const authorization = req.headers.get("authorization") ?? "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length).trim()
      : "";
    if (!token) return { ok: false, error: "unauthenticated" };

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey)
      return { ok: false, error: "unauthenticated" };

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser(
      token
    );
    if (userError || !userData?.user)
      return { ok: false, error: "unauthenticated" };

    const claims = jwtPayload(token);
    if (!claims || claims.aal !== "aal2")
      return { ok: false, error: "mfa_required" };

    return { ok: true, userId: userData.user.id };
  } catch {
    return { ok: false, error: "unauthenticated" };
  }
}

interface ShopifyProductsResponse {
  errors?: unknown;
  data?: {
    products?: {
      edges?: { node: unknown }[];
      pageInfo?: {
        hasNextPage?: boolean;
        endCursor?: string | null;
      };
    };
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const shopifyDomain = Deno.env.get("ShopifyDomain");
    const storefrontAccessToken = Deno.env.get("StorefrontAccessToken");

    if (!shopifyDomain || !storefrontAccessToken) {
      return new Response(
        JSON.stringify({ error: "Shopify credentials not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    // --- GET PRODUCT VARIANTS BY PRODUCT GID ---
    if (action === "getProductVariants" && req.method === "POST") {
      const body = await req.json();
      const { productId } = body;

      if (!productId) {
        return new Response(
          JSON.stringify({ error: "productId is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const variantsQuery = `
        query GetProductVariants($id: ID!) {
          product(id: $id) {
            id
            title
            handle
            variants(first: 20) {
              edges {
                node {
                  id
                  title
                  price { amount currencyCode }
                  availableForSale
                  quantityAvailable
                }
              }
            }
          }
        }
      `;

      const varRes = await fetch(
        `https://${shopifyDomain}/api/2024-01/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Storefront-Access-Token": storefrontAccessToken,
          },
          body: JSON.stringify({
            query: variantsQuery,
            variables: { id: productId },
          }),
        }
      );

      const varData = await varRes.json();
      if (varData.errors) {
        return new Response(
          JSON.stringify({ error: "GraphQL errors", details: varData.errors }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const product = varData.data?.product;
      if (!product) {
        return new Response(
          JSON.stringify({ error: "Product not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const variants = (product.variants?.edges || []).map((e: { node: unknown }) => e.node);
      return new Response(
        JSON.stringify({ product: { id: product.id, title: product.title, handle: product.handle }, variants }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // --- GET MULTIPLE PRODUCTS BY GID ARRAY ---
    if (action === "getProductsByIds" && req.method === "POST") {
      const body = await req.json();
      const { productIds } = body;

      if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
        return new Response(
          JSON.stringify({ error: "productIds array is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const nodesQuery = `
        query GetProductsByIds($ids: [ID!]!) {
          nodes(ids: $ids) {
            ... on Product {
              id
              title
              handle
              description
              descriptionHtml
              productType
              tags
              availableForSale
              featuredImage {
                url
                altText
              }
              images(first: 3) {
                edges {
                  node {
                    url
                    altText
                  }
                }
              }
              priceRange {
                minVariantPrice { amount currencyCode }
                maxVariantPrice { amount currencyCode }
              }
              variants(first: 5) {
                edges {
                  node {
                    id
                    title
                    price { amount currencyCode }
                    availableForSale
                    quantityAvailable
                  }
                }
              }
            }
          }
        }
      `;

      const nodesRes = await fetch(
        `https://${shopifyDomain}/api/2024-01/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Storefront-Access-Token": storefrontAccessToken,
          },
          body: JSON.stringify({
            query: nodesQuery,
            variables: { ids: productIds },
          }),
        }
      );

      const nodesData = await nodesRes.json();
      if (nodesData.errors) {
        return new Response(
          JSON.stringify({ error: "GraphQL errors", details: nodesData.errors }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const products = (nodesData.data?.nodes || []).filter(Boolean);
      return new Response(
        JSON.stringify({ products }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // --- CREATE CART / CHECKOUT ---
    if (action === "createCart" && req.method === "POST") {
      const auth = await verifyClientUser(req);
      if (!auth.ok) {
        const status = auth.error === "mfa_required" ? 403 : 401;
        const message = auth.error === "mfa_required"
          ? "Two-step verification is required before checkout."
          : "Please sign in to continue.";
        return new Response(
          JSON.stringify({ error: { code: auth.error, message } }),
          { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const body = await req.json();
      const { lines, attributes } = body;

      const cartLines = (lines || []).map((line: {
        merchandiseId: string;
        quantity: number;
        attributes?: { key: string; value: string }[];
      }) => {
        const cartLine: Record<string, unknown> = {
          merchandiseId: line.merchandiseId,
          quantity: line.quantity,
        };
        if (line.attributes && line.attributes.length > 0) {
          cartLine.attributes = line.attributes;
        }
        return cartLine;
      });

      const cartMutation = `
        mutation cartCreate($input: CartInput!) {
          cartCreate(input: $input) {
            cart {
              id
              checkoutUrl
              lines(first: 50) {
                edges {
                  node {
                    id
                    quantity
                    attributes {
                      key
                      value
                    }
                    merchandise {
                      ... on ProductVariant {
                        id
                        title
                        price { amount currencyCode }
                        product { title featuredImage { url } }
                      }
                    }
                  }
                }
              }
              attributes {
                key
                value
              }
              cost {
                totalAmount { amount currencyCode }
              }
            }
            userErrors { field message }
          }
        }
      `;

      const cartInput: Record<string, unknown> = { lines: cartLines };
      if (attributes && attributes.length > 0) {
        cartInput.attributes = attributes;
      }

      const cartRes = await fetch(
        `https://${shopifyDomain}/api/2024-01/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Storefront-Access-Token": storefrontAccessToken,
          },
          body: JSON.stringify({
            query: cartMutation,
            variables: { input: cartInput },
          }),
        }
      );

      const cartData = await cartRes.json();
      if (cartData.errors) {
        return new Response(
          JSON.stringify({ error: "GraphQL errors", details: cartData.errors }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify(cartData.data?.cartCreate || {}),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // --- FETCH ALL PRODUCTS ---
    let allProducts: unknown[] = [];
    let hasNextPage = true;
    let cursor: string | null = null;

    while (hasNextPage) {
      const productsQuery = `
        query GetAllProducts($first: Int!, $after: String) {
          products(first: $first, after: $after) {
            pageInfo {
              hasNextPage
              endCursor
            }
            edges {
              node {
                id
                title
                handle
                descriptionHtml
                description
                productType
                tags
                availableForSale
                featuredImage {
                  url
                  altText
                }
                images(first: 5) {
                  edges {
                    node {
                      url
                      altText
                    }
                  }
                }
                priceRange {
                  minVariantPrice { amount currencyCode }
                  maxVariantPrice { amount currencyCode }
                }
                variants(first: 10) {
                  edges {
                    node {
                      id
                      title
                      price { amount currencyCode }
                      availableForSale
                      quantityAvailable
                    }
                  }
                }
              }
            }
          }
        }
      `;

      const response: Response = await fetch(
        `https://${shopifyDomain}/api/2024-01/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Storefront-Access-Token": storefrontAccessToken,
          },
          body: JSON.stringify({
            query: productsQuery,
            variables: { first: 50, after: cursor },
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        return new Response(
          JSON.stringify({ error: "Shopify API error", details: errorText }),
          { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const data: ShopifyProductsResponse = await response.json();

      if (data.errors) {
        return new Response(
          JSON.stringify({ error: "GraphQL errors", details: data.errors }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const pageProducts = (data.data?.products?.edges || []).map((e: { node: unknown }) => e.node);
      allProducts = [...allProducts, ...pageProducts];
      hasNextPage = data.data?.products?.pageInfo?.hasNextPage || false;
      cursor = data.data?.products?.pageInfo?.endCursor || null;
    }

    return new Response(
      JSON.stringify({ products: allProducts }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: "Internal server error", details: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
