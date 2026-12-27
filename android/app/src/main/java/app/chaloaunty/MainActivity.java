package app.chaloaunty;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.IOException;

/** Shows Chalo Aunty and keeps a walk going after the screen goes dark. */
public class MainActivity extends Activity {
    private static final int MIC = 1, NOTIFY = 2, PHOTO = 3;
    private static final int NIGHT = Color.rgb(20, 12, 30);
    static MainActivity open;

    private WebView web;
    private PermissionRequest waiting;
    private ValueCallback<Uri[]> photo;

    /** A hidden page has its timers slowed, which would break a walk, so the page is never told it is hidden. */
    private static class PocketWebView extends WebView {
        PocketWebView(Context c) { super(c); }
        @Override protected void onWindowVisibilityChanged(int visibility) { super.onWindowVisibilityChanged(View.VISIBLE); }
    }

    private static boolean ours(Uri u) {
        Uri home = Uri.parse(BuildConfig.HOME);
        return home.getScheme().equals(u.getScheme()) && home.getAuthority().equals(u.getAuthority());
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        open = this;
        web = new PocketWebView(this);
        web.setBackgroundColor(NIGHT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.addJavascriptInterface(new Pocket(), "Pocket");
        web.setWebViewClient(new WebViewClient() {
            // Only our own page may load here, so nothing else can reach the bridge or the microphone.
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (ours(r.getUrl())) return false;
                String scheme = r.getUrl().getScheme();
                if ("tel".equals(scheme)) startActivity(new Intent(Intent.ACTION_DIAL, r.getUrl()));
                else if ("https".equals(scheme)) startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, OFFLINE, "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest r) {
                boolean micOnly = r.getResources().length == 1 && PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r.getResources()[0]);
                if (!ours(r.getOrigin()) || !micOnly) { r.deny(); return; }
                if (granted(Manifest.permission.RECORD_AUDIO)) { r.grant(r.getResources()); return; }
                waiting = r;
                requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MIC);
            }
            /** The doctor's note. Android's own picker hands over the one photo you choose, so no storage permission is needed. */
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> chosen, FileChooserParams p) {
                if (photo != null) photo.onReceiveValue(null);
                photo = chosen;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PHOTO); }
                catch (ActivityNotFoundException e) { photo = null; return false; }
                return true;
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) { waiting = null; }
        });
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(NIGHT);
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);
        web.loadUrl(BuildConfig.HOME);
    }

    private boolean granted(String permission) { return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED; }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code != MIC || waiting == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) waiting.grant(waiting.getResources());
        else waiting.deny();
        waiting = null;
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PHOTO || photo == null) return;
        photo.onReceiveValue(result == RESULT_OK && data != null && data.getData() != null ? new Uri[] { data.getData() } : null);
        photo = null;
    }

    /** "End walk" on the notification. The page finishes the walk itself, so its summary is kept. */
    void end() { web.evaluateJavascript("window.dispatchEvent(new Event('pocket-end'))", null); }

    @Override public void onBackPressed() {
        if (WalkService.running) moveTaskToBack(true);
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        stopService(new Intent(this, WalkService.class));
        web.destroy();
        open = null;
        super.onDestroy();
    }

    /** What the page may ask of the phone. Called off the main thread. */
    private class Pocket {
        @JavascriptInterface public void start() {
            runOnUiThread(() -> {
                if (granted(Manifest.permission.RECORD_AUDIO)) startForegroundService(new Intent(MainActivity.this, WalkService.class));
            });
        }
        @JavascriptInterface public void stop() { runOnUiThread(() -> stopService(new Intent(MainActivity.this, WalkService.class))); }
        @JavascriptInterface public void share(String text, String mp3) {
            byte[] sound = Base64.decode(mp3, Base64.DEFAULT);
            runOnUiThread(() -> {
                try { startActivity(VoiceNote.share(MainActivity.this, text, sound)); }
                catch (IOException e) { Toast.makeText(MainActivity.this, "Your phone is full, so the note could not be saved.", Toast.LENGTH_LONG).show(); }
            });
        }
        /** Minutes after midnight, or -1 for no reminder. */
        @JavascriptInterface public void remind(int minute) {
            runOnUiThread(() -> {
                if (minute >= 0 && Build.VERSION.SDK_INT >= 33 && !granted(Manifest.permission.POST_NOTIFICATIONS))
                    requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, NOTIFY);
                Reminder.set(MainActivity.this, minute);
            });
        }
    }

    private static final String OFFLINE = "<meta name=viewport content='width=device-width'><body style='margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:32px;background:#140c1e;color:#fff3df;font:18px sans-serif'>"
        + "<h1 style='margin:0;font-size:32px'>Aunty needs the internet</h1><p style='margin:0'>Check your connection, then try again.</p>"
        + "<a href='" + BuildConfig.HOME + "' style='color:#ffc05c;padding:14px 0'>Try again</a>";
}
