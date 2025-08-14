import Chats from "../model/Chat.models.js";
import User from "../model/User.models.js";
import SocialProfile from "../model/UserSocialProfile.models.js";



const ONLINE_THRESHOLD_MS = 60 * 1000;

const getChatContacts = async (req, res) => {
    try {
        const userId = req.user.id;

        const profile = await SocialProfile.findOne({ user: userId });
        if (!profile) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Social profile not found"
            });
        }

        let contactIds = [...(profile.following || [])];

        // Ensure the logged-in user's ID is not in the contactIds
        contactIds = contactIds.filter(id => id.toString() !== userId.toString());

        // Fetch both user info and their last_active
        const profiles = await SocialProfile.find({ user: { $in: contactIds } })
          .select('user last_active')
          .lean();
        const users = await User.find({ _id: { $in: contactIds } })
          .select('user_name full_name profile_photo')
          .lean();

        // Map userId → last_active
        const lastActiveMap = profiles.reduce((map, p) => {
          map[String(p.user)] = p.last_active;
          return map;
        }, {});

        const now = Date.now();
        const contacts = users
          .map(u => {
            const lastActive = lastActiveMap[String(u._id)] || 0;
            return {
                id: u._id,
                user_name: u.user_name,
                full_name: u.full_name,
                profile_photo: u.profile_photo,
                isOnline: (now - new Date(lastActive)) < ONLINE_THRESHOLD_MS
            };
          })
          // online first
          .sort((a, b) => (a.isOnline === b.isOnline) ? 0 : a.isOnline ? -1 : 1);

        // Filter out the logged-in user from the contacts list
        const filteredContacts = contacts.filter(contact => contact.id.toString() !== userId.toString());

        return res.status(200).json({
            code: 200,
            status: true,
            data: filteredContacts
        });
    } catch (error) {
        console.error("error while getting chat contacts", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "server side error",
            error: error.message
        });
    }
};

const getChatHistory = async (req, res) => {
    try {
        const me      = req.user.id;
        const them    = req.params.userId;
        const page    = parseInt(req.query.page, 10)  || 1;
        const limit   = parseInt(req.query.limit, 10) || 50;
        const skip    = (page - 1) * limit;
    
        // fetch messages where (sender==me && recipient==them) OR (sender==them && recipient==me)
        const filter = {
            $or: [
                { sender:   me,      recipient: them },
                { sender:   them,    recipient: me   }
            ]
        };
    
        // get total for pagination
        const total = await Chats.countDocuments(filter);
    
        const msgs = await Chats
            .find(filter)
            .sort({ createdAt: 1 })      // oldest → newest
            .skip(skip)
            .limit(limit)
            .lean();
    
        return res.status(200).json({
            code: 200,
            status: true,
            data: {
                messages: msgs.map(m => ({
                id:        m._id,
                from:      m.sender,
                to:        m.recipient,
                text:      m.content,
                timestamp: m.createdAt,
                delivered: m.delivered,
                read:      m.read
                })),
                pagination: {
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                totalMessages: total
                }
            }
        });
    
    } catch (error) {
        console.error('getChatHistory error', error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: 'Server error fetching chat history',
            error: error.message
        });
    }
};

export {getChatContacts, getChatHistory}