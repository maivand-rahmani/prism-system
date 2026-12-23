// Container health: the start page answers and its first built script is really
// there. A page without its /_next/static files looks healthy but is blank.
const base = `http://127.0.0.1:${process.env.PORT || 3000}`;

const get = async (path) => {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.text();
};

try {
  const html = await get("/");
  const asset = html.match(/\/_next\/static\/[^"'\\ ]+?\.js/);
  if (!asset) throw new Error("the start page names no built script");
  await get(asset[0]);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
