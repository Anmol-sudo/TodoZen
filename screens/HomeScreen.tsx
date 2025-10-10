import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Button,
  Platform,
  Pressable,
  Alert,
} from 'react-native';
import { db, auth } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, doc, updateDoc, Timestamp, deleteDoc } from 'firebase/firestore';
import { Calendar } from 'react-native-calendars';
import { logActivity } from '../utils/activityLogger';

const HomeScreen = () => {
  const [allTasks, setAllTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [filter, setFilter] = useState('All');

  // State for the new task modal
  const [modalVisible, setModalVisible] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskDuration, setNewTaskDuration] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const user = auth.currentUser;

  useEffect(() => {
    if (user) {
      const q = query(collection(db, 'tasks'), where('userId', '==', user.uid));
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const tasksData = querySnapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id,
          // Convert Firestore Timestamp to a readable date string if it exists
          date: doc.data().date ? doc.data().date.toDate().toLocaleDateString() : 'No date',
        }));
        setAllTasks(tasksData);
      });

      return () => unsubscribe();
    }
  }, [user]);

  useEffect(() => {
    let tasks = [];
    if (filter === 'All') {
      tasks = allTasks.filter(task => !task.archived);
    } else if (filter === 'Open') {
      tasks = allTasks.filter(task => !task.completed && !task.archived);
    } else if (filter === 'Closed') {
      tasks = allTasks.filter(task => task.completed && !task.archived);
    } else if (filter === 'Archives') {
      tasks = allTasks.filter(task => task.archived);
    }
    setFilteredTasks(tasks);
  }, [filter, allTasks]);
  
  const resetNewTaskState = () => {
    setNewTaskTitle('');
    setNewTaskDescription('');
    setNewTaskDuration('');
    setSelectedDate('');
  };

  const handleAddTask = async () => {
    if (!newTaskTitle || !selectedDate) {
      Alert.alert('Missing Information', 'Please provide at least a title and select a date.');
      return;
    }
    if (user) {
      try {
        await addDoc(collection(db, 'tasks'), {
          title: newTaskTitle,
          description: newTaskDescription,
          duration: newTaskDuration,
          date: Timestamp.fromDate(new Date(selectedDate)),
          completed: false,
          userId: user.uid,
          archived: false,
        });
        logActivity(user.uid, `Created task: "${newTaskTitle}"`);
        resetNewTaskState();
        setModalVisible(false);
        setSnackbarMessage('Task added!');
        setSnackbarVisible(true);
        setTimeout(() => setSnackbarVisible(false), 3000);
      } catch (error) {
        console.error("Error adding document: ", error);
        Alert.alert('Error', 'Could not add the task. Please try again.');
      }
    }
  };

  const handleToggleComplete = async (task) => {
    const taskRef = doc(db, 'tasks', task.id);
    await updateDoc(taskRef, {
        completed: !task.completed
    });
    logActivity(user.uid, `Marked task "${task.title}" as ${!task.completed ? 'complete' : 'incomplete'}`);
  };

  const handleDeleteTask = async (task) => {
    const taskRef = doc(db, 'tasks', task.id);
    await deleteDoc(taskRef);
    logActivity(user.uid, `Deleted task: "${task.title}"`);
    setSnackbarMessage('Task deleted!');
    setSnackbarVisible(true);
    setTimeout(() => setSnackbarVisible(false), 3000);
  };

  const renderTask = ({ item }) => (
    <Pressable onLongPress={() => handleDeleteTask(item)}>
      <View style={styles.taskItem}>
          <View style={styles.taskTextContainer}>
              <Text style={styles.taskTitle}>{item.title}</Text>
              <Text style={styles.taskDescription}>{item.description}</Text>
              <View style={styles.taskMetaContainer}>
                  <Text style={styles.taskMeta}>Date: {item.date}</Text>
                  <Text style={styles.taskMeta}>Duration: {item.duration} mins</Text>
              </View>
          </View>
          <TouchableOpacity onPress={() => handleToggleComplete(item)}>
              <View style={[styles.checkbox, item.completed && styles.checkedCheckbox]} />
          </TouchableOpacity>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredTasks}
        renderItem={renderTask}
        keyExtractor={item => item.id}
        ListFooterComponent={
            <TouchableOpacity style={styles.button} onPress={() => {
                resetNewTaskState();
                setSelectedDate(new Date().toISOString().split('T')[0]); // Set today's date
                setModalVisible(true);
            }}>
              <Text style={styles.buttonText}>New Task</Text>
            </TouchableOpacity>
        }
      />
      
      {/* Add Task Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(!modalVisible)}
      >
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Create New Task</Text>
            
            <TextInput style={styles.input} placeholder="Task Title" value={newTaskTitle} onChangeText={setNewTaskTitle} />
            <TextInput style={[styles.input, styles.descriptionInput]} placeholder="Description (Optional)" value={newTaskDescription} onChangeText={setNewTaskDescription} multiline />
            <TextInput style={styles.input} placeholder="Duration in minutes (Optional)" value={newTaskDuration} onChangeText={setNewTaskDuration} keyboardType="numeric" />
            
            <Calendar
              onDayPress={day => setSelectedDate(day.dateString)}
              markedDates={{
                [selectedDate]: { selected: true, selectedColor: '#007AFF' },
              }}
              theme={{
                todayTextColor: '#007AFF',
                arrowColor: '#007AFF',
              }}
              style={styles.calendar}
            />

            <View style={styles.modalButtonContainer}>
              <Button title="Save Task" onPress={handleAddTask} />
              <Button title="Cancel" onPress={() => setModalVisible(false)} color={Platform.OS === 'ios' ? 'red' : '#d9534f'} />
            </View>
          </View>
        </View>
      </Modal>

      {snackbarVisible && (
        <View style={styles.snackbar}>
          <Text style={styles.snackbarText}>{snackbarMessage}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 15,
    paddingTop: 10,
  },
  taskItem: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
        width: 0,
        height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  taskTextContainer: {
      flex: 1,
  },
  taskTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  taskDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  taskMetaContainer: {
    flexDirection: 'row',
    marginTop: 10,
  },
  taskMeta: {
    fontSize: 12,
    color: '#888',
    marginRight: 15,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#007AFF',
    marginLeft: 15,
  },
  checkedCheckbox: {
    backgroundColor: '#007AFF',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalView: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: '95%',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  descriptionInput: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 15,
  },
  calendar: {
      marginBottom: 20,
      width: 320,
      borderWidth: 1,
      borderColor: '#eee',
      borderRadius: 10,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  snackbar: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  snackbarText: {
    color: '#fff',
    fontSize: 16,
  },
});

export default HomeScreen;
