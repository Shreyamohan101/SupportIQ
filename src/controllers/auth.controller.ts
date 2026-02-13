import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";

import { Company } from "../models/company.model";
import { User } from "../models/user.model";
import { generateToken } from "../utils/generateToken";

const registerSchema = z.object({
  companyName: z.string(),
  name: z.string(),
  email: z.string().email(),
  password: z.string().min(6)
});

export const register = async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues });
  }

  const { companyName, name, email, password } = parsed.data;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: "Email already exists" });
  }

  const company = await Company.create({ name: companyName });

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    companyId: company._id,
    name,
    email,
    password: hashedPassword,
    role: "admin"
  });

  return res.status(201).json({
    message: "Registered successfully",
    token: generateToken(user._id.toString())
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "Invalid credentials" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ message: "Invalid credentials" });

  return res.json({
    message: "Login successful",
    token: generateToken(user._id.toString())
  });
};
