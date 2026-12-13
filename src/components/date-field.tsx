import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Pressable, View } from "react-native";

import { Field, useFieldBox } from "@/components/field";
import { Text } from "@/components/text";
import { longDate, today } from "@/lib/dates";
import { typography, useColors } from "@/lib/theme";

/**
 * A labelled date, picked with the system date picker between `min` and `max`,
 * with the server's `error` for it underneath. Days are YYYY-MM-DD; a null
 * `value` reads as empty.
 */
export function DateField({
  label,
  value,
  onChange,
  min,
  max,
  error,
}: {
  label: string;
  value: string | null;
  onChange: (day: string) => void;
  min?: string;
  max?: string;
  error?: string | null;
}) {
  const colors = useColors();
  const box = useFieldBox({ error });
  // Noon keeps the day the same in every timezone the picker might convert through.
  const at = (day: string) => new Date(`${day}T12:00:00`);
  const date = at(value ?? "1990-01-01");
  const earliest = min ? at(min) : undefined;
  const latest = max ? at(max) : undefined;

  return (
    <Field label={label} error={error}>
      {process.env.EXPO_OS === "ios" ? (
        <View style={box}>
          <DateTimePicker
            accessibilityLabel={label}
            value={date}
            mode="date"
            display="compact"
            locale="el-GR"
            minimumDate={earliest}
            maximumDate={latest}
            accentColor={colors.primary}
            onChange={(_, picked) => picked && onChange(today(picked))}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${value ? longDate(value) : "κενό"}`}
          onPress={() =>
            DateTimePickerAndroid.open({
              value: date,
              mode: "date",
              minimumDate: earliest,
              maximumDate: latest,
              onChange: (event, picked) => {
                if (event.type === "set" && picked) onChange(today(picked));
              },
            })
          }
          style={box}
        >
          <Text style={[typography.body, { color: value ? colors.text : colors.textMuted }]}>
            {value ? longDate(value) : "Διάλεξε ημερομηνία"}
          </Text>
        </Pressable>
      )}
    </Field>
  );
}
