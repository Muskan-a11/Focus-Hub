import { useState, useEffect, useRef } from 'react'
import { HiPaperAirplane, HiUser, HiDotsVertical, HiPlus, HiUserAdd, HiUserRemove, HiLogout, HiX, HiCheck } from 'react-icons/hi'
import { io } from 'socket.io-client'
import { chatAPI, noteAPI, flashcardAPI } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

const Chat = () => {
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [socket, setSocket] = useState(null)
  const [typingUsers, setTypingUsers] = useState(new Set())
  const [showCreateRoom, setShowCreateRoom] = useState(false)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [availableUsers, setAvailableUsers] = useState([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [activeTab, setActiveTab] = useState('chat')
  const [activeThread, setActiveThread] = useState(null) // message being replied to
  const [pinnedMessages, setPinnedMessages] = useState([])
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [summary, setSummary] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState([])

  const messagesEndRef = useRef(null)

  // Socket.io connection
  useEffect(() => {
    if (!user) return

    const token = localStorage.getItem('token')
    const socketURL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001'
    const newSocket = io(socketURL, {
      auth: { token }
    })

    newSocket.on('connect', () => {
      console.log('Connected to chat server')
      newSocket.emit('join-rooms')
    })

    newSocket.on('new-message', (message) => {
      if (message.room === selectedRoom) {
        setMessages(prev => [...prev, message])
        if (message.parentId) {
          // If it's a reply and we are watching that thread, update could happen too
        }
      }
    })

    newSocket.on('reaction-updated', ({ messageId, reactions }) => {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, reactions } : m));
    })

    newSocket.on('message-pinned-updated', ({ messageId, isPinned }) => {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isPinned } : m));
      if (!isPinned) {
        setPinnedMessages(prev => prev.filter(m => m._id !== messageId));
      }
    })

    newSocket.on('user-typing', (data) => {
      if (data.roomId === selectedRoom) {
        setTypingUsers(prev => new Set([...prev, data.userName]))
      }
    })

    newSocket.on('user-stop-typing', (data) => {
      if (data.roomId === selectedRoom) {
        setTypingUsers(prev => {
          const newSet = new Set(prev)
          newSet.delete(data.userName)
          return newSet
        })
      }
    })

    newSocket.on('error', (error) => {
      toast.error(error.message || 'Socket error')
    })

    setSocket(newSocket)

    return () => {
      newSocket.disconnect()
    }
  }, [user, selectedRoom])

  // Fetch rooms on component mount
  useEffect(() => {
    fetchRooms()
    fetchResources()
  }, [])

  const fetchResources = async () => {
    try {
      const [notesRes, flashRes] = await Promise.all([
        noteAPI.getAll(),
        flashcardAPI.getDecks ? flashcardAPI.getDecks() : flashcardAPI.getAll()
      ]);
      setUserNotes(notesRes.data.data || []);
      setUserFlashcards(flashRes.data.data || []);
    } catch (err) {
      console.error("Failed to fetch resources for sharing", err);
    }
  }

  // Fetch messages when room is selected
  useEffect(() => {
    if (selectedRoom) {
      fetchMessages(selectedRoom)
    } else {
      setMessages([])
    }
  }, [selectedRoom])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchRooms = async () => {
    try {
      setLoading(true)
      const response = await chatAPI.getRooms()
      const roomsData = response.data.data || []
      setRooms(roomsData)

      if (roomsData.length > 0 && !selectedRoom) {
        setSelectedRoom(roomsData[0]._id)
      }
    } catch (error) {
      console.error('Error fetching rooms:', error)
      const errorMessage = error.response?.data?.message || 'Failed to load chat rooms'
      toast.error(errorMessage)
      setRooms([])
    } finally {
      setLoading(false)
    }
  }

  const fetchMessages = async (roomId) => {
    try {
      const response = await chatAPI.getRoomMessages(roomId)
      const messagesData = response.data.data || []
      setMessages(messagesData)
    } catch (error) {
      console.error('Error fetching messages:', error)
      toast.error('Failed to load messages')
      setMessages([])
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()

    if (!message.trim() || !selectedRoom || !socket) return

    try {
      setSending(true)

      const payload = {
        roomId: selectedRoom,
        content: message.trim(),
        messageType: 'text',
        parentId: activeThread?._id || null
      }

      socket.emit('send-message', payload)

      setMessage('')
      setActiveThread(null) // Reset thread after reply

    } catch (error) {
      console.error('Error sending message:', error)
      toast.error('Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const handleAddReaction = (messageId, emoji) => {
    if (!socket || !selectedRoom) return
    socket.emit('add-reaction', { messageId, emoji, roomId: selectedRoom })
  }

  const handleRemoveReaction = (messageId, emoji) => {
    if (!socket || !selectedRoom) return
    socket.emit('remove-reaction', { messageId, emoji, roomId: selectedRoom })
  }

  const handleTogglePin = (messageId, isPinned) => {
    if (!socket || !selectedRoom) return
    socket.emit('pin-message', { messageId, isPinned, roomId: selectedRoom })
  }

  const handleSummarize = async () => {
    if (!selectedRoom) return
    try {
      setIsSummarizing(true)
      const res = await chatAPI.summarizeRoom(selectedRoom)
      setSummary(res.data.data)
    } catch (err) {
      toast.error("AI Summary failed")
    } finally {
      setIsSummarizing(false)
    }
  }

  const handleSearch = async (e) => {
    if (e) e.preventDefault()
    if (!searchQuery.trim()) return
    try {
      setIsSearching(true)
      const res = await chatAPI.searchMessages(selectedRoom, { q: searchQuery })
      setSearchResults(res.data.data)
    } catch (err) {
      toast.error("Search failed")
    } finally {
      setIsSearching(false)
    }
  }

  const [showShareModal, setShowShareModal] = useState(false)
  const [userNotes, setUserNotes] = useState([])
  const [userFlashcards, setUserFlashcards] = useState([])

  const handleStartMeeting = () => {
    const roomName = `FocusHub-${selectedRoom}-${Date.now()}`
    const jitsiUrl = `https://meet.jit.si/${roomName}`

    const payload = {
      roomId: selectedRoom,
      content: `Join live study session: ${jitsiUrl}`,
      messageType: 'text',
      attachments: [{
        type: 'link',
        url: jitsiUrl,
        name: 'Live Study Session'
      }]
    }
    socket.emit('send-message', payload)
    window.open(jitsiUrl, '_blank')
  }

  const handleShareResource = (type, item) => {
    if (!socket || !selectedRoom) return

    const payload = {
      roomId: selectedRoom,
      content: `Shared ${type}: ${item.title || item.question}`,
      messageType: 'text',
      attachments: [{
        type: 'link',
        linkType: type,
        linkId: item._id,
        name: item.title || item.question
      }]
    }
    socket.emit('send-message', payload)
    setShowShareModal(false)
    toast.success(`${type} shared!`)
  }

  const handleTyping = (e) => {
    setMessage(e.target.value)

    if (socket && selectedRoom) {
      if (e.target.value.trim()) {
        socket.emit('typing', { roomId: selectedRoom })
      } else {
        socket.emit('stop-typing', { roomId: selectedRoom })
      }
    }
  }

  const handleRoomSelect = (roomId) => {
    setSelectedRoom(roomId)
    setTypingUsers(new Set())
  }

  const handleCreateRoom = async (roomData) => {
    try {
      await chatAPI.createRoom(roomData)
      toast.success('Room created successfully!')
      fetchRooms()
      setShowCreateRoom(false)
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to create room'
      toast.error(errorMessage)
    }
  }

  const handleInviteUser = async () => {
    try {
      await chatAPI.inviteUser(selectedRoom, inviteEmail)
      toast.success('User invited successfully!')
      setShowInviteModal(false)
      setInviteEmail('')
      fetchRooms()
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to invite user'
      toast.error(errorMessage)
    }
  }

  const handleLeaveRoom = async () => {
    if (!selectedRoom) return

    try {
      await chatAPI.leaveRoom(selectedRoom)
      toast.success('Left room successfully!')
      setSelectedRoom(null)
      fetchRooms()
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to leave room'
      toast.error(errorMessage)
    }
  }

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getUserInitials = (name) => {
    if (!name) return 'U'
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const isRoomAdmin = (room) => {
    return room.members?.some(member =>
      member.user._id === user?._id && member.role === 'admin'
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0f172a] p-6">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Header */}
      <div className="mb-8 animate-fadeInDown">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              Team Chat
            </h1>
            <p className="text-purple-200 mt-1">Connect with your team in real-time</p>
          </div>
          <button
            onClick={() => setShowCreateRoom(true)}
            className="group relative bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 
                       text-white px-6 py-3 rounded-xl flex items-center font-semibold transition-all duration-300
                       hover:shadow-2xl hover:shadow-purple-500/50 hover:scale-105 transform"
          >
            <HiPlus className="mr-2 h-5 w-5 group-hover:rotate-90 transition-transform duration-300" />
            Create Room
            <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
        </div>
      </div>

      {/* Chat Interface */}
      <div className="flex gap-6 h-[600px] max-w-7xl mx-auto animate-fadeInUp">

        {/* Sidebar: Rooms */}
        <div className="w-80 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span className="p-2 bg-blue-500/20 rounded-lg">🚀</span> Your Groups
            </h2>
            <div className="bg-white/10 px-3 py-1 rounded-full text-xs text-blue-200">
              {rooms.length} Active
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2">
            {loading ? (
              <div className="text-center text-blue-200 mt-10">Loading groups...</div>
            ) : rooms.length > 0 ? (
              rooms.map((room, idx) => (
                <button
                  key={room._id}
                  onClick={() => handleRoomSelect(room._id)}
                  className={`w-full text-left relative group overflow-hidden rounded-2xl transition-all duration-300 transform hover:scale-[1.02]
                               ${selectedRoom === room._id
                      ? 'bg-gradient-to-br from-purple-600 via-violet-600 to-indigo-600 shadow-xl shadow-purple-500/30 ring-2 ring-white/20'
                      : 'bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20'}`}
                >
                  {/* Card Content */}
                  <div className="p-4 relative z-10">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className={`font-bold text-lg truncate pr-2 ${selectedRoom === room._id ? 'text-white' : 'text-gray-200'}`}>
                        {room.name}
                      </h3>
                      {isRoomAdmin(room) && (
                        <span className="text-[10px] uppercase font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                          Lead
                        </span>
                      )}
                    </div>

                    <p className={`text-sm mb-4 line-clamp-2 ${selectedRoom === room._id ? 'text-blue-100' : 'text-gray-400'}`}>
                      {room.description || 'No description provided.'}
                    </p>

                    <div className="flex items-center justify-between text-xs">
                      <div className="flex -space-x-2">
                        {[...Array(Math.min(3, room.members?.length || 0))].map((_, i) => (
                          <div key={i} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[8px] font-bold
                                        ${selectedRoom === room._id ? 'border-indigo-500 bg-indigo-800' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>
                            {String.fromCharCode(65 + i)}
                          </div>
                        ))}
                        {(room.members?.length || 0) > 3 && (
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[8px]
                                       ${selectedRoom === room._id ? 'border-indigo-500 bg-indigo-900 text-white' : 'border-gray-700 bg-gray-800 text-gray-400'}`}>
                            +{room.members.length - 3}
                          </div>
                        )}
                      </div>
                      <span className={selectedRoom === room._id ? 'text-blue-200' : 'text-gray-500'}>
                        {room.members?.length} Members
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar (Visual Only for now) */}
                  <div className="mt-3">
                    <div className="flex justify-between text-[10px] mb-1 opacity-70">
                      <span className={selectedRoom === room._id ? 'text-white' : 'text-gray-400'}>Group Activity</span>
                      <span className={selectedRoom === room._id ? 'text-green-300' : 'text-green-500'}>High</span>
                    </div>
                    <div className="h-1 w-full bg-black/20 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-green-400 to-emerald-500" style={{ width: '75%' }}></div>
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <div className="text-center p-8 border-2 border-dashed border-white/10 rounded-2xl">
                <p className="text-gray-400">No rooms found</p>
                <button onClick={() => setShowCreateRoom(true)} className="text-blue-400 text-sm hover:underline mt-2">Create one?</button>
              </div>
            )}
          </div>
        </div>

        {/* Chat Window */}
        <div className="flex-1 min-w-0">
          <div className="relative h-full backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl flex flex-col overflow-hidden shadow-2xl">

            {/* Chat Tabs Header */}
            {selectedRoom ? (
              <div className="px-6 py-4 border-b border-white/10 bg-white/5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg transform -rotate-3 text-white">
                      <span className="font-bold text-xl">{rooms.find(r => r._id === selectedRoom)?.name[0]}</span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-white tracking-tight">
                        {rooms.find(r => r._id === selectedRoom)?.name}
                      </h3>
                      <p className="text-sm text-gray-400 flex items-center gap-2">
                        {rooms.find(r => r._id === selectedRoom)?.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleStartMeeting}
                      className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl text-xs font-bold hover:shadow-lg hover:shadow-green-500/30 transition-all font-inter"
                    >
                      📹 Start Study Session
                    </button>
                    <button onClick={() => setShowInviteModal(true)} className="p-2 bg-green-500/10 text-green-400 hover:bg-green-500/20 rounded-xl transition-colors">
                      <HiUserAdd className="w-5 h-5" />
                    </button>
                    <button onClick={handleLeaveRoom} className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl transition-colors">
                      <HiLogout className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Modern Tabs */}
                <div className="flex gap-1 p-1 bg-black/20 rounded-xl w-fit">
                  {[
                    { id: 'chat', label: 'Discussion', icon: '💬' },
                    { id: 'resources', label: 'Resources', icon: '📚' },
                    { id: 'calendar', label: 'Schedule', icon: '📅' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300
                                ${activeTab === tab.id
                          ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25'
                          : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                    >
                      <span>{tab.icon}</span>
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* TAB CONTENT */}
            {!selectedRoom ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="h-16 w-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/50">
                    <HiPaperAirplane className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">Select a room</h3>
                </div>
              </div>
            ) : activeTab === 'chat' ? (
              <>
                {/* Search & AI Actions Bar */}
                <div className="px-6 py-2 bg-white/5 border-b border-white/10 flex items-center justify-between gap-4">
                  <form onSubmit={handleSearch} className="flex-1 flex gap-2">
                    <input
                      type="text"
                      placeholder="Search messages or #tags..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                    {isSearching && <span className="text-xs text-blue-400 animate-pulse">Searching...</span>}
                  </form>
                  <button
                    onClick={handleSummarize}
                    disabled={isSummarizing}
                    className="flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-300 rounded-lg text-sm hover:bg-blue-500/30 transition-colors"
                  >
                    {isSummarizing ? "..." : "✨ Summarize"}
                  </button>
                </div>

                {summary && (
                  <div className="mx-6 mt-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-2xl relative animate-fadeIn">
                    <button onClick={() => setSummary('')} className="absolute top-2 right-2 text-blue-300 hover:text-white"><HiX /></button>
                    <h4 className="text-blue-300 font-bold text-xs uppercase mb-2">AI Summary</h4>
                    <p className="text-sm text-blue-100 italic">{summary}</p>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white/5 custom-scrollbar">
                  {(searchResults.length > 0 ? searchResults : messages).map((msg, idx) => (
                    <div key={msg._id} className={`flex items-start space-x-3 group ${msg.isPinned ? 'bg-amber-500/5 p-2 rounded-2xl border border-amber-500/10' : ''}`}>
                      <div className="flex-shrink-0 mt-1">
                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center border border-white/30 shadow-sm relative">
                          <span className="text-xs font-bold text-white">{getUserInitials(msg.user?.name)}</span>
                          {/* Online status indicator? */}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm text-blue-300 font-bold">{msg.user?.name}</span>
                          <span className="text-[10px] text-gray-500">{formatTime(msg.createdAt)}</span>
                          {msg.isPinned && <span className="text-[10px] text-amber-500 font-bold uppercase">Pinned</span>}
                        </div>

                        {/* Parent Preview for Threads */}
                        {msg.parentId && (
                          <div className="mb-2 pl-3 border-l-2 border-purple-500/40 text-xs text-gray-400 bg-white/5 p-1 rounded">
                            Replying to a previous message...
                          </div>
                        )}

                        <div className="relative group">
                          <div className={`px-4 py-2 rounded-2xl break-words transition-all duration-300 text-gray-100 border backdrop-blur-md inline-block max-w-[85%]
                                            ${msg.user?.id === user?._id ? 'bg-indigo-600/40 border-indigo-500/30' : 'bg-white/10 border-white/20'}`}>
                            {msg.content}
                          </div>

                          {/* Message Actions (Visible on hover) */}
                          <div className="absolute top-0 right-0 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-[#1e1b4b] border border-white/10 rounded-lg p-1 shadow-xl">
                            <button onClick={() => setActiveThread(msg)} className="p-1 hover:bg-white/10 rounded text-blue-300" title="Reply">↩️</button>
                            <button onClick={() => handleAddReaction(msg._id, '👍')} className="p-1 hover:bg-white/10 rounded" title="Like">👍</button>
                            <button onClick={() => handleAddReaction(msg._id, '🔥')} className="p-1 hover:bg-white/10 rounded" title="Fire">🔥</button>
                            <button onClick={() => handleAddReaction(msg._id, '✅')} className="p-1 hover:bg-white/10 rounded" title="Done">✅</button>
                            <button onClick={() => handleTogglePin(msg._id, !msg.isPinned)} className="p-1 hover:bg-white/10 rounded" title="Pin">{msg.isPinned ? "📍" : "📌"}</button>
                          </div>
                        </div>

                        {/* Reactions List */}
                        {msg.reactions && msg.reactions.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {msg.reactions.map(r => (
                              <button
                                key={r.emoji}
                                onClick={() => r.users.includes(user?._id) ? handleRemoveReaction(msg._id, r.emoji) : handleAddReaction(msg._id, r.emoji)}
                                className={`px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 border transition-all
                                                  ${r.users.includes(user?._id) ? 'bg-blue-500/30 border-blue-500/50 text-white' : 'bg-white/5 border-white/10 text-gray-400'}`}
                              >
                                {r.emoji} {r.users.length}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Active Thread Indicator */}
                {activeThread && (
                  <div className="px-6 py-2 bg-purple-500/20 border-t border-purple-400/30 flex items-center justify-between text-xs text-purple-200">
                    <span>Replying to <strong>{activeThread.user?.name}</strong></span>
                    <button onClick={() => setActiveThread(null)} className="text-purple-400 hover:text-white"><HiX /></button>
                  </div>
                )}

                <div className="px-6 py-4 border-t border-white/10 bg-gradient-to-r from-blue-500/10 to-purple-500/10">
                  <form onSubmit={handleSendMessage} className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowShareModal(true)}
                      className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-400"
                      title="Link resource"
                    >
                      +
                    </button>
                    <input
                      type="text"
                      value={message}
                      onChange={handleTyping}
                      placeholder={activeThread ? "Send a reply..." : "Type a message..."}
                      className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-400"
                    />
                    <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-xl transform active:scale-95 transition-transform">
                      <HiPaperAirplane className={sending ? "animate-ping" : ""} />
                    </button>
                  </form>
                </div>
              </>
            ) : activeTab === 'resources' ? (
              <div className="p-6 text-white">
                <h3 className="text-xl font-bold mb-4">Shared Resources</h3>
                <p className="text-gray-400">Notes and Flashcards shared with this group will appear here.</p>
                {/* Resource List Placeholder */}
              </div>
            ) : (
              <div className="p-6 text-white h-full overflow-hidden">
                <h3 className="text-xl font-bold mb-4">Group Calendar</h3>
                <div className="bg-white/90 rounded-xl h-[90%] text-black p-4">
                  <p className="text-center text-gray-500 mt-10">Shared Calendar loading...</p>
                  {/* Actual Calendar integration will go here */}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Room Modal */}
      {
        showCreateRoom && (
          <CreateRoomModal
            onClose={() => setShowCreateRoom(false)}
            onCreate={handleCreateRoom}
          />
        )
      }

      {/* Invite User Modal */}
      {
        showInviteModal && (
          <InviteUserModal
            onClose={() => setShowInviteModal(false)}
            onInvite={handleInviteUser}
            inviteEmail={inviteEmail}
            setInviteEmail={setInviteEmail}
          />
        )
      }

      {/* Share Resource Modal */}
      {
        showShareModal && (
          <ShareResourceModal
            onClose={() => setShowShareModal(false)}
            onShare={handleShareResource}
            notes={userNotes}
            flashcards={userFlashcards}
          />
        )
      }

      {/* Styles */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-fadeInDown {
          animation: fadeInDown 0.6s ease-out forwards;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(59, 130, 246, 0.3);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(59, 130, 246, 0.5);
        }
      `}</style>
    </div >
  )
}

// Create Room Modal Component
const CreateRoomModal = ({ onClose, onCreate }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isPrivate: false
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    onCreate(formData)
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeInDown">
      <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 w-96 
                     shadow-2xl hover:border-white/40 transition-all duration-300 animate-fadeInUp">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">Create New Room</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-all duration-300 text-gray-300 hover:text-white"
          >
            <HiX className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-blue-200 mb-2">
              Room Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white 
                        placeholder-gray-400 focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                        transition-all duration-300 backdrop-blur-md"
              placeholder="Enter room name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-blue-200 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white 
                        placeholder-gray-400 focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                        transition-all duration-300 backdrop-blur-md resize-none"
              rows={3}
              placeholder="Enter room description"
            />
          </div>
          <div className="flex items-center p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all duration-300">
            <input
              type="checkbox"
              id="isPrivate"
              checked={formData.isPrivate}
              onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
              className="mr-3 w-4 h-4 cursor-pointer"
            />
            <label htmlFor="isPrivate" className="text-sm text-gray-200 cursor-pointer flex-1">
              Make this room private
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 text-gray-200 rounded-lg 
                        transition-all duration-300 font-semibold border border-white/10 hover:border-white/20"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="group relative px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 
                        hover:from-blue-600 hover:to-blue-700 text-white rounded-lg transition-all duration-300 
                        font-semibold hover:shadow-lg hover:shadow-blue-500/50 transform hover:scale-105"
            >
              <span className="relative z-10 flex items-center">
                <HiCheck className="mr-1 h-4 w-4" />
                Create Room
              </span>
              <div className="absolute inset-0 rounded-lg bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Invite User Modal Component
const InviteUserModal = ({ onClose, onInvite, inviteEmail, setInviteEmail }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeInDown">
      <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 w-96 
                     shadow-2xl hover:border-white/40 transition-all duration-300 animate-fadeInUp">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">Invite User</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-all duration-300 text-gray-300 hover:text-white"
          >
            <HiX className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onInvite(); }} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-blue-200 mb-2">
              User Email *
            </label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white 
                        placeholder-gray-400 focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                        transition-all duration-300 backdrop-blur-md"
              placeholder="Enter user email"
              required
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 text-gray-200 rounded-lg 
                        transition-all duration-300 font-semibold border border-white/10 hover:border-white/20"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="group relative px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 
                        hover:from-green-600 hover:to-emerald-700 text-white rounded-lg transition-all duration-300 
                        font-semibold hover:shadow-lg hover:shadow-green-500/50 transform hover:scale-105"
            >
              <span className="relative z-10 flex items-center">
                <HiUserAdd className="mr-1 h-4 w-4" />
                Invite User
              </span>
              <div className="absolute inset-0 rounded-lg bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Share Resource Modal Component
const ShareResourceModal = ({ onClose, onShare, notes, flashcards }) => {
  const [tab, setTab] = useState('notes')

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeInDown">
      <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 w-[500px] max-h-[80vh] overflow-hidden flex flex-col shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">Share Resource</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-gray-300 hover:text-white"><HiX className="h-6 w-6" /></button>
        </div>

        <div className="flex gap-2 mb-4 p-1 bg-black/20 rounded-xl">
          <button
            onClick={() => setTab('notes')}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === 'notes' ? 'bg-blue-600 text-white' : 'text-gray-400'}`}
          >
            Notes
          </button>
          <button
            onClick={() => setTab('flashcards')}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${tab === 'flashcards' ? 'bg-purple-600 text-white' : 'text-gray-400'}`}
          >
            Flashcards
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2">
          {tab === 'notes' ? (
            notes.length > 0 ? notes.map(note => (
              <button
                key={note._id}
                onClick={() => onShare('note', note)}
                className="w-full text-left p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all group"
              >
                <h4 className="font-bold text-white group-hover:text-blue-400 transition-colors">{note.title}</h4>
                <p className="text-xs text-gray-400 line-clamp-1">{note.content.substring(0, 50)}...</p>
              </button>
            )) : <p className="text-center text-gray-500 py-10">No notes found</p>
          ) : (
            flashcards.length > 0 ? flashcards.map(deck => (
              <button
                key={deck._id}
                onClick={() => onShare('flashcard', deck)}
                className="w-full text-left p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all group"
              >
                <h4 className="font-bold text-white group-hover:text-purple-400 transition-colors">{deck.title || "Untitled Deck"}</h4>
                <p className="text-xs text-gray-400">{deck.cards?.length || 0} cards</p>
              </button>
            )) : <p className="text-center text-gray-500 py-10">No flashcard decks found</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default Chat
