const counterDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const counterHeaders = { "Cache-Control": "no-store" };
const animalKeyPrefix = "animal:";

async function incrementCounter(kv, key) {
  // KV is eventually consistent and get + put is not atomic. Closely
  // spaced hits can overwrite each other or hit the per-key write limit.
  const count = Number(await kv.get(key));
  await kv.put(key, String(count + 1));
}

async function readCounts(kv, day) {
  const prefix = `${day}:`;
  const events = Object.fromEntries(counterEvents.map((event) => [event, 0]));
  const animals = {};
  let cursor;
  do {
    const page = await kv.list({ prefix, cursor });
    const keys = page.keys
      .map(({ name }) => name)
      .filter((name) => {
        const suffix = name.slice(prefix.length);
        return (
          counterEvents.includes(suffix) ||
          (suffix.startsWith(animalKeyPrefix) &&
            counterAnimalIds.has(suffix.slice(animalKeyPrefix.length)))
        );
      });
    if (keys.length) {
      const values = await kv.get(keys);
      for (const [name, value] of values) {
        if (value === null) continue;
        const suffix = name.slice(prefix.length);
        if (suffix.startsWith(animalKeyPrefix))
          animals[suffix.slice(animalKeyPrefix.length)] = Number(value);
        else events[suffix] = Number(value);
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return { day, ...events, animals };
}

async function handlePlayCounter(request, url, kv) {
  if (request.method !== "GET") {
    return new Response(null, {
      status: 405,
      headers: { ...counterHeaders, Allow: "GET" },
    });
  }

  const today = counterDate.format(new Date());
  const isHit = url.pathname === "/api/hit";
  const events = url.searchParams.getAll("e");
  const animals = url.searchParams.getAll("a");
  const [event] = events;
  const [animal] = animals;
  const day = isHit ? today : (url.searchParams.get("day") ?? today);
  if (
    (isHit &&
      (events.length !== 1 ||
        !counterEvents.includes(event) ||
        animals.length > 1 ||
        (animal !== undefined &&
          (event !== "complete" || !counterAnimalIds.has(animal))))) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    new Date(`${day}T00:00:00Z`).toJSON()?.slice(0, 10) !== day
  ) {
    return new Response(null, { status: 400, headers: counterHeaders });
  }
  if (!kv) return new Response(null, { status: 503, headers: counterHeaders });

  try {
    if (isHit) {
      await incrementCounter(kv, `${day}:${event}`);
      if (animal !== undefined)
        await incrementCounter(kv, `${day}:${animalKeyPrefix}${animal}`);
      return new Response(null, { status: 204, headers: counterHeaders });
    }
    return Response.json(await readCounts(kv, day), {
      headers: counterHeaders,
    });
  } catch {
    return new Response(null, { status: 503, headers: counterHeaders });
  }
}
