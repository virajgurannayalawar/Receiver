import http from "http"
import express from "express";
import {Server} from "socket.io"
import cors from "cors";
import cookieParser from 'cookie-parser';
import dotenv from "dotenv";
import ConnectDB from "./config/db.js";
import authroutes from "./routes/authroutes.js"
import uploadroutes from "./routes/uploadroutes.js"
import pickupRoutes from "./routes/pickupRoutes.js"
import psproutes from "./routes/psproutes.js"
import georoutes from "./routes/georoutes.js";
import banCheckMiddleware from "./middleware/banCheckMiddleware.js";
dotenv.config();

ConnectDB()
const app = express();

const server=http.createServer(app)
const io=new Server(server,{
  cors: {
    origin: true,
    credentials: true,
  }
})
io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    // Each user joins their own private room immediately after connecting
    socket.on("joinUserRoom", (userId) => {
        if (userId) {
            socket.join(`user_${userId}`);
            console.log(`Socket ${socket.id} joined personal room: user_${userId}`);
        }
    });

    // Join room for specific order (used when opening detail modal)
    socket.on("joinOrderRoom", (pickupId) => {
        if (pickupId) {
            const roomName = `order_${pickupId}`;
            socket.join(roomName);
            console.log(`Socket ${socket.id} joined room: ${roomName}`);
        }
    });

    socket.on("joinOrderRooms", (orderIds) => {
        if (!Array.isArray(orderIds) || orderIds.length === 0) return;

        const roomNames = [...new Set(orderIds.filter(Boolean).map((pickupId) => `order_${pickupId}`))];
        socket.join(roomNames);
        console.log(`Socket ${socket.id} joined active order rooms: ${roomNames.join(", ")}`);
    });

    // Leave room for specific order
    socket.on("leaveOrderRoom", (pickupId) => {
        if (pickupId) {
            const roomName = `order_${pickupId}`;
            socket.leave(roomName);
            console.log(`Socket ${socket.id} left room: ${roomName}`);
        }
    });

    socket.on("message", (msg) => {
        console.log(msg);
        io.emit("message", msg);
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});

app.set("io",io)
app.use(cors(
    {
        origin: true,
        credentials:true
    }
));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// app.use(banCheckMiddleware)
app.get("/",(req,res)=>{
    res.send({status:"ok",message:"Server is running smoothly."})
})

app.use('/auth',authroutes)

app.use('/upload-signature',uploadroutes)
app.use('/pickup',pickupRoutes)
app.use('/api/psp', (req,res,next)=>{console.log("came here");next()},psproutes)
app.use('/geo',georoutes);


server.listen(process.env.PORT,()=>{
    console.log(`server is running on port ${process.env.PORT}`)
})

