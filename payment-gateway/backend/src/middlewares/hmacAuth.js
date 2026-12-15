const crypto = require("node:crypto");


function hmacAuth(req, res, next) {

    try{

    
    const HMAC_SECRET = process.env.HMAC_SECRET;
    const MAX_DRIFT_SECONDS = 300; // 5 minutes


    const  rawBody  =req.body;
    const path=(req.originalUrl || req.url).split("?")[0];
    const  method=req.method
    const  signatureHeader=req.header("X-Signature");
    const timestamp=req.header("X-Timestamp");

  if (!timestamp || !signatureHeader){
    return res.status(401).json({
      message: "Unauthorized: timestamp and signature are required",
    });
    
  }
  // 1. Check timestamp freshness (anti-replay)
  const parsedTime = Number(timestamp);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(parsedTime) || Math.abs(now - parsedTime) > MAX_DRIFT_SECONDS) {
        return res.status(401).json({
          message: "Unauthorized: timestamp drift exceeded",
        });
  }

  // 2. Reconstruct canonical string and expected HMAC
  const canonicalString = `${timestamp}.${method.toUpperCase()}.${path}.${JSON.stringify(rawBody)}`;
  const expectedHex = crypto
    .createHmac("sha256", HMAC_SECRET)
    .update(canonicalString, "utf8")
    .digest("hex");
  const expectedSignature = `v1=${expectedHex}`;

  // 3. Constant-time comparison (prevents timing attacks)
  const receivedBuf = Buffer.from(signatureHeader, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");

  if (receivedBuf.length !== expectedBuf.length) {
  return res.status(401).json({
    message: "Unauthorized: invalid HMAC signature",
  });

  }

  const isValid= crypto.timingSafeEqual(receivedBuf, expectedBuf);
  
  if (!isValid) {
    return res.status(401).json({
      message: "Unauthorized: invalid HMAC signature",
    });
}
next();
}catch(e){
    console.error("error in verifying HMAC signature",e);
     return res.status(500).json({
       message: "Internal server error",
     });
}
}

module.exports = { hmacAuth };