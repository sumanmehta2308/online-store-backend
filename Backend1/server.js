import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
const app = express();
const PORT = process.env.PORT || 5000;
app.use(express.json());
connectDB();
app.use("/api/products", productRoutes);
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
