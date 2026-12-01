const express = require("express");
const speakeasy = require("speakeasy");
const QRCode = require("qrcode");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const router = express.Router();

router.post("/setup", async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(401).json({
        message: "Authentication token is required",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.twoFactorEnabled) {
      return res.status(400).json({
        message: "2FA is already enabled",
      });
    }

    const secret = speakeasy.generateSecret({
      name: `Quiz App (${user.email})`,
    });

    user.twoFactorSecret = secret.base32;

    await user.save();

    const qrCode = await QRCode.toDataURL(
      secret.otpauth_url
    );

    res.status(200).json({
      message: "2FA setup started",
      qrCode,
      secret: secret.base32,
    });
  } catch (error) {
    console.error("2FA setup error:", error.message);

    res.status(500).json({
      message: "Failed to setup 2FA",
    });
  }
});

router.post("/verify", async (req, res) => {
  try {
    const { token, code } = req.body;

    if (!token || !code) {
      return res.status(400).json({
        message: "Token and verification code are required",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (!user.twoFactorSecret) {
      return res.status(400).json({
        message: "2FA setup has not been started",
      });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: "base32",
      token: code,
      window: 1,
    });

    if (!verified) {
      return res.status(400).json({
        message: "Invalid verification code",
      });
    }

    user.twoFactorEnabled = true;

    await user.save();

    res.status(200).json({
      message: "2FA enabled successfully",
    });
  } catch (error) {
    console.error("2FA verification error:", error.message);

    res.status(500).json({
      message: "Failed to verify 2FA",
    });
  }
});

module.exports = router;