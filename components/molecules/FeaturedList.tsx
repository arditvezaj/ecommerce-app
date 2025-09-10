import { FlatList, StyleSheet, Text, View } from "react-native";
import CardItem from "./CardItem";

interface Card {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  price: number;
}

const cards = [
  {
    id: "1",
    title: "Card 1",
    description: "Description for Card 1",
    imageUrl: "https://picsum.photos/200/300",
    price: 10,
  },
  {
    id: "2",
    title: "Card 2",
    description: "Description for Card 2",
    imageUrl: "https://picsum.photos/200",
    price: 20,
  },
  {
    id: "3",
    title: "Card 3",
    description: "Description for Card 3",
    imageUrl: "https://picsum.photos/234",
    price: 30,
  },
];

const FeaturedList = () => {
  const renderItem = ({ item }: { item: Card }) => <CardItem item={item} />;
  return (
    <View>
      <Text style={styles.text}>Featured</Text>
      <FlatList
        data={cards}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={2}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
        columnWrapperStyle={{ gap: 10 }}
        scrollEnabled={false}
      />
    </View>
  );
};

export default FeaturedList;

const styles = StyleSheet.create({
  text: { marginBottom: 10, fontSize: 16, fontWeight: "700" },
});
