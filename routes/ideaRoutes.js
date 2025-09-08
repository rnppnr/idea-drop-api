import express from "express";
import mongoose from "mongoose";

import Idea from "../models/Idea.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// @route       Get /api/ideas
// @description Get all ideas
// @access      Public
// @query       _limit (optional limit for ideas returned)
router.get("/", async (req, res) => {
  try {
    const limit = parseInt(req.query._limit);
    const query = Idea.find().sort({ createdAt: -1 });
    if (limit && !isNaN(limit)) {
      query.limit(limit);
    }
    const ideas = await query.exec();
    res.json(ideas);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route       Get /api/ideas/:id
// @description Get single idea
// @access      Public
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404);
      throw new Error("Invalid ID");
    }

    const idea = await Idea.findById(id);

    if (!idea) {
      res.status(404);
      throw new Error("Idea not found");
    }

    res.json(idea);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route       Post /api/ideas
// @description create new idea
// @access      Public
router.post("/", protect, async (req, res) => {
  const { title, summary, description, tags } = req.body || {};

  if (!title?.trim() || !summary?.trim() || !description?.trim()) {
    res.status(400);
    throw new Error("Title, summary and description are required");
  }

  try {
    const newIdea = new Idea({
      title,
      summary,
      description,
      tags:
        typeof tags === "string"
          ? tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean)
          : Array.isArray(tags)
          ? tags
          : [],
      user: req.user._id,
    });

    const savedIdea = await newIdea.save();
    res.status(201).json(savedIdea);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route       Delete /api/ideas/:id
// @description Delete an idea
// @access      Public
router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404);
      throw new Error("Invalid ID");
    }

    const idea = await Idea.findById(id);

    if (!idea) {
      res.status(404);
      throw new Error("Idea not found");
    }

    // Check if user owns the idea
    if (idea.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("Not authorized to delete this idea");
    }

    await idea.deleteOne();

    res.json({ message: "Idea deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route       Put /api/ideas/:id
// @description Update an idea
// @access      Public
router.put("/:id", protect, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404);
      throw new Error("Invalid ID");
    }

    const idea = await Idea.findById(id);

    if (!idea) {
      res.status(404);
      throw new Error("Idea not found");
    }

    // Check if user owns the idea
    if (idea.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("Not authorized to update this idea");
    }

    const { title, summary, description, tags } = req.body || {};

    if (!title?.trim() || !summary?.trim() || !description?.trim()) {
      res.status(400);
      throw new Error("Title, summary and description are required");
    }

    idea.title = title;
    idea.summary = summary;
    idea.description = description;
    idea.tags = Array.isArray(tags)
      ? tags
      : typeof tags === "string"
      ? tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : [];

    const updatedIdea = await idea.save();

    res.json(updatedIdea);
  } catch (error) {
    next(error);
  }
});

export default router;
