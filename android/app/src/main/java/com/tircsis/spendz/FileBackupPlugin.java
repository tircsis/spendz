package com.tircsis.spendz;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "FileBackup")
public class FileBackupPlugin extends Plugin {
    private static final int MAX_IMPORT_BYTES = 20 * 1024 * 1024; // 20 MB cap
    private String pendingContent;
    private String pendingFilename;
    private String pendingMimeType;
    private WebView activePrintWebView;

    @PluginMethod
    public void saveTextFile(PluginCall call) {
        String content = call.getString("content");
        if (content == null) {
            call.reject("Missing file content");
            return;
        }
        String filename = call.getString("filename", "spendz-backup.json");
        String mimeType = call.getString("mimeType", "application/octet-stream");

        pendingContent = content;
        pendingFilename = filename;
        pendingMimeType = mimeType;

        try {
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(mimeType);
            intent.putExtra(Intent.EXTRA_TITLE, filename);
            startActivityForResult(call, intent, "onSaveResult");
        } catch (ActivityNotFoundException e) {
            fallbackShareFile(call, filename, mimeType, content);
        } catch (Exception e) {
            clearPending();
            call.reject("Failed to open save dialog: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void onSaveResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            clearPending();
            return;
        }
        String content = pendingContent;
        String filename = pendingFilename;
        String mimeType = pendingMimeType;
        clearPending();

        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("saved", false);
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        if (content == null) {
            call.reject("Missing pending file content");
            return;
        }

        Uri uri = data.getData();
        try {
            OutputStream os = null;
            try {
                os = getContext().getContentResolver().openOutputStream(uri, "wt");
            } catch (Exception ignored) {
                os = getContext().getContentResolver().openOutputStream(uri);
            }
            if (os == null) {
                if (filename != null && mimeType != null) {
                    fallbackShareFile(call, filename, mimeType, content);
                    return;
                }
                call.reject("Could not open output stream");
                return;
            }
            try (OutputStream stream = os) {
                stream.write(content.getBytes(StandardCharsets.UTF_8));
                stream.flush();
            }
            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("cancelled", false);
            ret.put("uri", uri.toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to write file: " + e.getMessage());
        }
    }

    private void fallbackShareFile(PluginCall call, String filename, String mimeType, String content) {
        try {
            String safeName = filename.replaceAll("[^a-zA-Z0-9._-]", "_");
            File cacheFile = new File(getContext().getCacheDir(), safeName);
            try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
                fos.write(content.getBytes(StandardCharsets.UTF_8));
                fos.flush();
            }
            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                cacheFile
            );
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType(mimeType);
            shareIntent.putExtra(Intent.EXTRA_STREAM, uri);
            shareIntent.putExtra(Intent.EXTRA_TITLE, filename);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, filename);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);

            JSObject ret = new JSObject();
            ret.put("saved", true);
            ret.put("shared", true);
            ret.put("cancelled", false);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to share file: " + e.getMessage());
        }
    }

    @PluginMethod
    public void openTextFile(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            // Use */* so .json files saved as application/octet-stream or text/plain remain selectable
            intent.setType("*/*");
            startActivityForResult(call, intent, "onOpenResult");
        } catch (Exception e) {
            call.reject("Could not open file picker: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void onOpenResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null || data.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        Uri uri = data.getData();
        try (InputStream is = getContext().getContentResolver().openInputStream(uri)) {
            if (is == null) {
                call.reject("Could not open selected file");
                return;
            }
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int total = 0;
            int read;
            while ((read = is.read(chunk)) != -1) {
                total += read;
                if (total > MAX_IMPORT_BYTES) {
                    call.reject("Selected file is too large");
                    return;
                }
                buffer.write(chunk, 0, read);
            }
            String text = new String(buffer.toByteArray(), StandardCharsets.UTF_8);
            JSObject ret = new JSObject();
            ret.put("cancelled", false);
            ret.put("content", text);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to read selected file: " + e.getMessage());
        }
    }

    @PluginMethod
    public void printHtmlReport(PluginCall call) {
        String html = call.getString("html");
        String title = call.getString("title", "SpendZ-Report");
        if (html == null || html.isEmpty()) {
            call.reject("Missing HTML content");
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                WebView webView = new WebView(activity);
                activePrintWebView = webView;
                webView.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        try {
                            PrintManager pm = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                            if (pm != null) {
                                PrintAttributes attrs = new PrintAttributes.Builder()
                                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                    .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                                    .build();
                                pm.print(
                                    title,
                                    view.createPrintDocumentAdapter(title),
                                    attrs
                                );
                            }
                            JSObject ret = new JSObject();
                            ret.put("printed", pm != null);
                            call.resolve(ret);
                        } catch (Exception e) {
                            call.reject("Print failed: " + e.getMessage());
                        } finally {
                            activePrintWebView = null;
                        }
                    }
                });
                webView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            } catch (Exception e) {
                activePrintWebView = null;
                call.reject("Could not render PDF: " + e.getMessage());
            }
        });
    }

    private void clearPending() {
        pendingContent = null;
        pendingFilename = null;
        pendingMimeType = null;
    }
}
