import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import { studentAccountsTable, studentProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router: IRouter = Router();
const JWT_SECRET = process.env["STUDENT_JWT_SECRET"] ?? "kfu-student-secret-2024";

export interface AuthedRequest extends Request {
  studentId?: string;
}

export function studentAuth(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const token = auth.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as { studentId: string };
    (req as Request & { studentId: string }).studentId = payload.studentId;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

router.post("/auth/register", async (req, res) => {
  try {
    const { studentId, name, email, password } = req.body as {
      studentId: string; name: string; email: string; password: string;
    };

    if (!studentId?.trim() || !name?.trim() || !email?.trim() || !password) {
      res.status(400).json({ error: "All fields are required." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }

    const id = studentId.trim().toUpperCase();

    const [existingById] = await db.select().from(studentAccountsTable).where(eq(studentAccountsTable.studentId, id));
    if (existingById) {
      res.status(409).json({ error: "A student with this ID is already registered." });
      return;
    }

    const [existingByEmail] = await db.select().from(studentAccountsTable).where(eq(studentAccountsTable.email, email.trim().toLowerCase()));
    if (existingByEmail) {
      res.status(409).json({ error: "This email is already registered." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [account] = await db.insert(studentAccountsTable).values({
      studentId: id,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
    }).returning();

    const [existingProfile] = await db.select().from(studentProfilesTable).where(eq(studentProfilesTable.studentId, id));
    if (!existingProfile) {
      await db.insert(studentProfilesTable).values({
        studentId: id,
        fullName: name.trim(),
        email: email.trim().toLowerCase(),
        status: "active",
      });
    }

    res.status(201).json({ message: "Account created successfully.", studentId: account.studentId });
  } catch (err) {
    req.log.error(err, "Student registration failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { studentId, password } = req.body as { studentId: string; password: string };

    if (!studentId?.trim() || !password) {
      res.status(400).json({ error: "Student ID and password are required." });
      return;
    }

    const id = studentId.trim().toUpperCase();
    const [account] = await db.select().from(studentAccountsTable).where(eq(studentAccountsTable.studentId, id));

    if (!account) {
      res.status(401).json({ error: "No account found with this Student ID. Please register first." });
      return;
    }

    if (!account.isActive) {
      res.status(403).json({ error: "Your account has been suspended. Please contact support." });
      return;
    }

    const ok = await bcrypt.compare(password, account.passwordHash);
    if (!ok) {
      res.status(401).json({ error: "Incorrect password. Please try again." });
      return;
    }

    const token = jwt.sign({ studentId: account.studentId }, JWT_SECRET, { expiresIn: "30d" });

    res.json({
      token,
      student: {
        studentId: account.studentId,
        name: account.name,
        email: account.email,
      },
    });
  } catch (err) {
    req.log.error(err, "Student login failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/auth/me", studentAuth, async (req, res) => {
  try {
    const studentId = (req as Request & { studentId: string }).studentId;
    const [account] = await db.select().from(studentAccountsTable).where(eq(studentAccountsTable.studentId, studentId));
    if (!account) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    res.json({
      studentId: account.studentId,
      name: account.name,
      email: account.email,
    });
  } catch (err) {
    req.log.error(err, "Auth me failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
