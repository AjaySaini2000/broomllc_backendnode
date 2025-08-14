import mongoose from "mongoose";

const mongoDbUrl = process.env.MONGO_URL;

const connectDb = async () => {
    try {

        await mongoose.connect(mongoDbUrl);
        
        console.log("---- Connected to mongoDb ----");
        
    } catch (error) {
        console.error("error connecting to mongoDb ",error.message);
        process.exit(1);
    }
}

export default connectDb;