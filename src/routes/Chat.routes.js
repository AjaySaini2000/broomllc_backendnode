import express from 'express';
import multer from 'multer';
import { getChatContacts, getChatHistory } from '../controller/Chats.controller.js';
import Auth, { updateLastActive } from '../middleware/auth.middleware.js';



const router = express.Router();





router.get('/chat-contacts', Auth, updateLastActive, getChatContacts);
router.get('/chat-history/:userId', Auth, getChatHistory);

export default router