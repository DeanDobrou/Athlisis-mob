import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Pressable, Text, View } from "react-native";

import { Field, useFieldBox } from "@/components/field";
import { longDate, today } from "@/lib/dates";
import { typography, useColors } from "@/lib/theme";

/**
 * A labelled past date, picked with the system date picker, with the server's
 * `error` for it underneath. `value` is YYYY-MM-DD or null.
 */
export function DateField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string | null;
  onChange: (day: string) => void;
  error?: string | null;
}) {
  const colors = useColors();
  const box = useFieldBox({ error });
  // Noon keeps the day the same in every timezone the picker might convert through.
  const date = new Date(`${value ?? "1990-01-01"}T12:00:00`);
  const latest = new Date();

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
