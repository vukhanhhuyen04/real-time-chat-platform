import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    console.log("REGISTER BODY:", req.body);

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Vui lòng nhập đủ thông tin" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    console.log("EXISTING USER:", existingUser);

    if (existingUser) {
      return res.status(409).json({ message: "Email đã tồn tại" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
    });

    console.log("REGISTERED USER:", user);

    return res.status(201).json({
      message: "Đăng ký thành công",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log("REGISTER ERROR:", error);
    return res.status(500).json({ message: error.message });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;

    console.log("LOGIN BODY:", req.body);

    const user = await User.findOne({ email: (email || "").toLowerCase() });
    console.log("FOUND USER:", user);

    if (!user) {
      return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
    }

    console.log("INPUT PASSWORD:", password);
    console.log("HASH IN DB:", user.passwordHash);

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    console.log("IS MATCH:", isMatch);

    if (!isMatch) {
      return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      message: "Đăng nhập thành công",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log("LOGIN ERROR:", error);
    return res.status(500).json({ message: "Lỗi server" });
  }
}

export async function me(req, res) {
  try {
    return res.json({
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({ message: "Lỗi server" });
  }
}