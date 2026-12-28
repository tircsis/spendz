package com.tircsis.spendz;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;

@CapacitorPlugin(
    name = "ReceiptCamera",
    permissions = {
        @Permission(alias = "camera", strings = { Manifest.permission.CAMERA })
    }
)
public class ReceiptCameraPlugin extends Plugin {
    private static final int MAX_DIMENSION = 1600;
    private File currentPhotoFile;

    @PluginMethod
    public void capturePhoto(PluginCall call) {
        String source = call.getString("source", "camera");
        if ("gallery".equals(source)) {
            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.setType("image/*");
            startActivityForResult(call, intent, "onGalleryResult");
            return;
        }

        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "cameraPermsCallback");
        } else {
            launchCamera(call);
        }
    }

    @PermissionCallback
    private void cameraPermsCallback(PluginCall call) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            launchCamera(call);
        } else {
            call.reject("Camera permission denied");
        }
    }

    private void launchCamera(PluginCall call) {
        try {
            currentPhotoFile = new File(
                getContext().getCacheDir(),
                "receipt_" + System.currentTimeMillis() + ".jpg"
            );
            Uri photoUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                currentPhotoFile
            );
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
            intent.addFlags(
                Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION
            );
            startActivityForResult(call, intent, "onCameraResult");
        } catch (Exception e) {
            call.reject("Could not open camera: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void onCameraResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || currentPhotoFile == null || !currentPhotoFile.exists()) {
            call.reject("cancelled");
            return;
        }

        try (InputStream is = new FileInputStream(currentPhotoFile)) {
            String dataUrl = encodeStreamToDataUrl(is);
            // Best-effort cleanup of temp file
            //noinspection ResultOfMethodCallIgnored
            currentPhotoFile.delete();
            currentPhotoFile = null;
            JSObject ret = new JSObject();
            ret.put("dataUrl", dataUrl);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to read captured photo: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void onGalleryResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            call.reject("cancelled");
            return;
        }

        Uri uri = data.getData();
        try (InputStream is = getContext().getContentResolver().openInputStream(uri)) {
            if (is == null) {
                call.reject("Could not open selected image");
                return;
            }
            String dataUrl = encodeStreamToDataUrl(is);
            JSObject ret = new JSObject();
            ret.put("dataUrl", dataUrl);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to read selected image: " + e.getMessage());
        }
    }

    private String encodeStreamToDataUrl(InputStream is) {
        Bitmap bitmap = BitmapFactory.decodeStream(is);
        if (bitmap == null) {
            throw new IllegalStateException("Unable to decode image bitmap");
        }

        int width = bitmap.getWidth();
        int height = bitmap.getHeight();
        int maxSide = Math.max(width, height);
        Bitmap processed = bitmap;
        if (maxSide > MAX_DIMENSION) {
            float scale = (float) MAX_DIMENSION / maxSide;
            int targetW = Math.round(width * scale);
            int targetH = Math.round(height * scale);
            processed = Bitmap.createScaledBitmap(bitmap, targetW, targetH, true);
            if (processed != bitmap) {
                bitmap.recycle();
            }
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        processed.compress(Bitmap.CompressFormat.JPEG, 85, baos);
        processed.recycle();
        byte[] bytes = baos.toByteArray();
        String base64 = Base64.encodeToString(bytes, Base64.NO_WRAP);
        return "data:image/jpeg;base64," + base64;
    }
}
