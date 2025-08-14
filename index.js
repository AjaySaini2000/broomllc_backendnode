import 'dotenv/config';
import express from 'express';
import cors from "cors";
import connectDb from './src/db/db.connection.js';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import path from 'path';
import adminRouter from './src/routes/Admin.routes.js';
import userRouter from './src/routes/User.routes.js';
import chatRouter from './src/routes/Chat.routes.js';
import marketPlaceRouter from './src/routes/MarketPlace.routes.js';
import utilityServiceRouter from './src/routes/Utility.routes.js';
import { createServer } from 'http';
import { initSocket } from './src/sockets/index.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

connectDb();

const app = express();

// connecting mongoDB 

const uploadFolder = path.join(__dirname, 'uploads');

// parse JSON data
app.use(express.json());

app.use(express.urlencoded({ extended:true }));
// cors setup
app.use(cors());
// cookie parser

app.use(cookieParser());

// Set the view engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// set the static folder to serve static folder
app.use('/public',express.static(path.join(__dirname, 'assets')));
 
app.use('/api/uploads',express.static(uploadFolder));

// routes files
app.use('/api/admin',adminRouter);   //routes for admin
app.use('/api',userRouter);    //routes for user
app.use('/api',chatRouter);    //routes for user chat
app.use('/api',marketPlaceRouter);    //routes for marketplace
app.use('/api/utility',utilityServiceRouter);   //routes for utility service


//instead of app.listen we will use server instance
const server = createServer(app);

// attaching socket handlers
initSocket(server);

const PORT = process.env.PORT;

app.get('/',(req,res)=>{
    res.send('Hello From SwopInfo Development Server Side');
});

server.listen(PORT , () => {
    console.log("SwopInfoDev Running On Port~",PORT);
});