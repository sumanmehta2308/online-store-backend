import { ObjectId } from "mongodb";
import { getDb } from "../config/db.js";

function isValidObjectId(id) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

export async function createProduct(req, res) {
  try
  {
    const {title, price, description, category, stock} = req.body;
    if(!title || typeof price !== "number") 
    {
      return res.status(400).json({ message: "Valid title and numeric price are required" });
    }
    const db = await getDb();
    const newProduct = {
      title: title.trim(),
      price,
      description: description || "",
      category: category || "general",
      stock: stock ?? 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const result = await db.collection("products").insertOne(newProduct);
    return res.status(201).json({
      message: "Product created",
      productId: result.insertedId,
      product: { _id: result.insertedId, ...newProduct },
    });
  } catch (err) {
    return res.status(500).json({ message: "Failed to create product", error: err.message });
  }
}

export async function getAllProducts(req, res) {
  try {
    const db = await getDb();
    const products = await db.collection("products").find({}).sort({ createdAt: -1 }).toArray();
    return res.status(200).json({ count: products.length, products });
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch products", error: err.message });
  }
}

export async function getSingleProduct(req, res) {
  try {
    const { id } = req.params;
    if(!isValidObjectId(id)) 
    {
      return res.status(400).json({ message: "Invalid product ID" });
    }
    const db = await getDb();
    const product = await db.collection("products").findOne({_id:new ObjectId(id)});
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.status(200).json({ product });
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch product", error: err.message });
  }
}

export async function getAdminProducts(req, res) {
  try {
    const { search = "", sort = "createdAt", order = "desc" } = req.query;
    const allowedSortFields = new Set(["createdAt", "price", "title", "stock"]);
    const sortField = allowedSortFields.has(sort) ? sort : "createdAt";
    const sortDirection = order === "asc" ? 1 : -1;

    const filter = search.trim()
      ? { title: { $regex: search.trim(), $options: "i" } }
      : {};

    const db = await getDb();
    const products = await db
      .collection("products")
      .find(filter)
      .sort({ [sortField]: sortDirection })
      .toArray();

    return res.status(200).json({ total: products.length, products });
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch admin products", error: err.message });
  }
}

export async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const allowedFields = ["title", "price", "description", "category", "stock"];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid fields provided for update" });
    }

    updates.updatedAt = new Date();

    const db = await getDb();
    const result = await db
      .collection("products")
      .updateOne({ _id: new ObjectId(id) }, { $set: updates });

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.status(200).json({
      message: "Product updated",
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    return res.status(500).json({ message: "Failed to update product", error: err.message });
  }
}

export async function deleteProduct(req, res) {
  try {
    const prodId = req.params.id;
    if (!isValidObjectId(prodId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const db = await getDb();
    const result = await db.collection("products").deleteOne({ _id: new ObjectId(prodId) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.status(200).json({
      message: "Product deleted successfully",
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    return res.status(500).json({ message: "Failed to delete product", error: err.message });
  }
}