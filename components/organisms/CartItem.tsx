import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import {
  decrementQuantity,
  incrementQuantity,
  removeFromCart,
} from "@/redux/modules/cart/slice";
import { Entypo, FontAwesome } from "@expo/vector-icons";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import {
  configureReanimatedLogger,
  ReanimatedLogLevel,
} from "react-native-reanimated";
import { useDispatch } from "react-redux";

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

interface Props {
  item: { id: string; name: string; price: number; quantity: number };
}

const CartItem = ({ item }: Props) => {
  const dispatch = useDispatch();
  const { id, name, price, quantity } = item;

  const handleIncrement = () => dispatch(incrementQuantity(id));
  const handleDecrement = () => dispatch(decrementQuantity(id));
  const handleDelete = () => dispatch(removeFromCart(id));

  const totalPrice = price * quantity;

  return (
    <ReanimatedSwipeable
      containerStyle={styles.swipeableContainer}
      childrenContainerStyle={styles.card}
      renderRightActions={() => (
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <FontAwesome name="trash" size={24} color="#fff" />
        </TouchableOpacity>
      )}
    >
      <View style={styles.content}>
        <Image
          source={require("@/assets/images/react-logo.png")}
          style={styles.image}
        />

        <View style={styles.infoSection}>
          <Text style={styles.title}>{name}</Text>
          <Text style={styles.price}>{price.toFixed(2)} €</Text>

          <View style={styles.quantityControls}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={handleDecrement}
            >
              <Entypo name="minus" size={18} color="#333" />
            </TouchableOpacity>

            <Text style={styles.quantityText}>
              {quantity < 10 ? `0${quantity}` : quantity}
            </Text>

            <TouchableOpacity
              style={styles.iconButton}
              onPress={handleIncrement}
            >
              <Entypo name="plus" size={18} color="#333" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.rightSection}>
          <Text style={styles.totalPrice}>{totalPrice.toFixed(2)} €</Text>
        </View>
      </View>
    </ReanimatedSwipeable>
  );
};

export default CartItem;

const styles = StyleSheet.create({
  swipeableContainer: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: "#E53935",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 4,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flex: 1,
  },
  image: {
    width: 85,
    height: 85,
    borderRadius: 12,
    resizeMode: "cover",
  },
  infoSection: {
    marginLeft: 14,
    flex: 1,
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#222",
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: "500",
    color: "#FF6F00",
    marginBottom: 8,
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EADDCA",
    justifyContent: "center",
    alignItems: "center",
  },
  quantityText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    minWidth: 30,
    textAlign: "center",
  },
  rightSection: {
    alignItems: "flex-end",
    justifyContent: "center",
  },
  totalPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    paddingRight: 10,
  },
  deleteButton: {
    backgroundColor: "#E53935",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
});
