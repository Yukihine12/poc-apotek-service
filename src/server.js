import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import productRoutes from "./routes/productRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json()); // Supaya bisa baca JSON dari body request

// Default Route (Cek Server)
app.get('/', (req, res) => {
    res.json({ 
        message: "🚀 API System Apoteker is Running!", 
        status: "Active" 
    });
});

// API Routes
app.use('/api', productRoutes); 
// nanti URL-nya jadi: http://localhost:3000/api/products

app.listen(PORT, () => {
    console.log(`🔥 Server berjalan di http://localhost:${PORT}`);
});