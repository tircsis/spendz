package com.tircsis.spendz;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppLock")
public class AppLockPlugin extends Plugin {

    @PluginMethod
    public void isDeviceSecure(PluginCall call) {
        KeyguardManager km = (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
        boolean secure = km != null && km.isDeviceSecure();
        JSObject ret = new JSObject();
        ret.put("secure", secure);
        call.resolve(ret);
    }

    @PluginMethod
    public void authenticateDevice(PluginCall call) {
        KeyguardManager km = (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
        if (km == null || !km.isDeviceSecure()) {
            JSObject ret = new JSObject();
            ret.put("authenticated", false);
            ret.put("unavailable", true);
            call.resolve(ret);
            return;
        }
        String title = call.getString("title", "SpendZ");
        String description = call.getString("description", "Confirm your identity to unlock SpendZ.");
        @SuppressWarnings("deprecation")
        Intent intent = km.createConfirmDeviceCredentialIntent(title, description);
        if (intent == null) {
            JSObject ret = new JSObject();
            ret.put("authenticated", false);
            ret.put("unavailable", true);
            call.resolve(ret);
            return;
        }
        startActivityForResult(call, intent, "onAuthResult");
    }

    @ActivityCallback
    private void onAuthResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject ret = new JSObject();
        ret.put("authenticated", result.getResultCode() == Activity.RESULT_OK);
        call.resolve(ret);
    }
}
