# FocusHub

A full-stack MERN monorepo project for task management and team collaboration.

## Features

- **React Frontend** (Vite + Tailwind CSS)
- **Express Backend** with MongoDB
- **JWT Authentication** (Login/Register)
- **Protected Routes** in frontend
- **Sidebar Layout** with pages:
  - Dashboard
  - Tasks
  - Chat
  - Standup

## Project Structure

```
focushub/
├── frontend/          # React + Vite + Tailwind
├── backend/           # Express + MongoDB
├── chat-server/       # Socket.io Chat Server
├── package.json       # Root package.json (monorepo)
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run install:all
   ```

3. Set up environment variables:
   - Copy `.env.example` to `.env` in `backend` and `chat-server` directories
   - Update the MongoDB connection string and JWT secret
   - (Optional) Add `OPENAI_API_KEY` to `backend/.env` for AI standup summaries (see `OPENAI_SETUP.md`)
   - (Optional) Create `frontend/.env` with:
     ```
     VITE_API_URL=http://localhost:5000/api
     VITE_SOCKET_URL=http://localhost:5001
     ```

4. Start the development servers:
   ```bash
   npm run dev
   ```

This will start frontend (http://localhost:5173), backend (http://localhost:5000), and chat-server (http://localhost:5001).

## Available Scripts

- `npm run dev` - Start frontend, backend, and chat-server in development mode
- `npm run dev:frontend` - Start only frontend
- `npm run dev:backend` - Start only backend
- `npm run dev:chat` - Start only chat-server
- `npm run build` - Build both frontend and backend
- `npm run install:all` - Install dependencies for all workspaces

## Tech Stack

### Frontend
- React 18
- Vite
- Tailwind CSS
- React Router
- Axios
- React Hook Form
- React Icons

### Backend
- Node.js
- Express.js
- MongoDB (Mongoose)
- JWT Authentication
- bcryptjs
- cors
- dotenv

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Tasks
- `GET /api/tasks` - Get all tasks (protected)
- `POST /api/tasks` - Create new task (protected)
- `PUT /api/tasks/:id` - Update task (protected)
- `DELETE /api/tasks/:id` - Delete task (protected)

## License

MIT 