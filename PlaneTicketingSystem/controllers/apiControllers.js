//Importing Models
const User = require('../models/User');
const Plane = require('../models/Plane');
const Ticket = require('../models/Ticket');
const flightService = require('../config/flightService');
const { default: mongoose } = require('mongoose');
const jwt = require('jsonwebtoken');

//User Api Controllers --------------------------------------------------------------------------------------------
exports.createUser = async (req, res) => {
    try {
        const { name, email, password, age } = req.body;
        const ticketNumber = "TK-" + Math.floor(Math.random() * 1000000);
        const user = new User({ name, email, password, age, ticketNumber, balance: 1000.00 });
        await user.save();
        
        // Generate JWT token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '1d' });
        res.status(201).json({ user, token });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }
        
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }
        
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '1d' });
        res.status(200).json({ user, token });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json(user);
    } catch (error) {
        res.status(404).json({ message: 'User not found' });
    }
};

exports.getUserBalance = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json({ balance: user.balance });
    } catch (error) {
        res.status(404).json({ message: 'User not found' });
    }
};

exports.updateUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.status(200).json(user);
    } catch (error) {
        res.status(400).json({ message: 'Failed to update user' });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
        res.status(404).json({ message: 'User not found' });
    }
};

exports.getOrCreateDefaultUser = async (req, res) => {
    try {
        let user = await User.findOne();
        if (!user) {
            const ticketNumber = "TK-" + Math.floor(Math.random() * 1000000);
            user = new User({
                name: "John Doe",
                email: "john.doe@example.com",
                password: "password123",
                age: 30,
                ticketNumber: ticketNumber,
                balance: 1000.00
            });
            await user.save();
        }
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

//Plane Api Controllers --------------------------------------------------------------------------------------------

exports.getPlaneDepartureLocation = async (req, res) => {
    try {
        const plane = await Plane.findById(req.params.id);
        res.status(200).json({ departureAirport: plane.departureAirport });
    } catch (error) {
        res.status(404).json({ message: 'Plane not found' });
    }
};

exports.getPlaneArrivalLocation = async (req, res) => {
    try {
        const plane = await Plane.findById(req.params.id);
        res.status(200).json({ arrivalAirport: plane.arrivalAirport });
    } catch (error) {
        res.status(404).json({ message: 'Plane not found' });
    }
};

exports.getPlaneDepartureTime = async (req, res) => {
    try {
        const plane = await Plane.findById(req.params.id);
        res.status(200).json({ departureTime: plane.departureTime });
    } catch (error) {
        res.status(404).json({ message: 'Plane not found' });
    }
};

exports.getPlaneArrivalTime = async (req, res) => {
    try {
        const plane = await Plane.findById(req.params.id);
        res.status(200).json({ arrivalTime: plane.arrivalTime });
    } catch (error) {
        res.status(404).json({ message: 'Plane not found' });
    }
};

exports.getPlaneFlightNumber = async (req, res) => {
    try {
        const plane = await Plane.findById(req.params.id);
        res.status(200).json({ flightNumber: plane.flightNumber });
    } catch (error) {
        res.status(404).json({ message: 'Plane not found' });
    }
};

exports.getPlaneDetails = async (req, res) => {
    try {
        const plane = await Plane.findById(req.params.id);
        if (!plane) return res.status(404).json({ message: 'Plane not found' });
        res.status(200).json(plane);
    } catch (error) {
        res.status(404).json({ message: 'Plane not found' });
    }
};

exports.getAllPlanes = async (req, res) => {
    try {
        const { origin, destination, date, refresh } = req.query;
        const forceRefresh = refresh === 'true';

        // Clear out any legacy planes that don't have airport codes to avoid validation errors
        await Plane.deleteMany({ departureCode: { $exists: false } });

        // Fetch flights from flight service (handles live Amadeus search or mocks)
        const flights = await flightService.searchFlights(origin, destination, date, forceRefresh);

        // Delete cached flights from the database that are NOT currently booked by any user
        // to prevent duplicate accumulation when caching is enabled.
        const bookedPlanes = await Ticket.distinct('plane');
        await Plane.deleteMany({ _id: { $nin: bookedPlanes } });

        // Upsert flights into local MongoDB to ensure they are referenceable by tickets
        const savedPlanes = [];
        for (const f of flights) {
            let plane = await Plane.findOne({ flightNumber: f.flightNumber });
            if (!plane) {
                plane = new Plane(f);
                await plane.save();
            } else {
                plane.departureTime = f.departureTime;
                plane.arrivalTime = f.arrivalTime;
                plane.price = f.price;
                await plane.save();
            }
            savedPlanes.push(plane);
        }

        // Print the loaded flight data in a clean, organized table format in the terminal
        console.log("\n========================= ACTIVE FLIGHTS NETWORK =========================");
        console.table(savedPlanes.slice(0, 50).map(p => ({
            "Flight #": p.flightNumber,
            "Airline": p.airlineCompany.substring(0, 22),
            "Aircraft": p.planeModel,
            "Route": `${p.departureCode} ➔ ${p.arrivalCode}`,
            "Price": `$${p.price}`,
            "Seats": `${p.availableSeats}/${p.totalSeats}`
        })));
        if (savedPlanes.length > 50) {
            console.log(`... and ${savedPlanes.length - 50} more flights ...`);
        }
        console.log(`Total active flights: ${savedPlanes.length}`);
        console.log("========================================================================\n");

        res.status(200).json(savedPlanes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

//Ticket Api Controllers --------------------------------------------------------------------------------------------

exports.getTicketDetails = async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id).populate('user').populate('plane');
        res.status(200).json(ticket);
    } catch (error) {
        res.status(404).json({ message: 'Ticket not found' });
    }
};

exports.getTicketPrice = async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        res.status(200).json({ price: ticket.price });
    } catch (error) {
        res.status(404).json({ message: 'Ticket not found' });
    }
};

