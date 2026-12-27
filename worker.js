export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/status") {
      return Response.json({
        backend: "active",
        apiKeyConfigured: Boolean(env.TESTMAIL_API_KEY),
        namespaceConfigured: Boolean(env.TESTMAIL_NAMESPACE)
      });
    }

    return env.ASSETS.fetch(request);
  }
};
