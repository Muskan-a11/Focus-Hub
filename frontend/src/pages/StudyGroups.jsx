import { useState, useEffect } from 'react';
import { HiUserGroup, HiPlus } from 'react-icons/hi';
import { useNavigate } from 'react-router-dom';
import { chatAPI } from '../services/api';
import toast from 'react-hot-toast';

const StudyGroups = () => {
    const [rooms, setRooms] = useState([]);
    const navigate = useNavigate();
    const [showCreate, setShowCreate] = useState(false);
    const [newRoomName, setNewRoomName] = useState('');

    useEffect(() => {
        loadRooms();
    }, []);

    const loadRooms = async () => {
        try {
            const res = await chatAPI.getRooms();
            setRooms(res.data.data);
        } catch (e) { console.error(e); }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await chatAPI.createRoom({ name: newRoomName });
            setRooms([res.data.data, ...rooms]);
            setShowCreate(false);
            setNewRoomName('');
            toast.success('Group Created');
        } catch (e) { toast.error('Failed to create group'); }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <HiUserGroup className="text-indigo-600" /> Study Groups
                    </h1>
                    <p className="text-gray-500">Join a group, share resources, and focus together.</p>
                </div>
                <button
                    onClick={() => setShowCreate(true)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700"
                >
                    <HiPlus /> Create Group
                </button>
            </header>

            {showCreate && (
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 mb-6 animate-fadeInDown">
                    <form onSubmit={handleCreate} className="flex gap-4">
                        <input
                            type="text"
                            placeholder="Group Name"
                            className="flex-1 p-2 border rounded-lg dark:bg-gray-700 dark:text-white"
                            value={newRoomName}
                            onChange={e => setNewRoomName(e.target.value)}
                            required
                        />
                        <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg">Save</button>
                        <button type="button" onClick={() => setShowCreate(false)} className="text-gray-500">Cancel</button>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rooms.map(room => (
                    <div key={room._id} onClick={() => navigate(`/study-groups/${room._id}`)} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer">
                        <div className="flex justify-between items-start mb-4">
                            <div className="h-12 w-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-xl">
                                🎓
                            </div>
                            <span className={`text-xs px-2 py-1 rounded-full ${room.activeSession?.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                {room.activeSession?.status === 'active' ? 'Focusing Now' : 'Idle'}
                            </span>
                        </div>
                        <h3 className="font-bold text-lg dark:text-white mb-2">{room.name}</h3>
                        <div className="flex justify-between text-sm text-gray-500">
                            <span>{room.members.length} members</span>
                            <span>{room.resources?.length || 0} resources</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StudyGroups;
