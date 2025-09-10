import SearchInput from "@/components/atoms/SearchInput";
import CategoriesList from "@/components/molecules/CategoriesList";
import FeaturedList from "@/components/molecules/FeaturedList";
import HomeCarousel from "@/components/molecules/HomeCarousel";
import { useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const HomeScreen = () => {
  const [searchText, setSearchText] = useState("");

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.text}>Welcome, Ardit</Text>
        <SearchInput text={searchText} setText={setSearchText} />
        <CategoriesList />
        <HomeCarousel />
        <FeaturedList />
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginHorizontal: 10,
  },
  scrollViewContent: {
    gap: 15,
    paddingBottom: 60,
  },
  text: { fontSize: 20, fontWeight: "700" },
});
