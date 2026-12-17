import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

const WEEKLY_ID = "weekly-looks";
const CHANNEL_ID = "weekly-looks";
/** Rota aberta ao tocar na notificação. */
export const WEEKLY_LOOKS_ROUTE = "/outfit/weekly";

let handlerConfigured = false;

/** Mostra a notificação mesmo com o app aberto. */
export function configureNotificationHandler() {
  if (Platform.OS === "web" || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Agenda (ou cancela) o aviso semanal dos looks, toda segunda às 9h (RF25).
 * É uma notificação local: não precisa de servidor de push.
 * askPermission: pede a permissão se ainda não foi dada (só quando o usuário
 * liga a opção); na abertura do app, só agenda se já houver permissão.
 * Retorna true se o aviso ficou agendado.
 */
export async function syncWeeklyNotification(
  enabled: boolean,
  askPermission: boolean,
): Promise<boolean> {
  if (Platform.OS === "web") return false;

  await Notifications.cancelScheduledNotificationAsync(WEEKLY_ID).catch(
    () => {},
  );
  if (!enabled) return false;

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted" && askPermission) {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== "granted") return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Looks da semana",
      importance: AndroidImportance.DEFAULT,
    });
  }

  await Notifications.scheduleNotificationAsync({
    identifier: WEEKLY_ID,
    content: {
      title: "Seus looks da semana chegaram! 👗",
      body: "Montamos uma sugestão para cada dia com as suas peças.",
      data: { url: WEEKLY_LOOKS_ROUTE },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      channelId: CHANNEL_ID,
      weekday: 2, // 1 = domingo, 2 = segunda
      hour: 9,
      minute: 0,
    },
  });
  return true;
}
