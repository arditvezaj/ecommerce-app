import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface FilterItemProps {
  item: {
    id: string;
    title: string;
    imageUrl: string;
  };
}

const FilterItem = ({ item }: FilterItemProps) => {
  return (
    <TouchableOpacity style={styles.container}>
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      </View>
      <Text style={styles.title}>{item.title}</Text>
    </TouchableOpacity>
  );
};

export default FilterItem;

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  imageContainer: {
    backgroundColor: "#fff",
    padding: 5,
    width: 50,
    height: 50,
    borderRadius: "50%",
  },
  title: {
    fontSize: 13,
  },
  image: {
    width: 40,
    height: 40,
    borderRadius: "50%",
  },
});
