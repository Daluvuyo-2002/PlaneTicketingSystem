//Importing required modules
const express = require('express');
const router = express.Router();
const apiControllers = require('../controllers/apiControllers');
const { authenticateJWT } = require('../middleware/auth');
const { checkUserOwnership, checkTicketOwnership } = require('../middleware/authorize');

//User Routes
router.get('/users/default', apiControllers.getOrCreateDefaultUser);
router.post('/users', apiControllers.createUser);
router.post('/users/login', apiControllers.loginUser);
router.get('/users/:id', authenticateJWT, checkUserOwnership, apiControllers.getUser);
router.put('/users/:id', authenticateJWT, checkUserOwnership, apiControllers.updateUser);
router.delete('/users/:id', authenticateJWT, checkUserOwnership, apiControllers.deleteUser);
router.get('/users/:id/balance', authenticateJWT, checkUserOwnership, apiControllers.getUserBalance);
router.get('/users/:id/tickets', authenticateJWT, checkUserOwnership, apiControllers.getUserTickets);

//Ticket Routes
router.get('/tickets/:id/user', authenticateJWT, checkTicketOwnership, apiControllers.getTicketUser);
router.post('/tickets', authenticateJWT, apiControllers.createTicket);
router.get('/tickets/:id/seat-number', authenticateJWT, checkTicketOwnership, apiControllers.getTicketSeatNumber);
router.get('/tickets/:id/price', authenticateJWT, checkTicketOwnership, apiControllers.getTicketPrice);
router.delete('/tickets/:id', authenticateJWT, checkTicketOwnership, apiControllers.cancelTicket);
router.get('/tickets/:id', authenticateJWT, checkTicketOwnership, apiControllers.getTicketDetails);
router.post('/tickets/:id/upgrade', authenticateJWT, checkTicketOwnership, apiControllers.upgradeTicket);

//Plane Routes
router.get('/planes', apiControllers.getAllPlanes);
router.get('/planes/:id', apiControllers.getPlaneDetails);
router.get('/planes/:id/departure-location', apiControllers.getPlaneDepartureLocation);
router.get('/planes/:id/arrival-location', apiControllers.getPlaneArrivalLocation);
router.get('/planes/:id/departure-time', apiControllers.getPlaneDepartureTime);
router.get('/planes/:id/arrival-time', apiControllers.getPlaneArrivalTime);
router.get('/planes/:id/flight-number', apiControllers.getPlaneFlightNumber);

module.exports = router;
