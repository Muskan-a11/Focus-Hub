const jwt = require('jsonwebtoken');
const axios = require('axios');

// Verify JWT token
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    console.error('JWT verification error:', error.message);
    return null;
  }
};

// Socket.io authentication middleware
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return next(new Error('Authentication error: Invalid token'));
    }

    // Verify user with main API server
    try {
      const response = await axios.get(`${process.env.MAIN_API_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        timeout: 5000 // Add timeout to prevent hanging
      });

      if (response.status === 200 && response.data && response.data.data) {
        socket.user = response.data.data;
        socket.userId = response.data.data._id;
        next();
      } else {
        next(new Error('Authentication error: User verification failed'));
      }
    } catch (error) {
      console.error('User verification error:', error.message);
      // Try to verify locally if main server is unavailable
      try {
        const decoded = verifyToken(token);
        if (decoded && decoded.id) {
          // Basic user object with minimal info
          socket.user = { _id: decoded.id, name: 'User' };
          socket.userId = decoded.id;
          console.log('Using fallback authentication');
          next();
          return;
        }
      } catch (err) {
        console.error('Fallback authentication failed:', err.message);
      }
      next(new Error('Authentication error: User verification failed'));
    }
  } catch (error) {
    console.error('Socket authentication error:', error.message);
    next(new Error('Authentication error: ' + error.message));
  }
};

// Express authentication middleware
const authenticateRequest = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }

    // Verify user with main API server
    try {
      const response = await axios.get(`${process.env.MAIN_API_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        timeout: 5000 // Add timeout to prevent hanging
      });

      if (response.status === 200 && response.data && response.data.data) {
        req.user = response.data.data;
        next();
      } else {
        res.status(401).json({ message: 'User verification failed' });
      }
    } catch (error) {
      console.error('User verification error:', error.message);
      
      // Try to verify locally if main server is unavailable
      try {
        if (decoded && decoded.id) {
          // Basic user object with minimal info
          req.user = { _id: decoded.id, name: 'User' };
          console.log('Using fallback authentication for request');
          next();
          return;
        }
      } catch (err) {
        console.error('Fallback authentication failed:', err.message);
      }
      
      res.status(401).json({ message: 'User verification failed' });
    }
  } catch (error) {
    console.error('Request authentication error:', error.message);
    res.status(401).json({ message: 'Authentication error' });
  }
};

module.exports = {
  authenticateSocket,
  authenticateRequest
};