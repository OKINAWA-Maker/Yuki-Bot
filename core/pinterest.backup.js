import axios from "axios";

const API_KEY = "sc_GPl6mSDpxTCCI-VJtQJSloAsP5fwSqACwHwEBQsZlpU";

export async function searchPinterest(query) {
  const { data } = await axios.get(
    "https://api.socialcrawl.dev/v1/pinterest/search",
    {
      params: {
        query,
        count: 10
      },
      headers: {
        "x-api-key": API_KEY
      }
    }
  );

  if (!data.results || !data.results.length) return [];

  return data.results.map(item => ({
    title: item.title,
    image: item.image,
    url: item.url,
    author: item.author?.name || "Desconocido"
  }));
}
