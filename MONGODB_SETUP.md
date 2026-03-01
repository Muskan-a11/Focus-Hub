# MongoDB Setup Guide for Focus Hub

## Option 1: MongoDB Community Server (Local Installation)

### Step 1: Install MongoDB Community Server

1. Download MongoDB Community Server from: https://www.mongodb.com/try/download/community
2. Choose Windows version and install the MSI installer
3. During installation:
   - Choose "Complete" installation
   - Choose "Install MongoDB as a Service"
   - Choose "Run service as Network Service user"
   - Install MongoDB Compass (GUI tool) - optional but recommended

### Step 2: Verify MongoDB is Running

Open PowerShell or Command Prompt and check if MongoDB service is running:

```powershell
# Check MongoDB service status
Get-Service MongoDB

# If not running, start it:
Start-Service MongoDB
```

### Step 3: Test MongoDB Connection

```powershell
# Connect to MongoDB shell
mongosh

# Or if mongosh is not available:
mongo
```

You should see MongoDB shell prompt.

### Step 4: Configure Your Backend

Make sure your `backend/.env` file has:

```env
MONGODB_URI=mongodb://localhost:27017/focushub
```

## Option 2: MongoDB Atlas (Cloud - Recommended for Easy Setup)

### Step 1: Create MongoDB Atlas Account

1. Go to https://www.mongodb.com/cloud/atlas
2. Sign up for a free account
3. Create a free cluster (M0 Sandbox)

### Step 2: Get Connection String

1. Click "Connect" on your cluster
2. Choose "Connect your application"
3. Copy the connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)
4. Replace `<password>` with your database password
5. Add database name: `/focushub`

### Step 3: Configure Network Access

1. In Atlas dashboard, go to "Network Access"
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (for development) or add your IP

### Step 4: Update Your Backend .env

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/focushub?retryWrites=true&w=majority
```

## Option 3: Docker (If you have Docker installed)

### Step 1: Run MongoDB in Docker

```powershell
docker run -d -p 27017:27017 --name mongodb -e MONGO_INITDB_DATABASE=focushub mongo:latest
```

### Step 2: Verify it's running

```powershell
docker ps
```

### Step 3: Configure Your Backend .env

```env
MONGODB_URI=mongodb://localhost:27017/focushub
```

## Option 4: Manual MongoDB Service Start (Windows)

If MongoDB is installed but not running as a service:

```powershell
# Navigate to MongoDB bin directory (usually):
cd "C:\Program Files\MongoDB\Server\7.0\bin"

# Start MongoDB server
.\mongod.exe --dbpath "C:\data\db"
```

**Note:** Make sure `C:\data\db` directory exists, or create it first:
```powershell
mkdir C:\data\db
```

## Quick Start Commands

### Check if MongoDB is running:
```powershell
# Check service status
Get-Service MongoDB

# Or check if port 27017 is in use
netstat -ano | findstr :27017
```

### Start MongoDB Service:
```powershell
Start-Service MongoDB
```

### Stop MongoDB Service:
```powershell
Stop-Service MongoDB
```

### Restart MongoDB Service:
```powershell
Restart-Service MongoDB
```

## Verify MongoDB Connection from Node.js

Once MongoDB is running, start your backend:

```powershell
cd backend
npm start
```

You should see:
```
MongoDB Connected: localhost:27017
Server running on port 5000
```

## Troubleshooting

### MongoDB Service Won't Start
1. Check if port 27017 is already in use:
   ```powershell
   netstat -ano | findstr :27017
   ```
2. Check MongoDB logs (usually in `C:\Program Files\MongoDB\Server\7.0\log\mongod.log`)
3. Make sure you have admin rights to start services

### Connection Refused Error
- Make sure MongoDB service is running
- Check if firewall is blocking port 27017
- Verify MONGODB_URI in your .env file is correct

### Authentication Error
- If using MongoDB Atlas, make sure:
  - Username and password in connection string are correct
  - Network Access allows your IP address
  - Database user has proper permissions

## Recommended: MongoDB Compass (GUI Tool)

Download MongoDB Compass for a visual interface:
https://www.mongodb.com/try/download/compass

This allows you to:
- View databases and collections
- Query data visually
- Manage indexes
- Monitor performance

