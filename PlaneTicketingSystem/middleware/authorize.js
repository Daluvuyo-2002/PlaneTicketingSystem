//Imports
const Ticket = require('../models/Ticket');

exports.checkUserOwnership = async (req, res, next) => {
    try {
        const requesteduserId = req.params.id || req.params.userId;

        if (req.user.role === 'admin' || req.user._id.toString() === requesteduserId) {
            return next();
        }
        return res.status(403).json({ message: 'Access denied. You do not have permission to perform this action.' });
    } catch (error) {
        console.error('Error in checkUserOwnership middleware:', error);
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};

exports.checkTicketOwnership = async (req, res, next) => {
    try {
        const ticketId = req.params.id || req.params.ticketId;
        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }
        if (ticket.user.toString() === req.user._id.toString() || req.user.role === 'admin') {
            req.ticket = ticket; 
            return next();
        }
        return res.status(403).json({ message: 'Access denied. You do not have permission to perform this action.' });
    } catch (error) {
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
};