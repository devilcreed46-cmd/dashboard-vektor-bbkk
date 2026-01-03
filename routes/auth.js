const express = require("express");
const router = express.Router();
const db = require("../config/database");

router.get("/login", (req, res) => {
    res.render("login", { error: null });
});

router.post("/login", async (req, res) => {
    const email = req.body.login_email;
    const password = req.body.login_pass;

    try {
        const [rows] = await db.query(
            "SELECT * FROM admin WHERE email = ?",
            [email]
        );

        if (rows.length === 0) {
            return res.render("login", { error: "Email tidak ditemukan" });
        }

        const admin = rows[0];

        if (password !== admin.password) {
            return res.render("login", { error: "Password salah" });
        }

        req.session.loggedIn = true;
        req.session.admin = admin;

        res.redirect("/dashboard");

    } catch (err) {
        console.log("LOGIN ERROR:", err);
        res.render("login", { error: "Terjadi kesalahan server" });
    }
});

router.get("/logout", (req, res) => {
    req.session.destroy(() => res.redirect("/login"));
});

module.exports = router;
