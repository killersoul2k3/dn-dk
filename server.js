const express = require("express");
const path = require("path");
const fs = require("fs/promises");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = process.env.PORT || 5500;
const DATA_PATH = path.join(__dirname, "data", "users.json");

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname)));

const safeUser = (user) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  phone: user.phone,
  createdAt: user.createdAt,
});

async function readDb() {
  try {
    const file = await fs.readFile(DATA_PATH, "utf8");
    return JSON.parse(file);
  } catch (error) {
    console.error("[DB] Read error:", error);
    throw new Error("Không thể đọc dữ liệu người dùng.");
  }
}

async function writeDb(data) {
  try {
    await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (error) {
    console.error("[DB] Write error:", error);
    throw new Error("Không thể lưu dữ liệu người dùng.");
  }
}

app.post("/api/register", async (req, res) => {
  const { username, email, password, phone } = req.body;
  if (!username || !email || !password || !phone) {
    return res.status(400).json({ success: false, message: "Thiếu thông tin bắt buộc." });
  }

  try {
    const db = await readDb();
    const emailExists = db.users.some((user) => user.email.toLowerCase() === email.toLowerCase());
    const usernameExists = db.users.some(
      (user) => user.username.toLowerCase() === username.toLowerCase()
    );

    if (emailExists) {
      return res.status(409).json({ success: false, message: "Email đã tồn tại." });
    }

    if (usernameExists) {
      return res.status(409).json({ success: false, message: "Tên đăng nhập đã tồn tại." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: uuidv4(),
      username,
      email,
      phone,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    await writeDb(db);

    return res.status(201).json({
      success: true,
      message: "Đăng ký thành công. Vui lòng đăng nhập.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Lỗi hệ thống khi đăng ký." });
  }
});

app.post("/api/login", async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    return res.status(400).json({ success: false, message: "Vui lòng nhập đủ thông tin." });
  }

  try {
    const db = await readDb();
    const user = db.users.find(
      (item) =>
        item.email.toLowerCase() === identifier.toLowerCase() ||
        item.username.toLowerCase() === identifier.toLowerCase()
    );

    if (!user) {
      return res.status(401).json({ success: false, message: "Không tìm thấy tài khoản." });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ success: false, message: "Mật khẩu không chính xác." });
    }

    return res.json({
      success: true,
      message: "Đăng nhập thành công.",
      redirect: "/user-home.html",
      user: safeUser(user),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Lỗi hệ thống khi đăng nhập." });
  }
});

app.post("/api/admin/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Vui lòng nhập đủ thông tin." });
  }

  try {
    const db = await readDb();
    const admin = db.admins.find((item) => item.email.toLowerCase() === email.toLowerCase());

    if (!admin) {
      return res.status(401).json({ success: false, message: "Tài khoản không hợp lệ." });
    }

    const isValid = await bcrypt.compare(password, admin.password);

    if (!isValid) {
      return res.status(401).json({ success: false, message: "Mật khẩu không chính xác." });
    }

    return res.json({
      success: true,
      message: "Đăng nhập admin thành công.",
      redirect: "/admin-dashboard.html",
      admin: { id: admin.id, email: admin.email, name: admin.name },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Lỗi hệ thống khi đăng nhập admin." });
  }
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error("[Server] Unexpected error:", err);
  res.status(500).json({ success: false, message: "Đã xảy ra lỗi bất ngờ." });
});

app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});

