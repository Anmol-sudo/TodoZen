import { FlatList, StyleSheet, View } from 'react-native';
import TodoListItem from './TodoListItem';
import { todos } from '../data/todos';

export const Container = ({ children }: { children: React.ReactNode }) => {
  return (
    <View style={styles.container}>
      <FlatList
        data={todos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TodoListItem
            title={item.title}
            description={item.description}
            day={item.day}
            time={item.time}
            avatarsCount={item.avatarsCount}
            completed={item.completed}
          />
        )}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 22,
  },
});
