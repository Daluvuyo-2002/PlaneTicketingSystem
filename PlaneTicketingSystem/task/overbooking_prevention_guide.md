# Implementation Guide: Atomic Guard Against Seat Overbooking

This guide explains how to prevent double-booking or negative seat counts due to concurrent request race conditions in [apiControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/apiControllers.js).

---b

## ⚡ The Concurrency Problem: Read-Modify-Write
Even within a database transaction, a classic read-modify-write pattern is susceptible to race conditions. 

### What happens under high load:
1. **User A** and **User B** click "Confirm Purchase" at the same millisecond for the last available seat on a flight (`availableSeats = 1`).
2. **Request A** reads the plane: `availableSeats` is `1`.
3. **Request B** reads the plane: `availableSeats` is `1`.
4. Both requests pass the validation `availableSeats <= 0`.
5. **Request A** decrements the seat count and saves (`availableSeats` becomes `0`).
6. **Request B** decrements the seat count and saves (depending on implementation, `availableSeats` either remains `0` resulting in an unpaid extra ticket, or decrements to `-1`).
7. **Both bookings succeed**, leading to **overbooking**.

---

## 🛡️ The Solution: Atomic Query Constraints
To resolve this, we leverage MongoDB's atomic update engine. We combine the **existence check** and the **write decrement** into a single query using `findOneAndUpdate` with a query filter constraint.

Instead of reading the document first, we tell MongoDB: *"Find this plane, but ONLY if its available seats count is greater than zero. If it matches, decrement the count by one in a single atomic step."*

Because MongoDB updates documents atomically at the thread/document lock level, if two requests hit concurrently, only one will find the document matching `availableSeats: { $gt: 0 }`. The second query will find no match, fail to update, and return `null`, which we intercept to trigger a safe rollback.

---

## 🛠️ Step-by-Step Refactoring: [apiControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/apiControllers.js)

Refactor the seat-decrement logic in `createTicket` as follows:

```javascript
// controllers/apiControllers.js
const Plane = require('../models/Plane');

exports.createTicket = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        const { userId, planeId, seatNumber, price } = req.body;
        const cost = Number(price);

        // 1. Verify User Balance
        const user = await User.findById(userId).session(session);
        if (!user) {
            throw new Error('User not found');
        }
        if (user.balance < cost) {
            throw new Error('Insufficient balance');
        }

        // 2. Atomic find and decrement with availableSeats filter
        const updatedPlane = await Plane.findOneAndUpdate(
            { 
                _id: planeId, 
                availableSeats: { $gt: 0 } // Query constraint: seats must be available!
            },
            { 
                $inc: { availableSeats: -1 } // Atomic increment decrement (-1)
            },
            { 
                new: true,           // Return the updated document
                session: session     // Maintain transaction session context
            }
        );

        // If updatedPlane is null, either the plane doesn't exist, OR availableSeats was 0
        if (!updatedPlane) {
            throw new Error('No available seats remaining on this flight');
        }

        // 3. Deduct User Balance
        user.balance -= cost;
        await user.save({ session });

        // 4. Create and Save Ticket
        const ticket = new Ticket({ 
            user: userId, 
            plane: planeId, 
            seatNumber, 
            price: cost 
        });
        await ticket.save({ session });

        await session.commitTransaction();
        res.status(201).json(ticket);
    } catch (error) {
        await session.abortTransaction();
        res.status(400).json({ message: error.message });
    } finally {
        session.endSession();
    }
};
```

---

## 💡 Benefits of this Pattern
* **Deterministic Concurrency Control**: No matter how many thousands of concurrent requests attempt to book the last seat, MongoDB guarantees that `availableSeats` will never drop below `0`.
* **Zero Transaction Overhead**: This locks only the targeted document at update time, maintaining high query throughput compared to manual distributed locks.


Status: Complete
Work Done By: Daluvuyo Magagane
Date: 27/06/2026