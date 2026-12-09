import mongoose from "mongoose";
import Expense from "../models/Expense.js";
import User from "../models/User.js";
import Category from "../models/Category.js";

export const createExpense = async (req, res) => {
  try {
    const {
      userId,
      categoryId,
      title,
      amount,
      type = "expense",
      paymentMethod = "upi",
      notes = "",
      date,
    } = req.body;

    if (!userId || !categoryId || !title || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: "userId, categoryId, title, and amount are required",
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(userId) ||
      !mongoose.Types.ObjectId.isValid(categoryId)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid userId or categoryId" });
    }

    const [userExists, categoryExists] = await Promise.all([
      User.findById(userId),
      Category.findById(categoryId),
    ]);

    if (!userExists) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    if (!categoryExists) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    }

    const expense = await Expense.create({
      userId,
      categoryId,
      title,
      amount: Number(amount),
      type,
      paymentMethod,
      notes,
      date: date ? new Date(date) : new Date(),
    });

    const populated = await expense.populate([
      { path: "userId", select: "name email" },
      { path: "categoryId", select: "name type" },
    ]);

    res.status(201).json({ success: true, expense: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpenses = async (req, res) => {
  try {
    const { userId, categoryId, type, startDate, endDate } = req.query;
    const filter = {};

    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid userId" });
      }
      filter.userId = userId;
    }

    if (categoryId) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid categoryId" });
      }
      filter.categoryId = categoryId;
    }

    if (type) {
      filter.type = type;
    }

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const expenses = await Expense.find(filter)
      .populate("userId", "name email")
      .populate("categoryId", "name type")
      .sort({ date: -1, createdAt: -1 });

    res.status(200).json({ success: true, count: expenses.length, expenses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpenseById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid expense ID" });
    }

    const expense = await Expense.findById(id)
      .populate("userId", "name email")
      .populate("categoryId", "name type");

    if (!expense) {
      return res
        .status(404)
        .json({ success: false, message: "Expense not found" });
    }

    res.status(200).json({ success: true, expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid expense ID" });
    }

    const allowedFields = [
      "categoryId",
      "title",
      "amount",
      "type",
      "paymentMethod",
      "notes",
      "date",
    ];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (
          field === "categoryId" &&
          !mongoose.Types.ObjectId.isValid(req.body[field])
        ) {
          return res
            .status(400)
            .json({ success: false, message: "Invalid categoryId" });
        }
        updates[field] =
          field === "date" ? new Date(req.body[field]) : req.body[field];
      }
    }

    const updated = await Expense.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate("userId", "name email")
      .populate("categoryId", "name type");

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Expense not found" });
    }

    res.status(200).json({ success: true, expense: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid expense ID" });
    }

    const deleted = await Expense.findByIdAndDelete(id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Expense not found" });
    }

    res
      .status(200)
      .json({ success: true, message: "Expense deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpenseSummary = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid userId" });
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);
    const user = await User.findById(userObjectId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const [totalsByType, totalsByCategory] = await Promise.all([
      Expense.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: "$type",
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { userId: userObjectId, type: "expense" } },
        {
          $group: {
            _id: "$categoryId",
            totalSpent: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            categoryName: { $ifNull: ["$category.name", "Uncategorized"] },
            totalSpent: 1,
            count: 1,
          },
        },
        { $sort: { totalSpent: -1 } },
      ]),
    ]);

    const totalExpense =
      totalsByType.find((t) => t._id === "expense")?.totalAmount || 0;
    const totalIncome =
      totalsByType.find((t) => t._id === "income")?.totalAmount || 0;
    const remainingBudget =
      user.monthlyBudget > 0 ? user.monthlyBudget - totalExpense : null;

    res.status(200).json({
      success: true,
      userId,
      monthlyBudget: user.monthlyBudget,
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      remainingBudget,
      byCategory: totalsByCategory,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
