import "server-only";
export function getServerConfig() {
  const base = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  const token = process.env.BACKEND_API_TOKEN;
  const organizationId = process.env.BACKEND_ORGANIZATION_ID;
  if (!base || !token || !organizationId) throw new Error("Backend configuration is incomplete. Set BACKEND_API_URL, BACKEND_API_TOKEN and BACKEND_ORGANIZATION_ID.");
  return { base, token, organizationId };
}
