import { useRef } from "react";
import { Dimensions, Image, StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import Carousel, {
  ICarouselInstance,
  Pagination,
} from "react-native-reanimated-carousel";

const data = [
  { id: "1", title: "Category 1", imageUrl: "https://picsum.photos/40" },
  { id: "2", title: "Category 2", imageUrl: "https://picsum.photos/40" },
  { id: "3", title: "Category 3", imageUrl: "https://picsum.photos/40" },
  { id: "4", title: "Category 4", imageUrl: "https://picsum.photos/40" },
  { id: "5", title: "Category 5", imageUrl: "https://picsum.photos/40" },
  { id: "6", title: "Category 6", imageUrl: "https://picsum.photos/40" },
];
const width = Dimensions.get("window").width - 10;

const HomeCarousel = () => {
  const ref = useRef<ICarouselInstance>(null);
  const progress = useSharedValue<number>(0);

  const onPressPagination = (index: number) => {
    ref.current?.scrollTo({
      count: index - progress.value,
      animated: true,
    });
  };
  return (
    <View style={styles.container}>
      <Carousel
        ref={ref}
        width={width}
        height={width / 2.5}
        data={data}
        onProgressChange={progress}
        renderItem={({ item }) => (
          <View style={styles.imageContainer}>
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.image}
              resizeMode="cover"
            />
          </View>
        )}
      />
      <Pagination.Basic
        progress={progress}
        data={data}
        dotStyle={styles.dotStyle}
        containerStyle={styles.paginationContainer}
        onPress={onPressPagination}
      />
    </View>
  );
};

export default HomeCarousel;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  imageContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#efefef",
    borderRadius: 16,
    justifyContent: "center",
  },
  image: {
    width: "97%",
    height: "100%",
    borderRadius: 16,
  },
  paginationContainer: { gap: 5, marginTop: 10 },
  dotStyle: {
    backgroundColor: "#b2b2b2ff",
    borderRadius: 50,
    width: 8,
    height: 8,
  },
});
