import express from "express";
import User from "../models/User.js";
import { jwtVerify } from "jose";

import { JWT_SECRET } from "../utils/getJwtSecret.js";
import { generateToken } from "../utils/generateToken.js";

import dotenv from "dotenv";
dotenv.config();

const router = express.Router();

// @route       POST api/auth/register
// @description Register new user
// @access      Public
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!email || !password || !name) {
      res.status(400);
      throw new Error("Please enter all fields");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      res.status(400);
      throw new Error("User already exists");
    }

    const user = await User.create({
      name,
      email,
      password,
    });

    // Create token
    const payload = { userId: user._id.toString() };
    const accessToken = await generateToken(payload, "1m");
    const refreshToken = await generateToken(payload, "30d");

    // Send token in HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    res.status(201).json({
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error(err.message);
    next(err);
  }
});

// @route       POST api/auth/logout
// @description Logout user & clear cookie
// @access      Private
router.post("/logout", (req, res) => {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  });
  res.status(200).json({ message: "Logged out successfully" });
});

// @route       POST api/auth/login
// @description Auth user & get token
// @access      Public
router.post("/login", async (req, res, next) => {
  console.log(process.env.NODE_ENV);
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }

    const existingUser = await User.findOne({ email });

    let isMatch;

    try {
      isMatch = await existingUser.matchPassword(password);
    } catch (error) {
      isMatch = false;
    }

    if (!existingUser || !isMatch) {
      res.status(400);
      throw new Error("Invalid credentials");
    }

    // Create token
    const payload = { userId: existingUser._id.toString() };
    const accessToken = await generateToken(payload, "1m");
    const refreshToken = await generateToken(payload, "30d");

    // Send token in HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    res.status(201).json({
      accessToken,
      user: {
        id: existingUser._id,
        name: existingUser.name,
        email: existingUser.email,
      },
    });
  } catch (err) {
    console.log(err.message);
    next(err);
  }
});

// @route       POST api/auth/refresh
// @description Generate a new access token from refresh token
// @access      Public (but refresh token required)
router.post("/refresh", async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      res.status(401);
      throw new Error("No refresh token");
    }
    const { payload } = await jwtVerify(refreshToken, JWT_SECRET);
    const user = await User.findById(payload.userId);
    if (!user) {
      res.status(401);
      throw new Error("User not found");
    }
    const newAccessToken = await generateToken(
      { userId: user._id.toString() },
      "1m"
    );
    res.json({
      accessToken: newAccessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    res.status(401);
    next(err);
  }
});

export default router;
