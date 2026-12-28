package com.tircsis.spendz;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Calendar;

@CapacitorPlugin(
    name = "BillReminder",
    permissions = {
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class BillReminderPlugin extends Plugin {
    public static final int DAILY_REMINDER_ID = 90001;

    @PluginMethod
    public void scheduleReminder(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notifPermsCallback");
            return;
        }
        doSchedule(call);
    }

    @PermissionCallback
    private void notifPermsCallback(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            doSchedule(call);
        } else {
            call.reject("Notification permission denied");
        }
    }

    private void doSchedule(PluginCall call) {
        int id = call.getInt("id", 0);
        String title = call.getString("title", "SpendZ");
        String body = call.getString("body", "");
        long triggerAtMillis = call.getLong("triggerAtMillis", System.currentTimeMillis() + 5000L);
        boolean isDaily = call.getBoolean("isDaily", false);
        int hour = call.getInt("hour", 20);
        int minute = call.getInt("minute", 0);

        Context context = getContext();
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            call.reject("AlarmManager unavailable");
            return;
        }

        Intent intent = new Intent(context, BillReminderReceiver.class);
        intent.putExtra(BillReminderReceiver.EXTRA_ID, id);
        intent.putExtra(BillReminderReceiver.EXTRA_TITLE, title);
        intent.putExtra(BillReminderReceiver.EXTRA_BODY, body);
        intent.putExtra(BillReminderReceiver.EXTRA_IS_DAILY, isDaily);
        intent.putExtra(BillReminderReceiver.EXTRA_HOUR, hour);
        intent.putExtra(BillReminderReceiver.EXTRA_MINUTE, minute);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getBroadcast(context, id, intent, flags);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            } else {
                alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to schedule reminder: " + e.getMessage());
        }
    }

    @PluginMethod
    public void scheduleDailyReminder(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "dailyPermsCallback");
            return;
        }
        doScheduleDaily(call);
    }

    @PermissionCallback
    private void dailyPermsCallback(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            doScheduleDaily(call);
        } else {
            call.reject("Notification permission denied");
        }
    }

    private void doScheduleDaily(PluginCall call) {
        int hour = call.getInt("hour", 20);
        int minute = call.getInt("minute", 0);
        String title = call.getString("title", "SpendZ");
        String body = call.getString("body", "");

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, minute);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        Context context = getContext();
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) {
            call.reject("AlarmManager unavailable");
            return;
        }

        Intent intent = new Intent(context, BillReminderReceiver.class);
        intent.putExtra(BillReminderReceiver.EXTRA_ID, DAILY_REMINDER_ID);
        intent.putExtra(BillReminderReceiver.EXTRA_TITLE, title);
        intent.putExtra(BillReminderReceiver.EXTRA_BODY, body);
        intent.putExtra(BillReminderReceiver.EXTRA_IS_DAILY, true);
        intent.putExtra(BillReminderReceiver.EXTRA_HOUR, hour);
        intent.putExtra(BillReminderReceiver.EXTRA_MINUTE, minute);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getBroadcast(context, DAILY_REMINDER_ID, intent, flags);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pendingIntent);
            } else {
                alarmManager.set(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pendingIntent);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to schedule daily reminder: " + e.getMessage());
        }
    }

    @PluginMethod
    public void cancelDailyReminder(PluginCall call) {
        cancelById(DAILY_REMINDER_ID);
        call.resolve();
    }

    @PluginMethod
    public void cancelReminder(PluginCall call) {
        int id = call.getInt("id", 0);
        cancelById(id);
        call.resolve();
    }

    private void cancelById(int id) {
        Context context = getContext();
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        Intent intent = new Intent(context, BillReminderReceiver.class);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getBroadcast(context, id, intent, flags);
        if (alarmManager != null) {
            alarmManager.cancel(pendingIntent);
        }
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.cancel(id);
        }
    }
}
