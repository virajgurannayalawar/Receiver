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
import profileRoutes from "./routes/profileRoutes.js";
import historyRoutes from "./routes/historyRoutes.js";
import User from "./models/User.js";
import banCheckMiddleware from "./middleware/banCheckMiddleware.js";
import { socketAuth } from "./middleware/socketAuth.js";
import handleEvents from "./events/event.js"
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
io.use(socketAuth);
io.on("connection", (socket) => {
    const id=socket.data.userId;
    socket.join(`user_${id}`);
    console.log("User connected:", socket.id);
    
    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    }); 

    handleEvents(io,socket);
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
app.use('/profile',profileRoutes);
app.use('/history', historyRoutes);


server.listen(process.env.PORT,()=>{
    console.log(`server is running on port ${process.env.PORT}`)
})