exports.getTicketSeatNumber = async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        res.status(200).json({ seatNumber: ticket.seatNumber });
    } catch (error) {
        res.status(404).json({ message: 'Ticket not found' });
    }
};

exports.getTicketUser = async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id).populate('user');
        res.status(200).json({ user: ticket.user });
    } catch (error) {
        res.status(404).json({ message: 'Ticket not found' });
    }
};

exports.getUserTickets = async (req, res) => {
    try {
        const tickets = await Ticket.find({ user: req.params.id }).populate('plane');
        res.status(200).json(tickets);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

//Create Ticket (Refactored) - Daluvuyo
exports.createTicket = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        session.startTransaction();
        const { userId, planeId, seatNumber, price } = req.body;
        const cost = Number(price);

        //User Balance Verification
        const user = await User.findById(userId).session(session);
        if (!user) {
            throw new Error('User not Found')
        }
        if (user.balance < cost) {
            throw new Error('Insufficient Balance');
        }

        //Atomic decrement
        const updatedPlane = await Plane.findOneAndUpdate(
            {
                _id: planeId,
                availableSeats: { $gt: 0 }
            },
            {
                $inc: { availableSeats: -1 }
            },
            {
                new: true,
                session: session
            }
        )

        //Check Plane Existance
        if (!updatedPlane || plane.availableSeats <= 0) {
            throw new Error('No available seats remaining on this flight');
        }

        //Deduct User Balance
        user.balance -= cost;
        await user.save({ session });

        //Create and Save Ticket
        const ticket = new Ticket({
            user: userId,
            plane: planeId,
            seatNumber,
            price: cost
        });
        await ticket.save({ session });

        await session.commitTransaction();
        res.status(201).json(ticket);
    }
    catch (error) {
        await session.abortTransaction();
        res.status(400).json({ message: error.message });
    }
    finally {
        session.endSession();
    }
};

exports.cancelTicket = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        const ticket = await Ticket.findByIdAndDelete(req.params.id).session(session);

        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        const plane = await Plane.findById(ticket.plane).session(session);
        if (plane) {
            plane.availableSeats += 1;
            await plane.save({ session });
        }

        //Refund 60% of cost to wallet
        const cost = ticket.price;
        const user = await User.findById(ticket.user).session(session);
        if (user) {
            user.balance += (cost * 0.6);
            await user.save({ session });
        }

        //Remove Ticket
        await Ticket.findByIdAndDelete(req.params.id).session(session);

        await session.commitTransaction();

        res.status(200).json({ message: 'Ticket cancelled successfully' });

    } catch (error) {
        res.status(400).json({ message: error.message });
    }
    finally {
        session.endSession();
    }
};

exports.upgradeTicket = async (req, res) => {
    try {
        const { seatClass, upgradeCost } = req.body;
        const ticket = await Ticket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }
        const user = await User.findById(ticket.user);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const cost = Number(upgradeCost);
        if (user.balance < cost) {
            return res.status(400).json({ message: 'Insufficient balance' });
        }

        user.balance -= cost;
        await user.save();

        ticket.seatClass = seatClass;
        ticket.price += cost;

        // Generate a premium seat number
        const randomRow = seatClass === 'First' || seatClass === 'First Class' ? '1' : String(Math.floor(Math.random() * 4) + 2);
        const randomLetter = ['A', 'B', 'D', 'F'][Math.floor(Math.random() * 4)];
        ticket.seatNumber = randomRow + randomLetter;

        await ticket.save();

        res.status(200).json({
            message: `Upgraded to ${seatClass} successfully!`,
            ticket,
            balance: user.balance
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

