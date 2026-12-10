export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.SOUNDI_SIGNING_KEY?.trim()) {
    const { getLicenseSigner } = await import("./lib/license");
    getLicenseSigner();
  }
}
