package com.tircsis.spendz;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import java.util.Calendar;

public class BillReminderReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "econiq_bills";
    public static final String EXTRA_ID = "notif_id";
    public static final String EXTRA_TITLE = "notif_title";
    public static final String EXTRA_BODY = "notif_body";
    public static final String EXTRA_IS_DAILY = "is_daily";
    public static final String EXTRA_HOUR = "daily_hour";
    public static final String EXTRA_MINUTE = "daily_minute";

    @Override
    public void onReceive(Context context, Intent intent) {
        int notifId = intent.getIntExtra(EXTRA_ID, 1001);
        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        boolean isDaily = intent.getBooleanExtra(EXTRA_IS_DAILY, false);
        int hour = intent.getIntExtra(EXTRA_HOUR, 20);
        int minute = intent.getIntExtra(EXTRA_MINUTE, 0);

        if (title == null || title.isEmpty()) {
            title = "SpendZ";
        }
        if (body == null) {
            body = "";
        }

        NotificationManager manager =
            (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "SpendZ",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Alertas de contas a pagar e lembrete diário.");
                manager.createNotificationChannel(channel);
            }

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                piFlags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent contentIntent = PendingIntent.getActivity(
                context,
                notifId,
                openIntent,
                piFlags
            );

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(context.getApplicationInfo().icon)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(contentIntent);

            manager.notify(notifId, builder.build());
        }

        if (isDaily) {
            rescheduleNextDay(context, notifId, title, body, hour, minute);
        }
    }

    private void rescheduleNextDay(
        Context context,
        int notifId,
        String title,
        String body,
        int hour,
        int minute
    ) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.DAY_OF_YEAR, 1);
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);

        Intent nextIntent = new Intent(context, BillReminderReceiver.class);
        nextIntent.putExtra(EXTRA_ID, notifId);
        nextIntent.putExtra(EXTRA_TITLE, title);
        nextIntent.putExtra(EXTRA_BODY, body);
        nextIntent.putExtra(EXTRA_IS_DAILY, true);
        nextIntent.putExtra(EXTRA_HOUR, hour);
        nextIntent.putExtra(EXTRA_MINUTE, minute);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pi = PendingIntent.getBroadcast(context, notifId, nextIntent, flags);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        }
    }
}
