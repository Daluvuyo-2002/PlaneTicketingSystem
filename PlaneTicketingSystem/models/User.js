const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');

const userSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    age: {
        type: Number,
        required: true
    },
    orderedAt: {
        type: Date,
        default: Date.now
    },
    ticketNumber: {
        type: String,
        required: true,
        unique: true
    },
    balance: {
        type: Number,
        required: true,
        default: 0
    }
});

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        return next();
    }
    try {
        const salt = await bcryptjs.genSalt(10);
        this.password = await bcryptjs.hash(this.password, salt);
        console.log('Password hashed successfully for user:', this.email);
        //return next();H
    } catch (error) {

        // Debugging: Log the error if password hashing fails
        console.error('Error hashing password:', error);
        next(error);
    }
});

userSchema.methods.comparePassword = async function (enteredPassword) {

    // Debugging: Log the entered password and the hashed password
    console.log('Comparing passwords:', enteredPassword, this.password);
    return await bcryptjs.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);