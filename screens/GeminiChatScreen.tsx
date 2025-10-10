import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { auth, db } from '../firebase';
import { collection, getDocs, query, where, addDoc, Timestamp } from 'firebase/firestore';
import { logActivity } from '../utils/activityLogger';
import { GoogleGenerativeAI } from '@google/generative-ai';

// --- WARNING: THIS IS NOT A SECURE PRACTICE ---
// Your API key is exposed in the client-side code.
// For a real application, use a secure backend like Cloud Functions.
const GEMINI_API_KEY = 'AIzaSyATVXPIWP_8njmVHF9iBWYWkIoDjn2tDmI'; // <-- PASTE YOUR KEY HERE
// -----------------------------------------------------

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const callGeminiApi = async (prompt, tasks) => {
  console.log('--- Calling Gemini Directly from App ---');

  if (!GEMINI_API_KEY || GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY') {
    console.error('Gemini API key is not set.');
    return {
      intent: 'unknown',
      summary: 'Error: Gemini API key not found. Please add it to the GeminiChatScreen.tsx file.',
    };
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const fullPrompt = `
      You are an intelligent task assistant for a To-Do list app.
      Your goal is to understand the user's request and respond in a specific JSON format.
      The user's request is: "${prompt}"

      Here is the user's current list of tasks:
      ${tasks.map((t) => `- ${t.title} (ID: ${t.id})`).join('\n')}

      Based on the user's request, determine the user's intent and provide the necessary information.
      
      1.  **If the user wants to add a task**:
          -   The intent must be 'add_task'.
          -   Extract the title, an optional description, and a date (if specified).
          -   The date should be in YYYY-MM-DD format. If no date is mentioned, default to today's date: ${new Date().toISOString().split('T')[0]}.
          -   Respond with: { "intent": "add_task", "task": { "title": "...", "description": "...", "date": "..." } }

      2.  **If the user wants a summary of their tasks**:
          -   The intent must be 'summarize'.
          -   Provide a helpful and concise summary of their tasks.
          -   Respond with: { "intent": "summarize", "summary": "..." }

      3.  **If the intent is unclear**:
          -   The intent must be 'unknown'.
          -   Respond with: { "intent": "unknown", "summary": "I'm not sure how to help with that. You can ask me to add a task or summarize your tasks." }
    `;

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    const text = await response.text();

    // The AI's response is expected to be a JSON string, so we parse it
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '');
    return JSON.parse(cleanedText);
  } catch (error) {
    console.error('Error calling Gemini API:', error);
    // Provide a more informative error message in the chat
    const errorMessage = error.message.includes('API key not valid')
      ? 'The provided Gemini API key is not valid. Please check it in the source code.'
      : "Sorry, I couldn't connect to the AI. Please check the console for errors.";
    return { intent: 'unknown', summary: errorMessage };
  }
};

const GeminiChatScreen = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const user = auth.currentUser;

  const handleSend = async () => {
    if (!input.trim() || !user) return;

    const userMessage = { id: Date.now().toString(), text: input, sender: 'user' };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // 1. Fetch user's tasks to provide context to the AI
      const tasksQuery = query(collection(db, 'tasks'), where('userId', '==', user.uid));
      const querySnapshot = await getDocs(tasksQuery);
      const userTasks = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

      // 2. Call the Gemini API directly (INSECURE)
      const aiResponse = await callGeminiApi(input, userTasks);
      let responseText = '';

      // 3. Process the AI's response
      if (aiResponse.intent === 'add_task' && aiResponse.task) {
        const { title, description, date } = aiResponse.task;
        await addDoc(collection(db, 'tasks'), {
          title: title,
          description: description || '',
          date: Timestamp.fromDate(new Date(date)),
          completed: false,
          userId: user.uid,
          archived: false,
        });
        logActivity(user.uid, `Added task via Gemini: "${title}"`);
        responseText = `I've added "${title}" to your task list.`;
      } else {
        responseText = aiResponse.summary || "I'm not sure how to respond to that.";
      }

      const aiMessage = { id: (Date.now() + 1).toString(), text: responseText, sender: 'ai' };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error handling AI response:', error);
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, something went wrong.',
        sender: 'ai',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderItem = ({ item }) => (
    <View
      style={[styles.messageBubble, item.sender === 'user' ? styles.userBubble : styles.aiBubble]}>
      <Text style={styles.messageText}>{item.text}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Ask me anything about your tasks!</Text>
      <Text style={styles.subHeader}>Try "Summarize my tasks" or "Add a task to buy milk".</Text>
      <FlatList
        data={messages}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messageList}
      />
      {isLoading && <ActivityIndicator size="large" color="#007AFF" style={styles.loader} />}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Type your message..."
          editable={!isLoading}
        />
        <TouchableOpacity onPress={handleSend} style={styles.sendButton} disabled={isLoading}>
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 10 },
  header: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', color: '#333', marginBottom: 5 },
  subHeader: { fontSize: 14, textAlign: 'center', color: '#666', marginBottom: 15 },
  messageList: { paddingBottom: 10 },
  messageBubble: { padding: 12, borderRadius: 20, marginBottom: 10, maxWidth: '80%' },
  userBubble: { backgroundColor: '#007AFF', alignSelf: 'flex-end' },
  aiBubble: { backgroundColor: '#E5E5EA', alignSelf: 'flex-start' },
  messageText: { fontSize: 16, color: '#000' },
  loader: { marginVertical: 10 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingTop: 10,
  },
  input: {
    flex: 1,
    height: 40,
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 15,
    marginRight: 10,
  },
  sendButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  sendButtonText: { color: '#fff', fontWeight: 'bold' },
});

export default GeminiChatScreen;
