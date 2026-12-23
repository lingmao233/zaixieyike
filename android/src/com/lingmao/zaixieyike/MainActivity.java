package com.lingmao.zaixieyike;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONTokener;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * 再捏一颗 · 脆皮捏捏 — offline WebView shell.
 *
 * The game is fully bundled under assets/www. A virtual https origin is served locally through
 * shouldInterceptRequest, so localStorage, WebAudio and Canvas work on a secure origin while the
 * app declares no INTERNET permission. Back gesture, haptics and the DIY image picker are native.
 */
public class MainActivity extends Activity {
    private static final String TAG = "NienieWeb";
    private static final String APP_HOST = "nienie.local";
    private static final String START_URL = "https://nienie.local/index.html";
    private static final int FILE_CHOOSER_REQUEST = 1001;

    private WebView webView;
    private ValueCallback<Uri[]> pendingFileChooser;
    private long lastBackPress = 0L;
    private Vibrator vibrator;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configureWindow();
        initVibrator();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(231, 199, 167));
        webView.setLongClickable(false);
        webView.setOnLongClickListener(v -> true);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(false);
        settings.setLoadWithOverviewMode(false);
        settings.setTextZoom(100);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        webView.addJavascriptInterface(new NativeBridge(), "NienieNative");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return serveLocalAsset(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return uri == null || !APP_HOST.equalsIgnoreCase(uri.getHost());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                Log.i(TAG, "page finished: " + url);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (pendingFileChooser != null) {
                    pendingFileChooser.onReceiveValue(null);
                }
                pendingFileChooser = callback;
                try {
                    Intent intent = params.createIntent();
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) {
                    pendingFileChooser = null;
                    callback.onReceiveValue(null);
                    return false;
                }
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(231, 199, 167));
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(START_URL);
        }
    }

    private void configureWindow() {
        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        window.setStatusBarColor(Color.rgb(229, 195, 161));
        window.setNavigationBarColor(Color.rgb(231, 199, 167));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            window.getDecorView().setSystemUiVisibility(flags);
        }
    }

    private void initVibrator() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager manager = (VibratorManager) getSystemService(VIBRATOR_MANAGER_SERVICE);
            vibrator = manager == null ? null : manager.getDefaultVibrator();
        } else {
            vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            webView.evaluateJavascript("window.__nienieResume && window.__nienieResume()", null);
        }
    }

    @Override
    protected void onPause() {
        if (vibrator != null) vibrator.cancel();
        if (webView != null) {
            webView.evaluateJavascript("window.__nieniePause && window.__nieniePause()", null);
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("NienieNative");
            webView.loadUrl("about:blank");
            webView.removeAllViews();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){try{return !!(window.__nienieBack && window.__nienieBack());}catch(e){return false;}})()",
                value -> {
                    if ("true".equals(value)) {
                        lastBackPress = 0L;
                        return;
                    }
                    long now = System.currentTimeMillis();
                    if (now - lastBackPress < 2200L) {
                        lastBackPress = 0L;
                        finish();
                    } else {
                        lastBackPress = now;
                        Toast.makeText(MainActivity.this, "再按一次返回桌面", Toast.LENGTH_SHORT).show();
                    }
                });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (pendingFileChooser != null) {
                Uri[] results = null;
                if (resultCode == RESULT_OK && data != null) {
                    if (data.getClipData() != null) {
                        int count = Math.min(data.getClipData().getItemCount(), 1);
                        results = new Uri[count];
                        for (int i = 0; i < count; i++) {
                            results[i] = data.getClipData().getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        results = new Uri[]{ data.getData() };
                    }
                }
                pendingFileChooser.onReceiveValue(results);
                pendingFileChooser = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private WebResourceResponse serveLocalAsset(Uri uri) {
        if (uri == null || uri.getHost() == null || !APP_HOST.equalsIgnoreCase(uri.getHost())) {
            return null;
        }
        String path = uri.getPath();
        if (path == null || path.isEmpty() || "/".equals(path)) {
            path = "/index.html";
        }
        while (path.startsWith("/")) path = path.substring(1);
        if (path.isEmpty() || path.contains("..")) {
            return textResponse(404, "Not found");
        }
        try {
            InputStream stream = getAssets().open("www/" + path);
            return new WebResourceResponse(mimeFor(path), "utf-8", stream);
        } catch (IOException e) {
            Log.w(TAG, "asset not found: " + path);
            return textResponse(404, "Not found");
        }
    }

    private WebResourceResponse textResponse(int status, String message) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("text/plain", "utf-8", status, status == 404 ? "Not Found" : "OK",
                headers, new ByteArrayInputStream(message.getBytes(StandardCharsets.UTF_8)));
    }

    private static String mimeFor(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".webmanifest")) return "application/manifest+json";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".css")) return "text/css";
        return "application/octet-stream";
    }

    /** JS bridge: keeps Android's native vibration motor in sync with the game's haptic layer. */
    private class NativeBridge {
        @JavascriptInterface
        public void vibrate(final String pattern) {
            runOnUiThread(() -> doVibrate(pattern));
        }

        @JavascriptInterface
        public String getPlatform() {
            return "android-webview";
        }
    }

    private void doVibrate(String pattern) {
        if (vibrator == null) return;
        try {
            if (!vibrator.hasVibrator()) return;
            Object parsed = new JSONTokener(pattern == null ? "0" : pattern).nextValue();
            if (parsed instanceof Number) {
                long ms = Math.max(0L, ((Number) parsed).longValue());
                if (ms <= 0L) {
                    vibrator.cancel();
                } else {
                    vibrator.vibrate(VibrationEffect.createOneShot(Math.min(ms, 5000L),
                            VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } else if (parsed instanceof JSONArray) {
                JSONArray array = (JSONArray) parsed;
                if (array.length() > 128) return;
                // Web vibration starts ON. Android waveforms start OFF, so
                // prepend a zero delay to keep the crack aligned with touch.
                long[] timings = new long[array.length() + 1];
                long total = 0L;
                for (int i = 0; i < array.length(); i++) {
                    long duration = Math.max(0L, array.optLong(i, 0L));
                    if (duration > 8000L - total) return;
                    timings[i + 1] = duration;
                    total += duration;
                }
                if (total == 0L) {
                    vibrator.cancel();
                    return;
                }
                vibrator.vibrate(VibrationEffect.createWaveform(timings, -1));
            }
        } catch (Exception ignored) {
            // Haptics are optional; a malformed pattern must never crash the game.
        }
    }
}
