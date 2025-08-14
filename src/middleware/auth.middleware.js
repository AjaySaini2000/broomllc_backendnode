import jwt from "jsonwebtoken";
import User from "../model/User.models.js";
import SocialProfile from "../model/UserSocialProfile.models.js";

const Auth = async (req,res,next) => {

    const token = req.headers.authorization && req.headers.authorization.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            code:401,
            status:false,
            message:"Authentication Failed"
        });
    }    

    try {

        const decoded = jwt.verify(token , process.env.JWT_SECRET_KEY);

        const user  = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                code:401,
                status:false,
                message:'Invalid token'
            })
        };

        req.user = user

        next();
        
    } catch (error) {
            return res.status(401).json({
                code:401,
                status:false,
                message:"---XXX--- Invalid Token ---XXX--"
            })
    }
}


export const updateLastActive = async (req, res, next) => {
    if (req.user) {
      await SocialProfile.findOneAndUpdate({ user: req.user.id }, { $set: { last_active: new Date() } });
    }
    next();
};

export function requireAuth(req, res, next) {
    if (!req.user) {
        return res.redirect('/login');
    }
    next();
}


export const verifyAdmin = (req, res, next) => {
    const token = req.cookies.admin_token;

    if (!token) {
        return res.redirect('/api/admin/login'); // or render login page
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        req.user = decoded; // Attach decoded user to req
        next();
    } catch (error) {
        return res.clearCookie('admin_token').redirect('/api/backend/login');
    }
};


export default Auth;