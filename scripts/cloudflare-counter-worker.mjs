const counterDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const counterHeaders = { "Cache-Control": "no-store" };

export async function handlePlayCounter(request, url, kv) {
  if (request.method !== "GET") {
    return new Response(null, {
      status: 405,
      headers: { ...counterHeaders, Allow: "GET" },
    });
  }

  const today = counterDate.format(new Date());
  const isHit = url.pathname === "/api/hit";
  const event = url.searchParams.get("e");
  const day = isHit ? today : (url.searchParams.get("day") ?? today);
  if (
    (isHit && event !== "start" && event !== "complete") ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    new Date(`${day}T00:00:00Z`).toJSON()?.slice(0, 10) !== day
  ) {
    return new Response(null, { status: 400, headers: counterHeaders });
  }
  if (!kv) return new Response(null, { status: 503, headers: counterHeaders });

  try {
    if (isHit) {
      const key = `${day}:${event}`;
      // KV is eventually consistent and get + put is not atomic. Closely
      // spaced hits can overwrite each other or hit the per-key write limit.
      const count = Number(await kv.get(key));
      await kv.put(key, String(count + 1));
      return new Response(null, { status: 204, headers: counterHeaders });
    }
    const [start, complete] = await Promise.all([
      kv.get(`${day}:start`),
      kv.get(`${day}:complete`),
    ]);
    return Response.json(
      { day, start: Number(start), complete: Number(complete) },
      { headers: counterHeaders },
    );
  } catch {
    return new Response(null, { status: 503, headers: counterHeaders });
  }
}
