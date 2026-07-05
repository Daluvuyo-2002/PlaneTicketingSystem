const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    plane: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Plane',
        required: true
    },
    seatNumber: {
        type: String,
        required: true
    },
    seatClass: {
        type: String,
        enum: ['Economy', 'Business', 'First Class', 'First'],
        default: 'Economy'
    },
    price: {
        type: Number,
        required: true
    }
});

module.exports = mongoose.model('Ticket', ticketSchema);