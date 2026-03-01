# FocusHub Chat Server

A real-time chat server built with Node.js, Socket.io, and MongoDB for the FocusHub application.

## Features

- **Real-time messaging** using Socket.io
- **JWT authentication** with user verification
- **Room-based chat** with team support
- **Message persistence** in MongoDB
- **Online user tracking**
- **Typing indicators**
- **Message history**

## Prerequisites

- Node.js (v14 or higher)
- MongoDB
- Main FocusHub API server running

## Installation

1. **Install dependencies:**
   ```bash
   cd chat-server
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   PORT=5001
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/focushub-chat
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRE=7d
   CORS_ORIGIN=http://localhost:5173
   MAIN_API_URL=http://localhost:5000
   ```

3. **Start the server:**
   ```bash
   npm run dev
   ```

## API Endpoints

### REST API

#### AuthenticaNote: You will need to ensure `GEMINI_API_KEY` is set in your `chat-server/.env` for the AI summarization to work. You can get a free key from [Google AI Studio](https://aistudio.google.com/).: `Bearer <token>`

#### Get User's Rooms
```
GET /api/chat/rooms
```
Returns all rooms where the user is a member.

#### Get Room Messages
```
GET /api/chat/rooms/:roomId/messages?limit=50&skip=0
```
Returns messages for a specific room with pagination.

#### Create/Join Room
```
POST /api/chat/rooms
Body: { roomId, name, description }
```
Creates a new room or joins existing room.

#### Get Online Users in Room
```
GET /api/chat/rooms/:roomId/online-users
```
Returns list of online users in a specific room.

#### Get User Status
```
GET /api/chat/users/:userId/status
```
Returns online status of a specific user.

### Socket.io Events

#### Client to Server

- `join-rooms` - Join all user's rooms
- `join-room` - Join specific room
- `leave-room` - Leave specific room
- `send-message` - Send message to room
- `typing` - Start typing indicator
- `stop-typing` - Stop typing indicator
- `get-online-users` - Get online users in room

#### Server to Client

- `user-joined` - User joined room
- `user-left` - User left room
- `new-message` - New message received
- `user-typing` - User started typing
- `user-stop-typing` - User stopped typing

## Database Models

### Message
```javascript
{
  room: String,           // Room ID
  user: {
    id: String,          // User ID
    name: String,        // User name
    avatar: String       // User avatar URL
  },
  content: String,       // Message content
  messageType: String,   // 'text', 'image', 'file'
  attachments: Array,    // File attachments
  isEdited: Boolean,     // Edit status
  editedAt: Date         // Edit timestamp
}
```

### Room
```javascript
{
  roomId: String,        // Unique room identifier
  name: String,          // Room name
  description: String,   // Room description
  members: [{
    userId: String,      // Member user ID
    name: String,        // Member name
    avatar: String,      // Member avatar
    role: String,        // 'admin' or 'member'
    joinedAt: Date       // Join timestamp
  }],
  isActive: Boolean,     // Room status
  lastMessage: {         // Last message info
    content: String,
    timestamp: Date,
    userId: String
  }
}
```

## Socket.io Connection

### Authentication
Connect with JWT token:
```javascript
const socket = io('http://localhost:5001', {
  auth: {
    token: 'your-jwt-token'
  }
});
```

### Example Usage

```javascript
// Connect to chat server
const socket = io('http://localhost:5001', {
  auth: { token: localStorage.getItem('token') }
});

// Join rooms
socket.emit('join-rooms', (response) => {
  console.log('Joined rooms:', response);
});

// Join specific room
socket.emit('join-room', 'team-123', (response) => {
  console.log('Joined room:', response);
});

// Send message
socket.emit('send-message', {
  roomId: 'team-123',
  content: 'Hello team!',
  messageType: 'text'
}, (response) => {
  console.log('Message sent:', response);
});

// Listen for new messages
socket.on('new-message', (message) => {
  console.log('New message:', message);
});

// Listen for user events
socket.on('user-joined', (user) => {
  console.log('User joined:', user);
});

socket.on('user-left', (user) => {
  console.log('User left:', user);
});
```

## Security Features

- **JWT Authentication** - All connections require valid JWT token
- **User Verification** - Verifies user with main API server
- **Room Membership** - Users can only access rooms they're members of
- **Input Validation** - Message content and room data validation
- **CORS Protection** - Configured CORS for frontend access

## Error Handling

The server includes comprehensive error handling:
- Authentication errors
- Database connection errors
- Socket.io connection errors
- Message validation errors

## Development

### Scripts
- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server

### Logging
Server logs include:
- User connections/disconnections
- Room joins/leaves
- Message sends
- Error details

## Integration with Main App

The chat server integrates with the main FocusHub application:
- Uses same JWT tokens for authentication
- Verifies users against main API server
- Shares user data structure
- Compatible with existing user management

## Production Deployment

1. Set `NODE_ENV=production`
2. Configure production MongoDB URI
3. Set secure JWT secret
4. Configure CORS for production domain
5. Set up reverse proxy (nginx) if needed
6. Use PM2 or similar for process management 