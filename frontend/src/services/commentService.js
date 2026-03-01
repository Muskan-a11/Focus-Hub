import axios from 'axios';
import { API_URL } from './config';

const getTaskComments = async (taskId) => {
  try {
    const response = await axios.get(`${API_URL}/comments/task/${taskId}`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching task comments:', error);
    throw error;
  }
};

const addComment = async (content, taskId) => {
  try {
    const response = await axios.post(`${API_URL}/comments`, 
      { content, taskId },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error adding comment:', error);
    throw error;
  }
};

const deleteComment = async (commentId) => {
  try {
    const response = await axios.delete(`${API_URL}/comments/${commentId}`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error deleting comment:', error);
    throw error;
  }
};

export { getTaskComments, addComment, deleteComment };