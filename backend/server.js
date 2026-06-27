require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const ownerRoutes = require('./routes/owner');
const appointmentRoutes = require('./routes/appointments');
const chatRoutes = require('./routes/chat');
const adminRoutes = require('./routes/admin');
const verificationRoutes = require('./routes/verification');
const reviewsRoutes = require('./routes/reviews');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increased limit for base64 images

const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/reviews', reviewsRoutes);

app.get('/', (req, res) => {
  res.send('House Rent Management System API');
});

const http = require('http');
const socketService = require('./services/socketService');

const server = http.createServer(app);
socketService.init(server);

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
