export const PARTNER_STORES = [
  { id: "all", name: "All 7+ Stores" },
  { id: "Shopify", name: "Shopify Stores" },
  { id: "Noon UAE", name: "Noon UAE" },
  { id: "Amazon.ae", name: "Amazon.ae" },
  { id: "Sephora ME", name: "Sephora Dubai" },
  { id: "Namshi Beauty", name: "Namshi UAE" },
  { id: "Faces UAE", name: "Faces ME" },
  { id: "Lookfantastic UAE", name: "Lookfantastic" }
];

export const DEFAULT_SHOPIFY_STORES = [
  "theordinary.com",
  "colourpop.com",
  "kyliecosmetics.com"
];

export const MULTI_STORE_DEALS = [
  {
    id: "noon_101",
    title: "La Roche-Posay Effaclar Duo+ Anti-Acne Gel Cream (40ml)",
    brand: "La Roche-Posay",
    source: "Noon UAE",
    category: "Acne Care",
    originalPrice: 145,
    salePrice: 99,
    discount: "32% OFF",
    couponCode: "ZORNOON32",
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80",
    expiry: "Daily UAE Deal"
  },
  {
    id: "amz_102",
    title: "CeraVe Hydrating Hyaluronic Acid Facial Cleanser (473ml)",
    brand: "CeraVe",
    source: "Amazon.ae",
    category: "Cleansers",
    originalPrice: 110,
    salePrice: 74,
    discount: "33% OFF",
    couponCode: "ZORAMZ33",
    image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80",
    expiry: "UAE Prime Deal"
  },
  {
    id: "seph_103",
    title: "Glow Recipe Watermelon Glow Niacinamide Dew Drops",
    brand: "Glow Recipe",
    source: "Sephora ME",
    category: "Serums",
    originalPrice: 175,
    salePrice: 130,
    discount: "26% OFF",
    couponCode: "ZORSEPH26",
    image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80",
    expiry: "Dubai Exclusive"
  },
  {
    id: "nam_104",
    title: "COSRX Advanced Snail 96 Mucin Power Essence (100ml)",
    brand: "COSRX",
    source: "Namshi Beauty",
    category: "K-Beauty",
    originalPrice: 95,
    salePrice: 62,
    discount: "35% OFF",
    couponCode: "ZORNAM35",
    image: "https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=600&q=80",
    expiry: "Verified Today"
  },
  {
    id: "fac_105",
    title: "Estée Lauder Advanced Night Repair Synchronized Complex II",
    brand: "Estée Lauder",
    source: "Faces UAE",
    category: "Anti-Aging",
    originalPrice: 460,
    salePrice: 320,
    discount: "30% OFF",
    couponCode: "ZORFACES30",
    image: "https://images.unsplash.com/photo-1570194065650-d99fb4b8ccb0?auto=format&fit=crop&w=600&q=80",
    expiry: "Limited Stock"
  },
  {
    id: "lf_106",
    title: "Eucerin Oil Control Sun Gel-Cream Dry Touch SPF 50+",
    brand: "Eucerin",
    source: "Lookfantastic UAE",
    category: "Sunscreen",
    originalPrice: 125,
    salePrice: 85,
    discount: "32% OFF",
    couponCode: "ZORLF32",
    image: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80",
    expiry: "UAE Summer Pick"
  }
];

export async function fetchLiveShopifyProducts(storeDomain = "theordinary.com", limit = 30) {
  try {
    const res = await fetch(
      `/api/shopify?store=${encodeURIComponent(storeDomain)}&limit=${limit}`
    );
    if (!res.ok) throw new Error("Proxy fallback");
    const data = await res.json();
    if (data.products && data.products.length > 0) {
      return data.products;
    }
  } catch (err) {
    console.warn("Shopify fallback used for:", storeDomain);
  }

  return [
    {
      id: `shp_fallback_${storeDomain}_1`,
      title: "The Ordinary Niacinamide 10% + Zinc 1% Oil Control Serum",
      brand: "The Ordinary",
      source: `Shopify (${storeDomain})`,
      category: "Serums",
      originalPrice: 65,
      salePrice: 45,
      discount: "30% OFF",
      couponCode: "ZORSHP30",
      image: "https://images.unsplash.com/photo-1620916297397-a4a5402a3c6c?auto=format&fit=crop&w=600&q=80",
      expiry: "Daily Shopify Sync"
    },
    {
      id: `shp_fallback_${storeDomain}_2`,
      title: "The Ordinary Glycolic Acid 7% Exfoliating Toning Solution",
      brand: "The Ordinary",
      source: `Shopify (${storeDomain})`,
      category: "Toners",
      originalPrice: 85,
      salePrice: 59,
      discount: "30% OFF",
      couponCode: "ZORSHP30",
      image: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=600&q=80",
      expiry: "Daily Shopify Sync"
    }
  ];
}

export async function fetchAllDailyShopifyDeals() {
  const results = await Promise.all(
    DEFAULT_SHOPIFY_STORES.map((domain) => fetchLiveShopifyProducts(domain, 20))
  );
  const dayOffset = new Date().getDate();
  const merged = results.flat();
  if (merged.length <= 1) return merged;
  const splitAt = dayOffset % merged.length;
  return [...merged.slice(splitAt), ...merged.slice(0, splitAt)];
}
