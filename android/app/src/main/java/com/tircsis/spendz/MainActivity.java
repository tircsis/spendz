package com.tircsis.spendz;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ReceiptCameraPlugin.class);
        registerPlugin(BillReminderPlugin.class);
        registerPlugin(SpendZAdsPlugin.class);
        registerPlugin(FileBackupPlugin.class);
        registerPlugin(AppLockPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
