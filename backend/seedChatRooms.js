const mongoose = require('mongoose');
const Room = require('./models/Room');
const User = require('./models/User');
require('dotenv').config();

const seedChatRooms = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Get all users
    const users = await User.find();
    if (users.length === 0) {
      console.log('No users found. Please create users first.');
      process.exit(1);
    }

    const firstUser = users[0];

    // Check if rooms already exist
    const existingRooms = await Room.find();
    if (existingRooms.length > 0) {
      console.log('Chat rooms already exist. Skipping seed.');
      process.exit(0);
    }

    // Create default rooms with team structure
    const defaultRooms = [
      {
        name: 'General',
        description: 'General discussion room for all team members',
        createdBy: firstUser._id,
        members: [{
          user: firstUser._id,
          role: 'admin',
          joinedAt: new Date()
        }],
        isPrivate: false
      },
      {
        name: 'Development',
        description: 'Development team discussions and technical topics',
        createdBy: firstUser._id,
        members: [{
          user: firstUser._id,
          role: 'admin',
          joinedAt: new Date()
        }],
        isPrivate: false
      },
      {
        name: 'Design',
        description: 'Design team discussions and creative topics',
        createdBy: firstUser._id,
        members: [{
          user: firstUser._id,
          role: 'admin',
          joinedAt: new Date()
        }],
        isPrivate: false
      },
      {
        name: 'Project Updates',
        description: 'Project status updates and progress reports',
        createdBy: firstUser._id,
        members: [{
          user: firstUser._id,
          role: 'admin',
          joinedAt: new Date()
        }],
        isPrivate: false
      }
    ];

    // Add other users to General room
    if (users.length > 1) {
      users.slice(1).forEach(user => {
        defaultRooms[0].members.push({
          user: user._id,
          role: 'member',
          joinedAt: new Date()
        });
      });
    }

    const createdRooms = await Room.insertMany(defaultRooms);
    console.log(`Created ${createdRooms.length} chat rooms:`);
    createdRooms.forEach(room => {
      console.log(`- ${room.name}: ${room.description} (${room.members.length} members)`);
    });

    console.log('Chat rooms seeded successfully!');
    console.log('Note: Only the first user is admin of all rooms. Other users are members of the General room.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding chat rooms:', error);
    process.exit(1);
  }
};

seedChatRooms(); 