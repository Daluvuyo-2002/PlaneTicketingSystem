const mongoose = require('mongoose');

const planeSchema = new mongoose.Schema({
    flightNumber: {
        type: String,
        required: true,
        unique: true
    },
    airlineCompany: {
        type: String,
        required: true
    },
    planeModel: {
        type: String,
        required: true
    },
    totalSeats: {
        type: Number,
        required: true
    },
    availableSeats: {
        type: Number,
        required: true
    },
    departureTime: {
        type: Date,
        required: true
    },
    arrivalTime: {
        type: Date,
        required: true
    },
    departureAirport: {
        type: String,
        required: true
    },
    departureCode: {
        type: String,
        required: true
    },
    departureCoordinates: {
        lat: { type: Number, required: true },
        lon: { type: Number, required: true }
    },
    arrivalAirport: {
        type: String,
        required: true
    },
    arrivalCode: {
        type: String,
        required: true
    },
    arrivalCoordinates: {
        lat: { type: Number, required: true },
        lon: { type: Number, required: true }
    },
    price: {
        type: Number,
        required: true
    }
});

module.exports = mongoose.model('Plane', planeSchema);