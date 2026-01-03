const express = require('express');
require('dotenv').config();
const session = require('express-session');

const app = express();
const port = process.env.PORT || 3000;

// SESSION
app.use(session({
    secret: "supersecretkey",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));

// LOGIN CHECK
function requireLogin(req, res, next) {
    if (!req.session.loggedIn) {
        return res.redirect("/login");
    }
    next();
}

// VIEW ENGINE & STATIC FILES
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use('/scripts', express.static(__dirname + '/node_modules/chart.js/dist/'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ROUTES
const authRoutes = require('./routes/auth');      // LOGIN
const indexRoutes = require('./routes/index');    // DASHBOARD + /
const apiRoutes = require('./routes/api');
const inputRoutes = require('./routes/input');
const editRoutes = require('./routes/edit');
const uploadLarvaRoutes = require('./routes/upload_larva');

// REGISTER (URUTAN WAJIB BEGINI)

// 1️⃣ Login harus duluan
app.use('/', authRoutes);

// 2️⃣ Route utama + dashboard (DAPAT PROTEKSI)
app.use('/', requireLogin, indexRoutes);

// 3️⃣ Route input/edit/api (juga proteksi)
app.use('/input', requireLogin, inputRoutes);
app.use('/edit', requireLogin, editRoutes);
app.use('/api', requireLogin, apiRoutes);

// 4️⃣ Upload larva
app.use('/', requireLogin, uploadLarvaRoutes);

// RUN SERVER
app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
});
