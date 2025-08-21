import { MaterialIcons } from "@expo/vector-icons";
import { StyleSheet, TextInput, View } from "react-native";

interface SearchInputProps {
  text: string;
  setText: (text: string) => void;
}

const SearchInput = ({ text, setText }: SearchInputProps) => {
  return (
    <View style={styles.container}>
      <MaterialIcons name="search" size={22} color="#777" />
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={(e: string) => setText(e)}
        placeholder="Search..."
        placeholderTextColor="#777"
      />
    </View>
  );
};

export default SearchInput;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 30,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    marginTop: 11,
    marginHorizontal: 10,
    marginBottom: 7,
    height: 45,
  },
  input: {
    width: "100%",
    fontSize: 14,
  },
});
