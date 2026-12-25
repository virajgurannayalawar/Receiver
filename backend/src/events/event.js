import { updateCurrPos } from "../handlers/geohandlers";

export default function handleEvents (io,socket){

    socket.on("joinUserRoom", (userId) => {
        if (userId) {
            const id = String(userId);
            socket.data.userId = id;
            socket.join(`user_${id}`);
            console.log(`Socket ${socket.id} joined personal rooms for user ${id}`);
        }
    });

    socket.on("updateCurrPos",(payload, acknowledge) => {
        updateCurrPos(socket, payload, acknowledge);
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





}