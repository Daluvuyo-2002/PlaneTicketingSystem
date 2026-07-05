require('dotenv').config();
console.log("SERVER BOOT: AVIATIONSTACK_ACCESS_KEY =", process.env.AVIATIONSTACK_ACCESS_KEY ? "FOUND (length " + process.env.AVIATIONSTACK_ACCESS_KEY.length + ")" : "NOT FOUND");
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const mongoose = require('mongoose');
const pageRoutes = require('./routes/pageRoutes');
const apiRoutes = require('./routes/apiRoutes');
const path = require('path');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger');
const connectDB = require('./config/db');

const app = express();
const PORT = process.env.PORT || 2015;

// Connect to MongoDB
connectDB();

// Middleware
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`[API LOG] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
    });
    next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));
app.use(expressLayouts);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.use('/', pageRoutes);
app.use('/api', apiRoutes);

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});