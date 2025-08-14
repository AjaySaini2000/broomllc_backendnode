import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Chats from "../model/Chat.models.js";
import SocialProfile from "../model/UserSocialProfile.models.js";

// in memory map : userId -> socket.id



const userSockets = new Map();

export function initSocket(server) {
    const io = new Server(server, {
        cors : { origin:'*' }
    });

    // Middleware: Authenticate socket via jwt
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error ('Authentication Error'));
        };

        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET_KEY);
            socket.userId = payload.id
            return next();
        } catch (error) {
            return next (new Error("Authentication Error"))
        }
    });

    io.on('connection', (socket) => {
        console.log('New connection established');
        const uid = socket.userId;
        userSockets.set(uid, socket.id);

        //updating last active
        SocialProfile.findOneAndUpdate({ user : uid }, {last_active : Date.now()}).exec();

        // Handling Private Messages
        socket.on('private_message', async ({ to, content}) => {
            console.log('Received private message:', to, content);
            //1)) persist
            const msg = await Chats.create({ sender: uid, recipient: to, content });

            //2) emit to recipient if online
            const toSocket = userSockets.get(to);
            if (toSocket) {
                io.to(toSocket).emit('private_message',{
                    id : msg._id,
                    from : uid,
                    content,
                });
                msg.delivered = true;
                await msg.save();
            }
            //3 ) acknowledge back to sender
            socket.emit('message_sent', {id : msg._id});
        });

        socket.on('disconnect', () => {
            console.log('User disconnected');
            userSockets.delete(uid)

            
        });
    });

};