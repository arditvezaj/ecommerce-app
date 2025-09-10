import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { addFavorite, removeFavorite } from "@/redux/modules/favorites/slice";
import { AntDesign } from "@expo/vector-icons";
import { router } from "expo-router";
import { Image, StyleSheet, Text, TouchableOpacity } from "react-native";

interface CardItemProps {
  item: {
    id: string;
    title: string;
    description: string;
    imageUrl: string;
    price: number;
  };
}

const CardItem = ({ item }: CardItemProps) => {
  const { id, title, description, imageUrl, price } = item;
  const isFavorite = useAppSelector((state) =>
    state.favorites.ids.includes(id)
  );
  const dispatch = useAppDispatch();

  const toggleFavorite = () => {
    dispatch(isFavorite ? removeFavorite({ id }) : addFavorite({ id }));
  };

  const navigateToDetails = () => {
    router.push({
      pathname: "/item-details",
      params: { id, title, description, imageUrl, price },
    });
  };

  return (
    <TouchableOpacity style={styles.container} onPress={navigateToDetails}>
      <Image source={{ uri: imageUrl }} style={styles.image} />
      <TouchableOpacity style={styles.heart} onPress={toggleFavorite}>
        <AntDesign
          name={isFavorite ? "heart" : "heart"}
          size={20}
          color="#990f02"
        />
      </TouchableOpacity>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </TouchableOpacity>
  );
};
export default CardItem;

const styles = StyleSheet.create({
  container: {
    width: "48.5%",
    backgroundColor: "#fff",
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  image: {
    width: "100%",
    height: 120,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: "bold",
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  description: {
    padding: 12,
    paddingTop: 0,
    fontSize: 13,
    color: "#666",
  },
  heart: {
    position: "absolute",
    top: 5,
    right: 5,
    zIndex: 10,
    padding: 5,
    backgroundColor: "#fff",
    borderRadius: 50,
  },
});
