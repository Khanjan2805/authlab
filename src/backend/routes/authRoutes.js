

import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

const router = express.Router();

// =================================
// REGISTER API
// =================================

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check empty fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    // Check password length
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const newUser = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword
    });

    // Send response
    res.status(201).json({
      message: "Registration successful",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email
      }
    });

  } catch (error) {
    console.error("Registration Error:", error);

    res.status(500).json({
      message: "Server error during registration"
    });
  }
});


// =================================
// LOGIN API - SESSION AUTHENTICATION
// =================================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    // Find user in MongoDB
    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Compare entered password with stored hash
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Create a new session
    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({
          message: "Session creation failed"
        });
      }

      // Store user ID in session
      req.session.userId = user._id.toString();

      // Save session in MongoDB
      req.session.save((error) => {
        if (error) {
          return res.status(500).json({
            message: "Session save failed"
          });
        }

        // Send successful response
        res.status(200).json({
          message: "Login successful",
          user: {
            id: user._id,
            name: user.name,
            email: user.email
          }
        });
      });
    });

  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      message: "Server error during login"
    });
  }
});


// =================================
// CHECK CURRENT SESSION API
// =================================

router.get("/me", async (req, res) => {
  try {
    // Check whether session exists
    if (!req.session.userId) {
      return res.status(401).json({
        message: "Not authenticated"
      });
    }

    // Find logged-in user
    const user = await User.findById(req.session.userId)
      .select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "Authenticated",
      user
    });

  } catch (error) {
    console.error("Session Check Error:", error);

    res.status(500).json({
      message: "Server error"
    });
  }
});


// =================================
// LOGOUT API
// =================================

router.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Logout failed"
      });
    }

    // Clear session cookie
    const isProduction = process.env.NODE_ENV === "production";

    res.clearCookie("authlab.sid", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/"
    });

    res.status(200).json({
      message: "Logout successful"
    });
  });
});

export default router;
