package ar.visordxf;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

/** Visor DXF: una WebView sin publicidad que muestra el visor guardado en assets/index.html. */
public class MainActivity extends Activity {
    private static final int PICK = 1;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private volatile String pendingName = null;
    private volatile String pendingData = null;
    private boolean pageReady = false;
    private static final int PERM_GPS = 2;
    private LocationManager lm;
    private boolean gpsWanted = false;
    private final LocationListener gpsListener = new LocationListener() {
        @Override public void onLocationChanged(Location l) {
            js(String.format(Locale.US, "window.__gps&&window.__gps(%.9f,%.9f,%.1f)", l.getLatitude(), l.getLongitude(), l.getAccuracy()));
        }
        @Override public void onStatusChanged(String p, int s, Bundle b) { }
        @Override public void onProviderEnabled(String p) { }
        @Override public void onProviderDisabled(String p) {
            if (LocationManager.GPS_PROVIDER.equals(p)) js("window.__gpsErr&&window.__gpsErr('El GPS del celular est\u00e1 apagado: activ\u00e1 la ubicaci\u00f3n.')");
        }
    };

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private void startGps() {
        gpsWanted = true;
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, PERM_GPS);
            return;
        }
        try {
            if (lm == null) lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            lm.removeUpdates(gpsListener);
            if (!lm.isProviderEnabled(LocationManager.GPS_PROVIDER))
                js("window.__gpsErr&&window.__gpsErr('El GPS del celular est\u00e1 apagado: activ\u00e1 la ubicaci\u00f3n.')");
            lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, gpsListener);
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                Location last = lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
                if (last != null) gpsListener.onLocationChanged(last);
            }
        } catch (Exception e) {
            js("window.__gpsErr&&window.__gpsErr('No se pudo iniciar el GPS.')");
        }
    }

    private void stopGps() {
        gpsWanted = false;
        if (lm != null) lm.removeUpdates(gpsListener);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req != PERM_GPS) return;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) startGps();
        else js("window.__gpsErr&&window.__gpsErr('Sin permiso de ubicaci\u00f3n no se puede usar el GPS.')");
    }

    @Override protected void onPause() { super.onPause(); if (lm != null) lm.removeUpdates(gpsListener); }
    @Override protected void onResume() { super.onResume(); if (gpsWanted) startGps(); }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                pageReady = true;
                notifyPage();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Elegí un archivo DXF"), PICK);
                } catch (Exception e) {
                    chooser = null;
                    return false;
                }
                return true;
            }
        });
        handleIntent(getIntent());
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        Uri uri = null;
        if (Intent.ACTION_VIEW.equals(intent.getAction())) uri = intent.getData();
        else if (Intent.ACTION_SEND.equals(intent.getAction())) uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri == null) return;
        final Uri u = uri;
        new Thread(() -> {
            try (InputStream in = getContentResolver().openInputStream(u)) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                pendingData = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                pendingName = displayName(u);
                runOnUiThread(this::notifyPage);
            } catch (Exception e) {
                pendingName = null;
                pendingData = null;
            }
        }).start();
    }

    private void notifyPage() {
        if (pageReady && pendingData != null) web.evaluateJavascript("window.__check&&window.__check()", null);
    }

    private String displayName(Uri u) {
        try (Cursor c = getContentResolver().query(u, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int i = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (i >= 0) return c.getString(i);
            }
        } catch (Exception ignored) { }
        String p = u.getLastPathSegment();
        return p != null ? p : "archivo.dxf";
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != PICK || chooser == null) return;
        Uri[] r = null;
        if (res == RESULT_OK && data != null && data.getData() != null) r = new Uri[]{data.getData()};
        chooser.onReceiveValue(r);
        chooser = null;
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    private class Bridge {
        @JavascriptInterface public boolean hasPending() { return pendingData != null; }
        /** Pedido HTTP GET solo a servicios permitidos (hoy: ARBA). Responde en window.__http(id, código, base64). */
        @JavascriptInterface public void http(final String url, final String id) {
            final String sid = id.replaceAll("[^A-Za-z0-9]", "");
            new Thread(() -> {
                int code = 0;
                String b64 = "";
                try {
                    if (!url.startsWith("https://geo.arba.gov.ar/")) throw new IllegalArgumentException("host no permitido");
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(30000);
                    c.setRequestProperty("User-Agent", "VisorDXF/1.2 (Android)");
                    code = c.getResponseCode();
                    InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                    if (in != null) {
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        byte[] buf = new byte[16384];
                        int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                        in.close();
                        b64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                    }
                    c.disconnect();
                } catch (Exception e) {
                    code = 0;
                }
                js("window.__http&&window.__http('" + sid + "'," + code + ",'" + b64 + "')");
            }).start();
        }
        /** Abre un enlace geo: o https: con la app que corresponda (Maps, navegador). */
        @JavascriptInterface public void openUrl(final String url) {
            if (!(url.startsWith("geo:") || url.startsWith("https://"))) return;
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
            });
        }
        @JavascriptInterface public void startGps() { runOnUiThread(MainActivity.this::startGps); }
        @JavascriptInterface public void stopGps() { runOnUiThread(MainActivity.this::stopGps); }
        @JavascriptInterface public void copy(String t) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Coordenadas", t));
        }
        @JavascriptInterface public String pendingName() { return pendingName; }
        @JavascriptInterface public String pendingData() {
            String d = pendingData;
            pendingData = null;
            return d;
        }
    }
}
