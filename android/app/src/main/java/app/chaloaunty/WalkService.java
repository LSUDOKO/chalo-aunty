package app.chaloaunty;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** Android only lets an app use the microphone behind a dark screen while a notification says so. */
public class WalkService extends Service {
    private static final String END = "end";
    static boolean running;
    private PowerManager.WakeLock awake;

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        if (intent != null && END.equals(intent.getAction())) {
            if (MainActivity.open != null) MainActivity.open.end();
            else stopSelf();
            return START_NOT_STICKY;
        }
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("walk", "Walk in progress", NotificationManager.IMPORTANCE_LOW));
        PendingIntent back = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        PendingIntent end = PendingIntent.getService(this, 1, new Intent(this, WalkService.class).setAction(END), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, "walk")
            .setSmallIcon(R.drawable.ic_walk)
            .setContentTitle("Aunty is walking with you")
            .setContentText("The microphone is on. Put the phone in your pocket.")
            .setContentIntent(back)
            .setOngoing(true)
            .setUsesChronometer(true)
            .addAction(new Notification.Action.Builder(null, "End walk", end).build())
            .build();
        int types = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK | (Build.VERSION.SDK_INT >= 30 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0);
        startForeground(1, n, types);
        running = true;
        if (awake == null) {
            awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "chaloaunty:walk");
            awake.acquire(45 * 60_000L); // longer than the longest walk, so a crash cannot drain the battery all night
        }
        return START_NOT_STICKY;
    }

    @Override public void onTaskRemoved(Intent root) { stopSelf(); }
    @Override public void onDestroy() {
        running = false;
        if (awake != null && awake.isHeld()) awake.release();
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
