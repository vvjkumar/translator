import createIconSet from "@expo/vector-icons/createIconSet";
import glyphs from "./remixicon.json";
export const Icon = createIconSet(glyphs as Record<string, number>, "remixicon", require("../../assets/fonts/remixicon.ttf"));
