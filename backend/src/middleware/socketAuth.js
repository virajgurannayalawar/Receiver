import cookie from "cookie";
import jwt from "jsonwebtoken";

 export const socketAuth=(socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers.cookie;
    if (!cookieHeader) {
      return next(new Error("Unauthorized: No cookies found"));
    }

    const cookies = cookie.parse(cookieHeader);
    const token = cookies.token;  

    if (!token) {
      return next(new Error("Unauthorized: No token found"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.data.userId = String(decoded.id);
    next();  
  } catch (err) {
    return next(new Error("Unauthorized: Invalid token"));
  }
};