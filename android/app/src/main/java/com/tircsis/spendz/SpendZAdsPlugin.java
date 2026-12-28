package com.tircsis.spendz;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Zero-dependency Capacitor bridge stub prepared for Google AdMob.
 *
 * When ready to serve live ads:
 * 1. Add `implementation 'com.google.android.gms:play-services-ads:<version>'` to android/app/build.gradle
 * 2. Replace the test APPLICATION_ID in AndroidManifest.xml with your real AdMob App ID
 * 3. Initialize MobileAds.initialize(getContext()) in initialize() and wire AdView / InterstitialAd below.
 */
@CapacitorPlugin(name = "SpendZAds")
public class SpendZAdsPlugin extends Plugin {
    private boolean initialized = false;
    private String bannerAdUnitId = "";
    private String interstitialAdUnitId = "";

    @PluginMethod
    public void initialize(PluginCall call) {
        this.bannerAdUnitId = call.getString("bannerAdUnitId", "");
        this.interstitialAdUnitId = call.getString("interstitialAdUnitId", "");
        this.initialized = true;
        JSObject ret = new JSObject();
        ret.put("initialized", true);
        ret.put("liveSdk", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void showBanner(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("shown", initialized && !bannerAdUnitId.isEmpty());
        ret.put("liveSdk", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void hideBanner(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void showInterstitial(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("shown", initialized && !interstitialAdUnitId.isEmpty());
        ret.put("liveSdk", false);
        call.resolve(ret);
    }
}
