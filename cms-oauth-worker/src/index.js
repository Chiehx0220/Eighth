const ROOM_TYPES = ["單人房", "雙人房"];
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/auth") {
      return handleAuth(url, env);
    }
    if (url.pathname === "/callback") {
      return handleCallback(request, url, env);
    }

    if (url.pathname === "/applications") {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: CORS_HEADERS });
      }
      if (request.method === "POST") {
        return handleCreateApplication(request, env);
      }
      if (request.method === "GET") {
        return handleListApplications(env);
      }
    }

    var deleteMatch = url.pathname.match(/^\/applications\/([^/]+)$/);
    if (deleteMatch) {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: CORS_HEADERS });
      }
      if (request.method === "DELETE") {
        return handleDeleteApplication(deleteMatch[1], env);
      }
    }

    if (url.pathname === "/bed-status") {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: CORS_HEADERS });
      }
      if (request.method === "GET") {
        return handleGetBedStatus(env);
      }
      if (request.method === "PUT") {
        return handleSaveBedStatus(request, env);
      }
    }

    if (url.pathname === "/bed-holds") {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: CORS_HEADERS });
      }
      if (request.method === "POST") {
        return handleCreateBedHold(request, env);
      }
      if (request.method === "GET") {
        return handleListBedHolds(env);
      }
    }

    var holdDeleteMatch = url.pathname.match(/^\/bed-holds\/([^/]+)$/);
    if (holdDeleteMatch) {
      if (request.method === "OPTIONS") {
        return new Response(null, { headers: CORS_HEADERS });
      }
      if (request.method === "DELETE") {
        return handleDeleteBedHold(holdDeleteMatch[1], env);
      }
    }

    return new Response("Not found", { status: 404, headers: CORS_HEADERS });
  },
};

function jsonResponse(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

const APPLICATIONS_KEY = "applications";

async function readApplications(env) {
  const raw = await env.APPLICATIONS.get(APPLICATIONS_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function writeApplications(env, applications) {
  await env.APPLICATIONS.put(APPLICATIONS_KEY, JSON.stringify(applications));
}

async function handleCreateApplication(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const roomType = typeof body.roomType === "string" ? body.roomType.trim() : "";
  const bedNumber = typeof body.bedNumber === "string" ? body.bedNumber.trim().slice(0, 50) : "";
  const patientName = typeof body.patientName === "string" ? body.patientName.trim().slice(0, 50) : "";

  if (!ROOM_TYPES.includes(roomType) || !bedNumber || !patientName) {
    return jsonResponse({ error: "Missing or invalid fields" }, 400);
  }

  const entry = {
    id: crypto.randomUUID(),
    roomType,
    bedNumber,
    patientName,
    submittedAt: new Date().toISOString(),
  };

  const applications = await readApplications(env);
  applications.push(entry);
  await writeApplications(env, applications);
  return jsonResponse(entry, 201);
}

async function handleListApplications(env) {
  const applications = await readApplications(env);
  return jsonResponse({ applications });
}

async function handleDeleteApplication(id, env) {
  const applications = await readApplications(env);
  const remaining = applications.filter((app) => app.id !== id);
  await writeApplications(env, remaining);
  return jsonResponse({ ok: true });
}

const BED_HOLDS_KEY = "bed_holds";

async function readBedHolds(env) {
  const raw = await env.APPLICATIONS.get(BED_HOLDS_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function writeBedHolds(env, holds) {
  await env.APPLICATIONS.put(BED_HOLDS_KEY, JSON.stringify(holds));
}

function cleanString(value, maxLen) {
  return typeof value === "string" ? value.trim().slice(0, maxLen) : "";
}

async function handleCreateBedHold(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const bedLabel = cleanString(body.bedLabel, 50);
  if (!bedLabel) {
    return jsonResponse({ error: "Missing or invalid fields" }, 400);
  }

  const entry = {
    id: crypto.randomUUID(),
    bedLabel,
    patientName: cleanString(body.patientName, 50),
    doctor: cleanString(body.doctor, 50),
    transferUnit: cleanString(body.transferUnit, 50),
    expectedTime: cleanString(body.expectedTime, 30),
    submittedAt: new Date().toISOString(),
  };

  const holds = await readBedHolds(env);
  holds.push(entry);
  await writeBedHolds(env, holds);
  return jsonResponse(entry, 201);
}

async function handleListBedHolds(env) {
  const holds = await readBedHolds(env);
  return jsonResponse({ holds });
}

async function handleDeleteBedHold(id, env) {
  const holds = await readBedHolds(env);
  const remaining = holds.filter((hold) => hold.id !== id);
  await writeBedHolds(env, remaining);
  return jsonResponse({ ok: true });
}

const BED_STATUS_KEY = "bed_status";

async function handleGetBedStatus(env) {
  const raw = await env.APPLICATIONS.get(BED_STATUS_KEY);
  return jsonResponse(raw ? JSON.parse(raw) : {});
}

async function handleSaveBedStatus(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ error: "Invalid body" }, 400);
  }

  await env.APPLICATIONS.put(BED_STATUS_KEY, JSON.stringify(body));
  return jsonResponse({ ok: true });
}

const STATE_COOKIE = "oauth_state";

function stateCookie(value, maxAge) {
  return `${STATE_COOKIE}=${value}; Max-Age=${maxAge}; Path=/callback; HttpOnly; Secure; SameSite=Lax`;
}

function inline(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function handleAuth(url, env) {
  const authUrl = new URL("https://github.com/login/oauth/authorize");
  authUrl.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", `${url.origin}/callback`);
  authUrl.searchParams.set("scope", env.OAUTH_SCOPES || "repo,user");
  const state = crypto.randomUUID();
  authUrl.searchParams.set("state", state);
  return new Response(null, { status: 302, headers: { Location: authUrl.toString(), "Set-Cookie": stateCookie(state, 600) } });
}

async function handleCallback(request, url, env) {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state || !(request.headers.get("Cookie") || "").includes(`${STATE_COOKIE}=${state}`)) {
    return new Response("Invalid OAuth state", { status: 400 });
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
    }),
  });
  const tokenData = await tokenRes.json();

  if (tokenData.error) {
    return new Response(`GitHub OAuth error: ${tokenData.error_description || tokenData.error}`, { status: 400 });
  }

  const payload = JSON.stringify({ token: tokenData.access_token, provider: "github" });

  /* 權杖僅回傳白名單來源 */
  const origins = (env.ALLOWED_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean);
  const message = "authorization:github:success:" + payload;
  const html = `<!DOCTYPE html><html><body><script>
(function () {
  var origins = ${inline(origins)};
  if (!window.opener) return;
  function reply(event) {
    if (event.source !== window.opener || origins.indexOf(event.origin) === -1) return;
    window.removeEventListener("message", reply);
    window.opener.postMessage(${inline(message)}, event.origin);
  }
  window.addEventListener("message", reply);
  origins.forEach(function (origin) { window.opener.postMessage("authorizing:github", origin); });
})();
</script></body></html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html;charset=UTF-8", "Cache-Control": "no-store", "Set-Cookie": stateCookie("", 0) },
  });
}
