# Implementation Guide: Authentication & Resource Ownership Check

This guide outlines how to implement JWT authentication and ownership checks to protect [User](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/models/User.js) and [Ticket](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/models/Ticket.js) endpoints. 

---

## 🛠️ Step 1: Extend User Schema
First, add password hashing and role attributes to the Mongoose schema inside [User.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/models/User.js) using `bcryptjs`.

```javascript
// models/User.js (Additions)
const bcrypt = require('bcryptjs');

// Add a role attribute to userSchema
userSchema.add({
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    }
});

// Auto-hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (err) {
        next(err);
    }
});

// Compare password helper method
userSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};
```

---

## 🛡️ Step 2: Write JWT Authentication Middleware
Create `middleware/auth.js` to extract and verify the bearer token, attaching the authenticated user model to the request object.

```javascript
// middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.authenticateJWT = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Authentication token missing or invalid' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
        
        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(401).json({ message: 'User account no longer exists' });
        }

        req.user = user; // Attach user database object to request
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
    }
};
```

---

## 🔒 Step 3: Write Resource Ownership Middleware
Create `middleware/authorize.js` to guard resource read/write operations by verifying that the requesting user owns the resource, or is an administrator.

```javascript
// middleware/authorize.js
const Ticket = require('../models/Ticket');

// Guard user profile routes
exports.checkUserOwnership = (req, res, next) => {
    const requestedUserId = req.params.id;
    
    // Ownership check: matches requester's ID or is an administrator
    if (req.user.id === requestedUserId || req.user.role === 'admin') {
        return next();
    }
    return res.status(403).json({ message: 'Forbidden: You do not have permission to access this resource' });
};

// Guard ticket resource routes
exports.checkTicketOwnership = async (req, res, next) => {
    try {
        const ticketId = req.params.id;
        const ticket = await Ticket.findById(ticketId);
        
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        // Ownership check: ticket belongs to user or requester is an administrator
        if (ticket.user.toString() === req.user.id || req.user.role === 'admin') {
            req.ticket = ticket; // Attach the loaded ticket to optimize controller calls
            return next();
        }
        return res.status(403).json({ message: 'Forbidden: You do not have permission to access this ticket' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
};
```

---

## 🚏 Step 4: Protect Routes Configuration
Apply the middlewares inside [apiRoutes.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/routes/apiRoutes.js) to secure endpoints.

```javascript
// routes/apiRoutes.js (Refactored imports & declarations)
const { authenticateJWT } = require('../middleware/auth');
const { checkUserOwnership, checkTicketOwnership } = require('../middleware/authorize');

// User Routes
router.get('/users/:id', authenticateJWT, checkUserOwnership, apiControllers.getUser);
router.put('/users/:id', authenticateJWT, checkUserOwnership, apiControllers.updateUser);
router.delete('/users/:id', authenticateJWT, checkUserOwnership, apiControllers.deleteUser);
router.get('/users/:id/tickets', authenticateJWT, checkUserOwnership, apiControllers.getUserTickets);

// Ticket Routes
router.get('/tickets/:id/user', authenticateJWT, checkTicketOwnership, apiControllers.getTicketUser);
router.get('/tickets/:id/seat-number', authenticateJWT, checkTicketOwnership, apiControllers.getTicketSeatNumber);
router.get('/tickets/:id/price', authenticateJWT, checkTicketOwnership, apiControllers.getTicketPrice);
router.delete('/tickets/:id', authenticateJWT, checkTicketOwnership, apiControllers.cancelTicket);
router.get('/tickets/:id', authenticateJWT, checkTicketOwnership, apiControllers.getTicketDetails);
router.post('/tickets/:id/upgrade', authenticateJWT, checkTicketOwnership, apiControllers.upgradeTicket);
```
*Note: Write operations like `router.post('/tickets')` should verify `req.body.userId === req.user.id` or requester role inside the controller.*


Status: Complete
Work Done By: Daluvuyo Magagane
Date: 23/06/2026
Required Study: JWT authentication and Middleware communication
