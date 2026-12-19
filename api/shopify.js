export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const { store, limit = "50" } = req.query;
  const targetStore = store
    ? store.replace(/^https?:\/\//, "").replace(/\/$/, "")
    : "theordinary.com";

  try {
    const response = await fetch(
      `https://${targetStore}/products.json?limit=${encodeURIComponent(limit)}`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ZoreviaBeautyBot/2.0)"
        }
      }
    );

    if (!response.ok) {
      return res.status(response.status).json({ error: "Store feed unavailable" });
    }

    const data = await response.json();
    const todayTag = new Date().toISOString().slice(0, 10);

    const formatted = (data.products || []).map((item, idx) => {
      const rawPrice = parseFloat(item.variants?.[0]?.price || "28");
      const aedOriginal = Math.max(45, Math.round(rawPrice * 3.67));
      const discountPercent = 20 + ((idx + new Date().getDate()) % 21); // 20% to 40% daily dynamic discount
      const aedFinal = Math.round(aedOriginal * (1 - discountPercent / 100));

      return {
        id: `shopify_${targetStore}_${item.id}`,
        title: item.title,
        brand: item.vendor || targetStore,
        source: `Shopify (${targetStore})`,
        category: item.product_type || "Skincare",
        originalPrice: aedOriginal,
        salePrice: aedFinal,
        discount: `${discountPercent}% OFF`,
        couponCode: `ZOR${discountPercent}UAE`,
        image:
          item.images?.[0]?.src ||
          "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=600&q=80",
        expiry: `Daily Drop • ${todayTag}`
      };
    });

    return res.status(200).json({
      syncedAt: new Date().toISOString(),
      count: formatted.length,
      products: formatted
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
