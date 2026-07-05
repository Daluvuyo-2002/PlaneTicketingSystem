//Imports
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.authenticateJWT = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if(!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Authentication token missing or invalid' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');

        const user = await User.findById(decoded.id);
        if(!user){
            return res.status(401).json({ message: 'User not found or no longer exists' });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('Error in authenticateJWT middleware:', error);
        return res.status(401).json({ message: 'Authentication failed', error: error.message });
    }
    finally {
        // Debugging: Log the request method and URL for every request
        console.log(`Request Method: ${req.method}, Request URL: ${req.originalUrl}`);
    }
};
