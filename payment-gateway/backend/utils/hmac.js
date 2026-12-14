
import crypto from "node:crypto";

const HMAC_SECRET = process.env.HMAC_SECRET;
  
export function signRequest({ method, path, rawBody }) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const canonicalString = `${timestamp}.${method.toUpperCase()}.${path}.${rawBody}`;

  const signature = crypto
    .createHmac("sha256", HMAC_SECRET)
    .update(canonicalString, "utf8")
    .digest("hex");

  return {
    "X-Timestamp": timestamp,
    "X-Signature": `v1=${signature}`,
  };
}
 
 