import { Image, StyleSheet, Text, TouchableOpacity } from "react-native";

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
      <Image
        source={{ uri: item.imageUrl }}
        style={styles.image}
        resizeMode="cover"
      />
      <Text style={styles.title}>{item.title}</Text>
    </TouchableOpacity>
  );
};

export default FilterItem;

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  title: {
    fontSize: 13,
  },
  image: {
    width: 50,
    height: 50,
    borderRadius: "50%",
    borderWidth: 5,
    borderColor: "#fff",
  },
});
