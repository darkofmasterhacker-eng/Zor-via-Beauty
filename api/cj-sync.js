export default async function handler(req, res) {
  const email = process.env.CJ_EMAIL;
  const password = process.env.CJ_API_KEY;

  if (!email || !password) {
    return res.status(200).json({
      products: [],
      message: "CJ_EMAIL aur CJ_API_KEY Vercel Environment Variables mein add karein."
    });
  }

  try {
    const authRes = await fetch("https://developers.cjdropshipping.com/api2.0/v1/authentication/getAccessToken", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const authData = await authRes.json();
    const token = authData?.data?.accessToken;

    if (!token) {
      return res.status(401).json({ message: "Invalid CJ Dropshipping credentials" });
    }

    const prodRes = await fetch("https://developers.cjdropshipping.com/api2.0/v1/product/list?pageNum=1&pageSize=8&productNameEn=skincare", {
      headers: { "CJ-Access-Token": token }
    });
    const prodData = await prodRes.json();
    const list = (prodData?.data?.list || []).map((p) => ({
      id: p.pid,
      name: p.productNameEn,
      price: Math.round(Number(p.sellPrice || 15) * 3.67 * 2),
      oldPrice: Math.round(Number(p.sellPrice || 15) * 3.67 * 3),
      badge: "CJ LIVE DEAL",
      img: p.productImage
    }));

    return res.status(200).json({ products: list });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
