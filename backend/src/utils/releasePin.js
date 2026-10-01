import crypto from "crypto";

export function generateReleasePin() {
  return String(crypto.randomInt(1000, 10000));
}
