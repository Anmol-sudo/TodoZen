import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';

export const logActivity = async (userId, activity) => {
  try {
    await addDoc(collection(db, 'activity'), {
      userId,
      activity,
      timestamp: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error logging activity: ', error);
  }
};
