import { useTranslations } from "@kipivo/i18n";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { NativeTabs } from "expo-router/native-tabs";
import { DeviceFilterProvider } from "../../device-picker";
import { useTheme } from "../../theme";

export const unstable_settings = { initialRouteName: "tasks" };

export default function TabsLayout() {
  const t = useTranslations("app");
  const theme = useTheme();
  return (
    <DeviceFilterProvider>
      <NativeTabs
        backgroundColor={theme.panel}
        tintColor={theme.accent}
        labelVisibilityMode="labeled"
        disableTransparentOnScrollEdge
        backBehavior="initialRoute"
      >
        <NativeTabs.Trigger name="tasks">
          <NativeTabs.Trigger.Label>{t("mobileTasks")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf="checklist"
            src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name="checklist" />}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="routines">
          <NativeTabs.Trigger.Label>{t("mobileRoutines")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf="clock"
            src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name="schedule" />}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="discover">
          <NativeTabs.Trigger.Label>{t("mobileDiscover")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf="safari"
            src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name="explore" />}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="me">
          <NativeTabs.Trigger.Label>{t("mobileMe")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf="person.crop.circle"
            src={<NativeTabs.Trigger.VectorIcon family={MaterialIcons} name="account-circle" />}
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    </DeviceFilterProvider>
  );
}
