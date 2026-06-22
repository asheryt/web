export default async function handler(_req, res) {
  try {
    const response = await fetch("https://ashercreates.cc/api/metrics", { cache: "no-store" });
    const data = await response.json();
    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: "metrics unavailable" });
  }
}
