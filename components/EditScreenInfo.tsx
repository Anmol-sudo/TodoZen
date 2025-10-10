import { todos } from '../data/todos';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import TodoListItem from './TodoListItem';

export const EditScreenInfo = ({ path }: { path: string }) => {
  const title = 'Open up the code for this screen:';
  const description =
    'Change any of the text, save the file, and your app will automatically update.';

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
