import { FlatList, StyleSheet, Text, View } from "react-native";
import FilterItem from "./FilterItem";

interface Category {
  id: string;
  title: string;
  imageUrl: string;
}

const categories = [
  { id: "1", title: "Category 1", imageUrl: "https://picsum.photos/40" },
  { id: "2", title: "Category 2", imageUrl: "https://picsum.photos/40" },
  { id: "3", title: "Category 3", imageUrl: "https://picsum.photos/40" },
  { id: "4", title: "Category 4", imageUrl: "https://picsum.photos/40" },
  { id: "5", title: "Category 5", imageUrl: "https://picsum.photos/40" },
  { id: "6", title: "Category 6", imageUrl: "https://picsum.photos/40" },
];

const CategoriesList = () => {
  const renderItemCategory = ({ item }: { item: Category }) => (
    <FilterItem item={item} />
  );

  return (
    <View>
      <Text style={styles.text}>Categories</Text>
      <FlatList
        data={categories}
        renderItem={renderItemCategory}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

export default CategoriesList;

const styles = StyleSheet.create({
  listContent: {
    gap: 15,
  },
  text: { marginBottom: 10, fontSize: 16, fontWeight: "700" },
});
