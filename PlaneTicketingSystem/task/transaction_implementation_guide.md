# Implementation Guide: Wrap createTicket in a Database Transaction

This guide explains how to convert multi-document write operations in the [apiControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/apiControllers.js) file into atomic database transactions using Mongoose sessions. 

---

## ⚙️ Step 1: Configure Replica Set in Local Test Database
MongoDB transactions **require** a replica set topology. Since the project uses `mongodb-memory-server` in [db.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/config/db.js), it must be configured to start as a replica set; otherwise, starting a transaction will throw the error: *`Transaction numbers are only allowed on a Replica Set member`*.

### Action: Update [db.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/config/db.js#L12)
Instruct the memory server to spin up a single-node replica set during development:

```javascript
// config/db.js (Line 12)
mongoServer = await MongoMemoryServer.create({
  replSet: { dbName: "planeTicketing" }
});
```

---

## 🔒 Step 2: Refactor `createTicket` to use Transactions
Rewrite `createTicket` in [apiControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/apiControllers.js#L221) to wrap seat allocation, wallet deduction, and ticket validation in a single session.

### Action: Refactor `createTicket` Controller
```javascript
// controllers/apiControllers.js
const mongoose = require('mongoose');

exports.createTicket = async (req, res) => {
    // 1. Initialize session
    const session = await mongoose.startSession();
    
    try {
        // 2. Start atomic transaction transaction
        session.startTransaction();

        const { userId, planeId, seatNumber, price } = req.body;
        const cost = Number(price);

        // 3. Perform queries passing the session context
        const plane = await Plane.findById(planeId).session(session);
        if (!plane) {
            throw new Error('Plane not found');
        }
        if (plane.availableSeats <= 0) {
            throw new Error('No available seats on this flight');
        }

        const user = await User.findById(userId).session(session);
        if (!user) {
            throw new Error('User not found');
        }
        if (user.balance < cost) {
            throw new Error('Insufficient balance');
        }

        // 4. Modify and save within the transaction
        user.balance -= cost;
        await user.save({ session });

        plane.availableSeats -= 1;
        await plane.save({ session });

        const ticket = new Ticket({ 
            user: userId, 
            plane: planeId, 
            seatNumber, 
            price: cost 
        });
        await ticket.save({ session });

        // 5. Commit the transaction
        await session.commitTransaction();
        res.status(201).json(ticket);
    } catch (error) {
        // 6. Rollback all writes if any error occurs
        await session.abortTransaction();
        res.status(400).json({ message: error.message });
    } finally {
        // 7. End session memory
        session.endSession();
    }
};
```

---

## 🔒 Step 3: Refactor `cancelTicket` to use Transactions
Similarly, cancelling a ticket involves deleting a ticket document, modifying plane seats, and refunding money back to the user. This must also run inside a transaction to prevent partial operations.

### Action: Refactor `cancelTicket` Controller
```javascript
// controllers/apiControllers.js
exports.cancelTicket = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        const ticket = await Ticket.findById(req.params.id).session(session);
        if (!ticket) {
            throw new Error('Ticket not found');
        }

        // Return seat back to flight inventory
        const plane = await Plane.findById(ticket.plane).session(session);
        if (plane) {
            plane.availableSeats += 1;
            await plane.save({ session });
        }

        // Refund 60% of cost to wallet
        const cost = ticket.price;
        const user = await User.findById(ticket.user).session(session);
        if (user) {
            user.balance += (cost * 0.6);
            await user.save({ session });
        }

        // Delete ticket
        await Ticket.findByIdAndDelete(req.params.id).session(session);

        await session.commitTransaction();
        res.status(200).json({ message: 'Ticket cancelled successfully' });
    } catch (error) {
        await session.abortTransaction();
        res.status(400).json({ message: error.message });
    } finally {
        session.endSession();
    }
};
```
---
## 💡 Key Architectural Takeaways
1. **Always Pass `{ session }`**: When querying or updating models inside a transaction, you *must* pass `{ session }` as options to Mongoose queries (e.g. `Plane.findById(...).session(session)` or `user.save({ session })`). Missing options will bypass transaction rollback logic.
2. **Handle Errors Safely**: The `finally` block executing `session.endSession()` is vital to prevent memory leak build-ups on the MongoDB connection pool.

Status: Complete
Work Done By: Daluvuyo Magagane
Date: 28/06/2026
Required Study: Sessions and Transactions
