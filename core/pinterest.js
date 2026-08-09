import axios from "axios";

export async function searchPinterest(query) {
  try {
    const { data } = await axios.get(
      "https://pinterest-api-bay.vercel.app/v5/pins/search",
      {
        params: {
          query,
          count: 10,
          compact: true
        }
      }
    );

    const pins = data.items || data.results || [];

    if (!pins.length) return [];

    return pins.map(item => ({
      title: item.title || "Pinterest",
      image: item.image || item.images?.orig?.url || item.images?.["736x"]?.url,
      url: item.url || item.link || "",
      author:
        item.owner?.username ||
        item.owner ||
        item.author?.name ||
        item.author?.username ||
        item.author ||
        item.user?.name ||
        item.user?.username ||
        item.pinner?.username ||
        item.pinner?.name ||
        "Desconocido"
    })).filter(x => x.image);

  } catch (e) {
    console.error("[Pinterest Error]", e.message);
    return [];
  }
}

