const Room = require('../models/Room');
const Message = require('../models/Message');

class RoomManager {
  constructor() {
    this.activeUsers = new Map(); // userId -> socketId
    this.roomUsers = new Map(); // roomId -> Set of userIds
  }

  // Add user to active users
  addUser(userId, socketId) {
    this.activeUsers.set(userId, socketId);
  }

  // Remove user from active users
  removeUser(userId) {
    this.activeUsers.delete(userId);
  }

  // Get socket ID for user
  getUserSocket(userId) {
    return this.activeUsers.get(userId);
  }

  // Add user to room
  addUserToRoom(roomId, userId) {
    if (!this.roomUsers.has(roomId)) {
      this.roomUsers.set(roomId, new Set());
    }
    this.roomUsers.get(roomId).add(userId);
  }

  // Remove user from room
  removeUserFromRoom(roomId, userId) {
    const room = this.roomUsers.get(roomId);
    if (room) {
      room.delete(userId);
      if (room.size === 0) {
        this.roomUsers.delete(roomId);
      }
    }
  }

  // Get all users in a room
  getRoomUsers(roomId) {
    return Array.from(this.roomUsers.get(roomId) || []);
  }

  // Check if user is in room
  isUserInRoom(roomId, userId) {
    const room = this.roomUsers.get(roomId);
    return room ? room.has(userId) : false;
  }

  // Get all rooms for a user
  async getUserRooms(userId) {
    try {
      const rooms = await Room.find({
        'members.userId': userId,
        isActive: true
      }).sort({ updatedAt: -1 });

      return rooms;
    } catch (error) {
      console.error('Error getting user rooms:', error);
      return [];
    }
  }

  // Create or get room
  async createOrGetRoom(roomId, roomName, description = '') {
    try {
      let room = await Room.findOne({ roomId });

      if (!room) {
        room = new Room({
          roomId,
          name: roomName,
          description
        });
        await room.save();
      }

      return room;
    } catch (error) {
      console.error('Error creating/getting room:', error);
      throw error;
    }
  }

  // Add member to room
  async addMemberToRoom(roomId, user) {
    try {
      const room = await Room.findOne({ roomId });
      if (!room) {
        throw new Error('Room not found');
      }

      // Check if user is already a member
      const existingMember = room.members.find(member => member.userId === user._id);
      if (!existingMember) {
        room.members.push({
          userId: user._id,
          name: user.name,
          avatar: user.avatar,
          role: 'member'
        });
        await room.save();
      }

      return room;
    } catch (error) {
      console.error('Error adding member to room:', error);
      throw error;
    }
  }

  // Save message to database
  async saveMessage(roomId, user, content, messageType = 'text', attachments = [], parentId = null, tags = []) {
    try {
      const message = new Message({
        room: roomId,
        user: {
          id: user._id,
          name: user.name,
          avatar: user.avatar
        },
        content,
        messageType,
        attachments,
        parentId,
        tags
      });

      await message.save();

      // Update room's last message
      await Room.findOneAndUpdate(
        { roomId },
        {
          lastMessage: {
            content: content.substring(0, 100), // Truncate for preview
            timestamp: new Date(),
            userId: user._id
          }
        }
      );

      return message;
    } catch (error) {
      console.error('Error saving message:', error);
      throw error;
    }
  }

  // Add reaction to message
  async addReaction(messageId, userId, emoji) {
    try {
      const message = await Message.findById(messageId);
      if (!message) throw new Error('Message not found');

      const existingReaction = message.reactions.find(r => r.emoji === emoji);
      if (existingReaction) {
        if (!existingReaction.users.includes(userId)) {
          existingReaction.users.push(userId);
        }
      } else {
        message.reactions.push({ emoji, users: [userId] });
      }

      await message.save();
      return message;
    } catch (error) {
      console.error('Error adding reaction:', error);
      throw error;
    }
  }

  // Remove reaction from message
  async removeReaction(messageId, userId, emoji) {
    try {
      const message = await Message.findById(messageId);
      if (!message) throw new Error('Message not found');

      const reactionIndex = message.reactions.findIndex(r => r.emoji === emoji);
      if (reactionIndex !== -1) {
        message.reactions[reactionIndex].users = message.reactions[reactionIndex].users.filter(id => id !== userId);
        if (message.reactions[reactionIndex].users.length === 0) {
          message.reactions.splice(reactionIndex, 1);
        }
      }

      await message.save();
      return message;
    } catch (error) {
      console.error('Error removing reaction:', error);
      throw error;
    }
  }

  // Toggle pin status
  async togglePin(messageId, isPinned) {
    try {
      const message = await Message.findByIdAndUpdate(messageId, { isPinned }, { new: true });
      return message;
    } catch (error) {
      console.error('Error toggling pin:', error);
      throw error;
    }
  }

  // Get room messages
  async getRoomMessages(roomId, limit = 50, skip = 0) {
    try {
      const messages = await Message.find({ room: roomId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip);

      return messages.reverse(); // Return in chronological order
    } catch (error) {
      console.error('Error getting room messages:', error);
      return [];
    }
  }

  // Get online users in a room
  getOnlineUsersInRoom(roomId) {
    const roomUserIds = this.getRoomUsers(roomId);
    const onlineUsers = [];

    roomUserIds.forEach(userId => {
      const socketId = this.getUserSocket(userId);
      if (socketId) {
        onlineUsers.push(userId);
      }
    });

    return onlineUsers;
  }

  // Get user's online status
  isUserOnline(userId) {
    return this.activeUsers.has(userId);
  }
}

module.exports = new RoomManager(); 