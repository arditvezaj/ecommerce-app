import SearchInput from "@/components/atoms/SearchInput";
import CardItem from "@/components/molecules/CardItem";
import FilterItem from "@/components/molecules/FilterItem";
import { useState } from "react";
import { FlatList, SafeAreaView, ScrollView, StyleSheet } from "react-native";

const cards = [
  {
    id: "1",
    title: "Card 1",
    description: "Description for Card 1",
    imageUrl: "https://picsum.photos/200/300",
  },
  {
    id: "2",
    title: "Card 2",
    description: "Description for Card 2",
    imageUrl: "https://picsum.photos/200",
  },
  {
    id: "3",
    title: "Card 3",
    description: "Description for Card 3",
    imageUrl: "https://picsum.photos/234",
  },
];

const categories = [
  { id: "1", title: "Category 1", imageUrl: "https://picsum.photos/40" },
  { id: "2", title: "Category 2", imageUrl: "https://picsum.photos/40" },
  { id: "3", title: "Category 3", imageUrl: "https://picsum.photos/40" },
  { id: "4", title: "Category 4", imageUrl: "https://picsum.photos/40" },
  { id: "5", title: "Category 5", imageUrl: "https://picsum.photos/40" },
  { id: "6", title: "Category 6", imageUrl: "https://picsum.photos/40" },
];

const HomeScreen = () => {
  const [searchText, setSearchText] = useState("");

  const renderItem = ({ item }: { item: any }) => <CardItem item={item} />;

  const renderItemCategory = ({ item }: { item: any }) => (
    <FilterItem item={item} />
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
      >
        {/* <Text>Hello Ardit</Text> */}
        <SearchInput text={searchText} setText={setSearchText} />
        <FlatList
          data={categories}
          renderItem={renderItemCategory}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 10, gap: 15 }}
        />
        <FlatList
          data={cards}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginHorizontal: 5,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    gap: 20,
  },
  contentContainer: {},
});
