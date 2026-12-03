const sharePath = "/__zooketch-share";
const githubOrigin = "https://takuto-ando.github.io";
const maximumSubmissionBytes = 12_000_000;
// PNG signature and IHDR through the width and height fields (1200 × 1200).
const uncroppedScenePngHeader = "iVBORw0KGgoAAAANSUhEUgAABLAAAASw";
const fieldLimits = {
  id: 128,
  createdAt: 40,
  animalName: 128,
  taskName: 128,
  groupId: 128,
};

export async function relayShare(request, env) {
  const origin = request.headers.get("Origin");
  if (origin !== new URL(request.url).origin && origin !== githubOrigin) {
    return new Response(null, { status: 403 });
  }
  const reply = (status) =>
    new Response(null, {
      status,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "no-store",
        Vary: "Origin",
      },
    });
  if (request.method === "OPTIONS") return reply(204);
  if (request.method !== "POST") return reply(405);
  const endpoint = env.ZOOKETCH_SHARE_ENDPOINT;
  const token = env.ZOOKETCH_SHARE_TOKEN;
  if (
    !token ||
    !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(
      endpoint ?? "",
    )
  ) {
    return reply(503);
  }

  const body = request.body;
  if (
    !body ||
    Number(request.headers.get("Content-Length")) > maximumSubmissionBytes
  )
    return reply(body ? 413 : 400);
  const decoder = new TextDecoder();
  let raw = "";
  let size = 0;
  try {
    for await (const bytes of body) {
      size += bytes.byteLength;
      if (size > maximumSubmissionBytes) return reply(413);
      raw += decoder.decode(bytes, { stream: true });
    }
    raw += decoder.decode();
  } catch {
    return reply(400);
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  // A cached older client can still attempt the retired standalone upload.
  if (data?.kind === "photo") return reply(410);
  if (
    !data ||
    ![undefined, "sketch"].includes(data.kind) ||
    typeof data.pngBase64 !== "string" ||
    !/^iVBOR[A-Za-z0-9+/=]+$/.test(data.pngBase64)
  ) {
    return reply(400);
  }

  const submission = Object.fromEntries(
    Object.keys(fieldLimits).map((key) => [key, data[key]]),
  );
  if (
    !Object.entries(fieldLimits).every(([key, limit]) => {
      const value = submission[key];
      return (
        typeof value === "string" &&
        value.length > 0 &&
        value.length <= limit &&
        !/^\s*[=+@-]/.test(value)
      );
    }) ||
    !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(submission.id) ||
    !Number.isFinite(Date.parse(submission.createdAt))
  ) {
    return reply(400);
  }

  // An older open tab can submit the entire scene. It will retain the record
  // in its outbox until the current app sends the cropped PNG with the same ID.
  if (
    submission.groupId === "giraffe" &&
    submission.taskName === "ツノ" &&
    data.pngBase64.startsWith(uncroppedScenePngHeader)
  )
    return reply(409);

  submission.pngBase64 = data.pngBase64;
  if (data.photoBase64 !== undefined) {
    if (
      typeof data.photoBase64 !== "string" ||
      data.photoBase64.length % 4 !== 0 ||
      !/^(?:\/9j\/|iVBORw0KGgo)[A-Za-z0-9+/]*={0,2}$/.test(data.photoBase64)
    )
      return reply(400);
    submission.photoBase64 = data.photoBase64;
  }
  if (Array.isArray(data.strokes)) {
    // Copy only the coordinate data. Other client fields remain on the device.
    if (
      !data.strokes.every(
        (stroke) =>
          Array.isArray(stroke) &&
          stroke.every(
            (point) => Number.isFinite(point?.x) && Number.isFinite(point?.y),
          ),
      )
    )
      return reply(400);
    submission.strokes = data.strokes.map((stroke) =>
      stroke.map(({ x, y }) => ({ x, y })),
    );
  }
  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...submission, token }),
      signal: AbortSignal.timeout(15_000),
    });
    const result = upstream.ok ? await upstream.json() : null;
    return reply(result?.ok === true ? 204 : 502);
  } catch {
    return reply(502);
  }
}
