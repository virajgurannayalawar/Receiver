// backend\src\middleware\jwtAuth.js

import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const jwtAuth = async (req, res, next) => {


  try {
    const secretKey = process.env.JWT_SECRET;
    const token = req.cookies?.token;
    if (!token) {
      return res.status(401).json({ message: "Access denied. No token provided." });
    }
    const decoded = await jwt.verify(token, secretKey);
    
    if (decoded) {
    const user = await User.findById(decoded.id).select('token_version');

    if (!user || user.token_version !== decoded.token_version) {
   
      throw new jwt.TokenExpiredError('Token has been revoked', new Date());
    }
      req.user = decoded
      next();
    }


  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      console.error("Token expired error in jwtAuth:", error);
      res.clearCookie("token", {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      });
      return res.status(401).json({ message: "session expired" });
    } else {
      console.error("❌ Invalid token signature or malformed token in jwtAuth:", error);
      return res.status(401).json({ message: "session expired" });
    }
  }
}
