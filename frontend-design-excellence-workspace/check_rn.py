"""Static checks for a React Native / Expo screen. Usage: python3 check_rn.py <file.tsx> [...]"""
import json
import re
import sys
from pathlib import Path


def check(path):
    src = "\n".join(p.read_text(errors="ignore") for p in Path(path).parent.glob("*.ts*"))
    main = Path(path).read_text(errors="ignore")
    return {
        "lines": main.count("\n"),
        "safe_area": bool(re.search(r"useSafeAreaInsets|SafeAreaView", src)),
        "safe_area_from_context": "react-native-safe-area-context" in src,
        "virtualized_list": bool(re.search(r"<(FlatList|SectionList|FlashList|Animated\.FlatList)\b", src)),
        "scrollview_map": bool(re.search(r"<ScrollView[\s\S]{0,800}\.map\(", src)),
        "reanimated": "react-native-reanimated" in src,
        "native_driver": "useNativeDriver: true" in src,
        "gesture_handler": "react-native-gesture-handler" in src,
        "haptics_calls": len(re.findall(r"Haptics\.\w+Async", src)),
        "a11y_labels": len(re.findall(r"accessibilityLabel", src)),
        "a11y_roles": len(re.findall(r"accessibilityRole", src)),
        "font_scaling_disabled": "allowFontScaling={false}" in src,
        "reduced_motion": bool(re.search(r"useReducedMotion|isReduceMotionEnabled|reduceMotion", src)),
        "hit_slop": "hitSlop" in src,
        "emoji": "".join(sorted(set(re.findall(r"[\U0001F300-\U0001FAFF☀-➿]", src)))),
        "linear_gradient": "LinearGradient" in src,
        "greeting": bool(re.search(r"Good (morning|afternoon|evening)", src)),
        "fixed_row_heights": re.findall(r"height:\s*\d{2,3}\b", src)[:6],
    }


if __name__ == "__main__":
    print(json.dumps({p: check(p) for p in sys.argv[1:]}, indent=1))
