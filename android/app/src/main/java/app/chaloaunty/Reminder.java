package app.chaloaunty;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.util.Calendar;

/** One call a day at the time you chose. It is set again after each ring and after a restart. */
public class Reminder extends BroadcastReceiver {
    private static SharedPreferences store(Context c) { return c.getSharedPreferences("reminder", Context.MODE_PRIVATE); }

    static void set(Context c, int minute) {
        store(c).edit().putInt("minute", minute).apply();
        schedule(c);
    }

    private static void schedule(Context c) {
        int minute = store(c).getInt("minute", -1);
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(c, 0, new Intent(c, Reminder.class).setAction("ring"), PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(ring);
        if (minute < 0 || minute >= 24 * 60) return;
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY, minute / 60);
        next.set(Calendar.MINUTE, minute % 60);
        next.set(Calendar.SECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis()) next.add(Calendar.DAY_OF_MONTH, 1);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), ring);
    }

    @Override public void onReceive(Context c, Intent i) {
        if ("ring".equals(i.getAction())) {
            NotificationManager m = c.getSystemService(NotificationManager.class);
            m.createNotificationChannel(new NotificationChannel("call", "Daily walk reminder", NotificationManager.IMPORTANCE_HIGH));
            PendingIntent go = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
            m.notify(2, new Notification.Builder(c, "call")
                .setSmallIcon(R.drawable.ic_walk)
                .setContentTitle("Chalo! Aunty is at the gate")
                .setContentText("She has news from the colony. Ten minutes, that is all.")
                .setContentIntent(go).setAutoCancel(true).build());
        }
        schedule(c);
    }
}
