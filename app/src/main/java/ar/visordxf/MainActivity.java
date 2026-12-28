package ar.visordxf;

import android.graphics.Bitmap;
import android.graphics.Matrix;
import android.graphics.pdf.PdfRenderer;
import android.os.ParcelFileDescriptor;
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions;
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning;
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult;
import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.WindowManager;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedInputStream;
import java.io.Closeable;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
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
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

/** Herramientas de agrimensura · Joaquín M. Otero, Ingeniero Agrimensor.
 *  WebView sin publicidad con el visor (assets/index.html) + GPS, receptor RTK por Bluetooth/WiFi, exportar y compartir. */
public class MainActivity extends Activity {
    private static final int PICK = 1;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private volatile String pendingName = null;
    private volatile String pendingData = null;
    private boolean pageReady = false;
    private Fotos fotos;
    private static final String HOST_FOTOS = "foto.visordxf";
    private static final int PERM_GPS = 2;
    private static final int GUARDAR = 3;
    private static final int ADJUNTAR = 4;
    private static final int PERM_BT = 5;
    private static final int FOTO = 6;
    private static final String FOTO_CAM = "foto-croquis.jpg";
    private Letra letra;
    private Uri fotoCam = null;
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private byte[] guardarDatos = null;
    private final ArrayList<File> adjuntos = new ArrayList<>();
    /* receptor RTK */
    private volatile boolean rxWanted = false;
    private volatile int rxGen = 0;
    private volatile Closeable rxSock = null;
    private LocationManager lm;
    private boolean gpsWanted = false;
    private final LocationListener gpsListener = new LocationListener() {
        @Override public void onLocationChanged(Location l) {
            js(String.format(Locale.US, "window.__gps&&window.__gps(%.9f,%.9f,%.1f,%s)", l.getLatitude(), l.getLongitude(), l.getAccuracy(), l.hasAltitude() ? String.format(Locale.US, "%.1f", l.getAltitude()) : "null"));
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


    /* ======================= receptor RTK (NMEA por Bluetooth o TCP/WiFi) ======================= */
    private void recep(String st, String m) {
        js("window.__recep&&window.__recep(" + JSONObject.quote(st) + "," + JSONObject.quote(m == null ? "" : m) + ")");
    }

    private void rxClose() {
        rxWanted = false;
        rxGen++;
        cerrarSock();
    }

    private void cerrarSock() {
        Closeable c = rxSock;
        rxSock = null;
        if (c != null) try { c.close(); } catch (Exception ignored) { }
    }

    private void rxConnect(final String kind, final String addr, final int port) {
        rxClose();
        rxWanted = true;
        final int gen = ++rxGen;
        new Thread(() -> {
            while (rxWanted && gen == rxGen) {
                try {
                    recep("conectando", "bt".equals(kind) ? "Conectando por Bluetooth…" : "Conectando a " + addr + ":" + port + "…");
                    InputStream in = "bt".equals(kind) ? abrirBt(addr) : abrirTcp(addr, port);
                    if (gen != rxGen) break;
                    recep("conectado", "");
                    leerNmea(in, gen);
                } catch (Exception e) {
                    if (gen == rxGen && rxWanted) recep("error", motivo(e, kind) + " Reintentando…");
                }
                cerrarSock();
                if (!rxWanted || gen != rxGen) break;
                try { Thread.sleep(3000); } catch (InterruptedException ignored) { }
            }
        }).start();
    }

    private String motivo(Exception e, String kind) {
        String m = e.getMessage() == null ? "" : e.getMessage();
        if (m.startsWith("!")) return m.substring(1);
        if ("bt".equals(kind)) return "No se pudo conectar con el receptor por Bluetooth (¿está encendido y libre? ¿la controladora está desconectada?).";
        return "No se pudo conectar por WiFi (¿el celular está en la red del receptor? ¿IP y puerto correctos? ¿salida NMEA TCP activa?).";
    }

    @SuppressLint("MissingPermission")
    private InputStream abrirBt(String addr) throws Exception {
        if (Build.VERSION.SDK_INT >= 31 && checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED)
            throw new IOException("!Falta el permiso de Dispositivos cercanos (Bluetooth).");
        BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter ad = bm == null ? null : bm.getAdapter();
        if (ad == null) throw new IOException("!Este celular no tiene Bluetooth.");
        if (!ad.isEnabled()) throw new IOException("!El Bluetooth está apagado.");
        BluetoothDevice d = ad.getRemoteDevice(addr);
        BluetoothSocket s;
        try {
            s = d.createRfcommSocketToServiceRecord(SPP);
            rxSock = s;
            s.connect();
        } catch (IOException e1) {
            cerrarSock();
            try {
                s = d.createInsecureRfcommSocketToServiceRecord(SPP);
                rxSock = s;
                s.connect();
            } catch (IOException e2) {
                cerrarSock();
                s = (BluetoothSocket) d.getClass().getMethod("createRfcommSocket", int.class).invoke(d, 1);
                rxSock = s;
                s.connect();
            }
        }
        return s.getInputStream();
    }

    private InputStream abrirTcp(String host, int port) throws Exception {
        Socket s = null;
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm != null) {
            for (Network n : cm.getAllNetworks()) {
                NetworkCapabilities c = cm.getNetworkCapabilities(n);
                if (c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                    s = n.getSocketFactory().createSocket();  // usa la WiFi del receptor aunque no tenga internet
                    break;
                }
            }
        }
        if (s == null) s = new Socket();
        rxSock = s;
        s.connect(new InetSocketAddress(host, port), 8000);
        s.setSoTimeout(15000);
        return s.getInputStream();
    }

    private void leerNmea(InputStream raw, int gen) throws IOException {
        BufferedInputStream in = new BufferedInputStream(raw, 4096);
        StringBuilder linea = new StringBuilder(), lote = new StringBuilder();
        long ultimo = 0;
        int b;
        while (gen == rxGen && (b = in.read()) >= 0) {
            if (b == '\n') {
                if (linea.length() > 6 && linea.charAt(0) == '$') lote.append(linea).append('\n');
                linea.setLength(0);
                long t = System.currentTimeMillis();
                if (lote.length() > 0 && t - ultimo > 150) {
                    js("window.__nmea&&window.__nmea(" + JSONObject.quote(lote.toString()) + ")");
                    lote.setLength(0);
                    ultimo = t;
                }
            } else if (b == '$') {
                linea.setLength(0);
                linea.append('$');
            } else if (b >= 32 && b < 127 && linea.length() > 0 && linea.length() < 200) {
                linea.append((char) b);
            }
        }
        throw new IOException("conexión cerrada");
    }

    @SuppressLint("MissingPermission")
    private String btList() {
        if (Build.VERSION.SDK_INT >= 31 && checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
            runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.BLUETOOTH_CONNECT}, PERM_BT));
            return "PERMISO";
        }
        BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter ad = bm == null ? null : bm.getAdapter();
        if (ad == null) return "SIN_BT";
        if (!ad.isEnabled()) return "APAGADO";
        JSONArray a = new JSONArray();
        try {
            for (BluetoothDevice d : ad.getBondedDevices()) {
                JSONObject o = new JSONObject();
                o.put("name", d.getName() == null ? "" : d.getName());
                o.put("addr", d.getAddress());
                a.put(o);
            }
        } catch (Exception ignored) { }
        return a.toString();
    }

    /* ======================= archivos: compartir, guardar, abrir, adjuntos ======================= */
    static String mimeDe(String n) {
        String l = n.toLowerCase(Locale.ROOT);
        if (l.endsWith(".kml")) return "application/vnd.google-earth.kml+xml";
        if (l.endsWith(".csv")) return "text/csv";
        if (l.endsWith(".dxf")) return "application/dxf";
        if (l.endsWith(".pdf")) return "application/pdf";
        if (l.endsWith(".jpg") || l.endsWith(".jpeg")) return "image/jpeg";
        if (l.endsWith(".png")) return "image/png";
        if (l.endsWith(".webp")) return "image/webp";
        if (l.endsWith(".txt")) return "text/plain";
        String m = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(l.substring(l.lastIndexOf('.') + 1));
        return m != null ? m : "application/octet-stream";
    }

    private static String limpio(String n) {
        String s = n.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return s.isEmpty() ? "archivo" : s;
    }

    private File escribir(String nombre, byte[] datos) throws IOException {
        File f = new File(Archivos.carpeta(this), limpio(nombre));
        try (OutputStream o = new FileOutputStream(f)) { o.write(datos); }
        return f;
    }

    private static byte[] utf8(String t) { return t.getBytes(StandardCharsets.UTF_8); }

    private void exportado(boolean ok, String m) {
        js("window.__exportado&&window.__exportado(" + ok + "," + JSONObject.quote(m) + ")");
    }

    private void compartir(String nombre, String mime, byte[] datos) {
        try {
            File f = escribir(nombre, datos);
            Uri u = Archivos.uri(f);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(mime);
            i.putExtra(Intent.EXTRA_STREAM, u);
            i.putExtra(Intent.EXTRA_SUBJECT, nombre);
            i.setClipData(ClipData.newRawUri(nombre, u));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(i, "Compartir " + nombre));
        } catch (Exception e) { exportado(false, "No se pudo compartir el archivo."); }
    }

    private void abrirArchivo(String nombre, String mime, String texto) {
        try {
            File f = escribir(nombre, utf8(texto));
            Uri u = Archivos.uri(f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, mime);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent earth = new Intent(i).setPackage("com.google.earth");
            try { startActivity(earth); }
            catch (Exception e1) {
                try { startActivity(Intent.createChooser(i, "Abrir " + nombre)); }
                catch (Exception e2) { exportado(false, "No hay una app para abrir KML: instalá Google Earth."); }
            }
        } catch (Exception e) { exportado(false, "No se pudo abrir el archivo."); }
    }

    private void guardar(String nombre, String mime, byte[] datos) {
        guardarDatos = datos;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(mime);
        i.putExtra(Intent.EXTRA_TITLE, limpio(nombre));
        try { startActivityForResult(i, GUARDAR); } catch (Exception e) { exportado(false, "No se pudo abrir el selector de carpetas."); }
    }

    private void destino(String d, String nombre, String mime, byte[] datos) {
        if ("cel".equals(d) && Build.VERSION.SDK_INT >= 29) aDescargas(nombre, mime, new java.io.ByteArrayInputStream(datos));
        else if ("drive".equals(d)) runOnUiThread(() -> aDrive(nombre, mime, datos));
        else runOnUiThread(() -> guardar(nombre, mime, datos));
    }

    /** Si ya hay un archivo con ese nombre, Android le agrega un número: nunca se reemplaza. */
    @android.annotation.TargetApi(29)
    private void aDescargas(String nombre, String mime, InputStream datos) {
        android.content.ContentValues v = new android.content.ContentValues();
        v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, limpio(nombre));
        v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, "Download/Agrimensura");
        v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = null;
        try {
            u = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new IOException();
            try (OutputStream o = getContentResolver().openOutputStream(u)) { Fotos.copiar(datos, o); }
            v.clear();
            v.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0);
            getContentResolver().update(u, v, null, null);
            exportado(true, "Guardado en Descargas, carpeta Agrimensura");
        } catch (Exception e) {
            if (u != null) try { getContentResolver().delete(u, null, null); } catch (Exception ignored) { }
            exportado(false, "No se pudo guardar en el celular.");
        }
    }

    private void aDrive(String nombre, String mime, byte[] datos) {
        try {
            Uri u = Archivos.uri(escribir(nombre, datos));
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(mime);
            i.setPackage("com.google.android.apps.docs");
            i.putExtra(Intent.EXTRA_STREAM, u);
            i.putExtra(Intent.EXTRA_SUBJECT, limpio(nombre));
            i.putExtra(Intent.EXTRA_TITLE, limpio(nombre));
            i.setClipData(ClipData.newRawUri(nombre, u));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(i);
        } catch (android.content.ActivityNotFoundException e) { exportado(false, "Para guardar en el Drive hace falta la app de Google Drive en este celular."); }
        catch (Exception e) { exportado(false, "No se pudo enviar al Drive."); }
    }

    private void elegirAdjuntos() {
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "application/pdf"});
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(Intent.createChooser(i, "Adjuntar la devolución"), ADJUNTAR); } catch (Exception ignored) { }
    }

    private void copiarAdjuntos(Intent data) {
        ArrayList<Uri> us = new ArrayList<>();
        if (data.getClipData() != null) for (int k = 0; k < data.getClipData().getItemCount(); k++) us.add(data.getClipData().getItemAt(k).getUri());
        else if (data.getData() != null) us.add(data.getData());
        new Thread(() -> {
            for (Uri u : us) {
                String n = limpio(displayName(u));
                File f = new File(Archivos.carpeta(this), "adj-" + System.currentTimeMillis() % 100000 + "-" + n);
                try (InputStream in = getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(f)) {
                    byte[] buf = new byte[65536];
                    int r;
                    while ((r = in.read(buf)) > 0) o.write(buf, 0, r);
                    adjuntos.add(f);
                } catch (Exception ignored) { }
            }
            JSONArray a = new JSONArray();
            for (File f : adjuntos) a.put(f.getName().replaceFirst("^adj-\\d+-", ""));
            js("window.__adjuntos&&window.__adjuntos(" + JSONObject.quote(a.toString()) + ")");
        }).start();
    }

    /** Manda la devolución (texto + adjuntos) a la app de Claude; si no está instalada, abre el menú de compartir. */
    private void enviarAClaude(String texto) {
        Intent i;
        ArrayList<Uri> us = new ArrayList<>();
        for (File f : adjuntos) if (f.exists()) us.add(Archivos.uri(f));
        if (us.isEmpty()) {
            i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
        } else {
            i = new Intent(us.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
            i.setType(us.size() == 1 ? mimeDe(us.get(0).getLastPathSegment()) : "*/*");
            if (us.size() == 1) i.putExtra(Intent.EXTRA_STREAM, us.get(0));
            else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, us);
            ClipData cd = ClipData.newRawUri("adjunto", us.get(0));
            for (int k = 1; k < us.size(); k++) cd.addItem(new ClipData.Item(us.get(k)));
            i.setClipData(cd);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        }
        i.putExtra(Intent.EXTRA_TEXT, texto);
        i.putExtra(Intent.EXTRA_SUBJECT, "Devolución de trámite");
        Intent claude = new Intent(i).setPackage("com.anthropic.claude");
        try { startActivity(claude); }
        catch (Exception e) {
            try { startActivity(Intent.createChooser(i, "Enviar la devolución a Claude")); } catch (Exception ignored) { }
        }
        adjuntos.clear();
    }

    private void abrirWhatsapp(String numero) {
        String n = numero == null ? "" : numero.replaceAll("[^0-9]", "");
        for (String p : new String[]{"com.whatsapp.w4b", "com.whatsapp"}) {
            Intent i = n.isEmpty() ? getPackageManager().getLaunchIntentForPackage(p)
                    : new Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + n)).setPackage(p);
            if (i == null) continue;
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { startActivity(i); return; } catch (Exception ignored) { }
        }
        js("window.__sinWhatsapp&&window.__sinWhatsapp()");
    }

    /** Pedido de texto a la app de Claude (Fotogrametría); si no está instalada, abre el menú de compartir. */
    private void pedirAClaude(String texto) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, texto);
        try { startActivity(new Intent(i).setPackage("com.anthropic.claude")); }
        catch (Exception e) {
            try { startActivity(Intent.createChooser(i, "Enviar el pedido a Claude")); } catch (Exception ignored) { }
        }
    }

    /* ======================= HTTP POST (Notion) ======================= */
    private void httpPost(final String url, final String headers, final String body, final String id) {
        final String sid = id.replaceAll("[^A-Za-z0-9]", "");
        new Thread(() -> {
            int code = 0;
            String b64 = "";
            try {
                if (!url.startsWith("https://api.notion.com/")) throw new IllegalArgumentException("host no permitido");
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                c.setRequestMethod("POST");
                c.setDoOutput(true);
                JSONObject h = new JSONObject(headers);
                Iterator<String> it = h.keys();
                while (it.hasNext()) { String k = it.next(); c.setRequestProperty(k, h.getString(k)); }
                try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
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

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == PERM_BT) { js("window.__btPerm&&window.__btPerm()"); return; }
        if (req != PERM_GPS) return;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) startGps();
        else js("window.__gpsErr&&window.__gpsErr('Sin permiso de ubicaci\u00f3n no se puede usar el GPS.')");
    }

    @Override protected void onPause() { super.onPause(); if (lm != null) lm.removeUpdates(gpsListener); if (sensores != null) sensores.unregisterListener(brujulaOye); }
    @Override protected void onResume() { super.onResume(); if (gpsWanted) startGps(); if (brujulaOn) prenderBrujula(); }
    @Override protected void onDestroy() { rxClose(); super.onDestroy(); }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        fotos = new Fotos(getCacheDir());
        letra = new Letra(this::js);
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
            /** Mosaicos de las fotos del plano: https://foto.visordxf/id/nivel/x/y (no sale a internet). */
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
                if (!HOST_FOTOS.equals(q.getUrl().getHost())) return null;
                InputStream in = fotos.tesela(q.getUrl().getPath());
                if (in == null) return new WebResourceResponse("text/plain", "utf-8", 404, "No encontrado", null, new java.io.ByteArrayInputStream(new byte[0]));
                return new WebResourceResponse("image/jpeg", null, in);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                String[] tipos = p.getAcceptTypes();
                if (tipos != null && tipos.length > 0 && tipos[0] != null && tipos[0].startsWith("image/")) return pedirFoto(p.isCaptureEnabled(), p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    startActivityForResult(Intent.createChooser(i, "Elegí un plano (y su foto), un ZIP o un PDF"), PICK);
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

    /** Foto para un croquis: con la cámara o de la galería. A diferencia de los planos, la lee la página. */
    private boolean pedirFoto(boolean camara, boolean varias) {
        Intent i;
        fotoCam = null;
        if (camara) {
            File f = new File(Archivos.carpeta(this), FOTO_CAM);
            try { new FileOutputStream(f).close(); } catch (IOException e) { chooser = null; return false; }
            fotoCam = Archivos.uri(f);
            i = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
            i.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, fotoCam);
            i.setClipData(ClipData.newRawUri("foto", fotoCam));
            i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } else {
            i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("image/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, varias);
        }
        try { startActivityForResult(i, FOTO); return true; }
        catch (Exception e) { chooser = null; exportado(false, "No se pudo abrir " + (camara ? "la cámara." : "la galería.")); return false; }
    }

    /* ======================= último plano abierto (se muestra al entrar al visor) ======================= */
    private File ultimo() { return new File(getFilesDir(), "ultimo.plano"); }

    private void recordar(String nombre, byte[] datos) {
        try (FileOutputStream o = new FileOutputStream(ultimo())) { o.write(datos); }
        catch (IOException e) { return; }
        getSharedPreferences("app", MODE_PRIVATE).edit().putString("ultimo", nombre).apply();
    }

    private void handleIntent(Intent intent) {
        if (intent == null) return;
        ArrayList<Uri> us = new ArrayList<>();
        if (Intent.ACTION_VIEW.equals(intent.getAction())) { if (intent.getData() != null) us.add(intent.getData()); }
        else if (Intent.ACTION_SEND.equals(intent.getAction())) { Uri u = intent.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) us.add(u); }
        else if (Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())) { ArrayList<Uri> l = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) us.addAll(l); }
        if (!us.isEmpty()) recibir(us);
    }

    /* ======================= recibir planos, fotos y ZIP ======================= */
    /** Lo que trae una tanda de archivos: a lo sumo un plano, más fotos y archivos de ubicación. */
    private static class Tanda {
        String pdf;
        byte[] plano;
        String nombre;
        int fotos = 0;
        final ArrayList<String[]> mundos = new ArrayList<>();
        final ArrayList<String> errores = new ArrayList<>();
    }

    private void recibir(final List<Uri> us) {
        new Thread(() -> {
            Tanda t = new Tanda();
            for (Uri u : us) {
                String n = displayName(u);
                try (BufferedInputStream in = new BufferedInputStream(getContentResolver().openInputStream(u), 65536)) {
                    in.mark(16);
                    int a = in.read(), b = in.read(), c = in.read(), d = in.read();
                    in.reset();
                    if (a == 'P' && b == 'K' && c == 3 && d == 4) leerZip(in, t);
                    else {
                        if (a == 0xFF && b == 0xD8 && !Fotos.esFoto(n)) n += ".jpg";
                        else if (a == 0x89 && b == 'P' && c == 'N' && !Fotos.esFoto(n)) n += ".png";
                        else if (a == '%' && b == 'P' && c == 'D' && d == 'F' && !n.toLowerCase(Locale.ROOT).endsWith(".pdf")) n += ".pdf";
                        clasificar(n, in, t);
                    }
                } catch (Exception | OutOfMemoryError e) { t.errores.add("No se pudo abrir " + n + "."); }
            }
            terminar(t);
        }).start();
    }

    /** Entrega a la página lo que trajo una tanda (del celular o de la PC). Se llama fuera del hilo de la pantalla. */
    private void terminar(Tanda t) {
            for (String[] m : t.mundos) fotos.mundo(m[0], m[1]);
            if (t.plano != null) {
                if (!t.nombre.toLowerCase(Locale.ROOT).endsWith(".croquis")) recordar(t.nombre, t.plano);
                pendingName = t.nombre;
                pendingData = Base64.encodeToString(t.plano, Base64.NO_WRAP);
            } else if (t.pdf == null && t.fotos == 0 && t.errores.isEmpty()) t.errores.add("No se encontró un plano DXF o DWG, un PDF ni una foto.");
            if (t.pdf != null && t.plano == null) pdfPendiente = true;
            runOnUiThread(this::notifyPage);
            if (t.fotos > 0) js("window.__fotos&&window.__fotos(" + t.fotos + "," + (t.plano != null) + ")");
            if (!t.errores.isEmpty()) js("window.__recibirErr&&window.__recibirErr(" + JSONObject.quote(t.errores.get(0)) + ")");
            if (t.fotos > 0) fotos.preparar();
    }

    /* ======================= PC vinculada (Puente PC por Tailscale) ======================= */
    /** Solo direcciones de la red privada de Tailscale, siempre cifradas. */
    private static HttpURLConnection pcAbrir(String host, String clave, String metodo, String pedido) throws IOException {
        if (host == null || !host.matches("(?i)[a-z0-9-]+(\\.[a-z0-9-]+)*\\.ts\\.net")) throw new IOException("dirección no válida");
        if (!pedido.startsWith("/")) throw new IOException("pedido no válido");
        HttpURLConnection c = (HttpURLConnection) new URL("https://" + host + pedido).openConnection();
        c.setInstanceFollowRedirects(false);
        c.setConnectTimeout(8000);
        c.setReadTimeout(60000);
        c.setRequestMethod(metodo);
        c.setRequestProperty("Authorization", "Bearer " + clave);
        return c;
    }

    /** GET o PUT chico: responde en window.__http(id, código, base64). */
    private void pcPedir(String host, String clave, String metodo, String pedido, String cuerpo64, String id) {
        final String sid = id.replaceAll("[^A-Za-z0-9]", "");
        new Thread(() -> {
            int code = 0;
            String b64 = "";
            try {
                boolean put = "PUT".equals(metodo);
                HttpURLConnection c = pcAbrir(host, clave, put ? "PUT" : "GET", pedido);
                if (put) {
                    byte[] d = Base64.decode(cuerpo64, Base64.DEFAULT);
                    c.setDoOutput(true);
                    c.setFixedLengthStreamingMode(d.length);
                    try (OutputStream o = c.getOutputStream()) { o.write(d); }
                }
                code = c.getResponseCode();
                try (InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream()) {
                    if (in != null) {
                        ByteArrayOutputStream o = new ByteArrayOutputStream();
                        Fotos.copiar(in, o);
                        b64 = Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
                    }
                }
                c.disconnect();
            } catch (Exception | OutOfMemoryError e) { code = 0; }
            js("window.__http&&window.__http('" + sid + "'," + code + ",'" + b64 + "')");
        }).start();
    }

    /** Trae archivos de la PC y los abre igual que si estuvieran en el celular. pedidos: [[pedido, nombre]…] */
    private void pcTraer(String host, String clave, String pedidos) {
        new Thread(() -> {
            Tanda t = new Tanda();
            try {
                JSONArray a = new JSONArray(pedidos);
                for (int k = 0; k < a.length(); k++) {
                    String nombre = a.getJSONArray(k).getString(1);
                    try {
                        HttpURLConnection c = pcAbrir(host, clave, "GET", a.getJSONArray(k).getString(0));
                        if (c.getResponseCode() != 200) throw new IOException();
                        try (BufferedInputStream in = new BufferedInputStream(c.getInputStream(), 65536)) {
                            if (nombre.toLowerCase(Locale.ROOT).endsWith(".zip")) leerZip(in, t); else clasificar(nombre, in, t);
                        }
                        c.disconnect();
                    } catch (Exception | OutOfMemoryError e) { t.errores.add("No se pudo traer " + nombre + " de la PC."); }
                }
            } catch (Exception e) { t.errores.add("No se pudo traer el archivo de la PC."); }
            terminar(t);
        }).start();
    }

    /** Trae un archivo de la PC, de cualquier tamaño, y se lo pasa a otra app o lo guarda. que: ver | drive | compartir | cel */
    private void pcArchivo(String host, String clave, String pedido, String nombre, String que) {
        new Thread(() -> {
            File f = null;
            try {
                File[] viejos = Archivos.carpeta(this).listFiles();
                if (viejos != null) for (File v : viejos) if (System.currentTimeMillis() - v.lastModified() > 86400000L) v.delete();
                f = new File(Archivos.carpeta(this), limpio(nombre));
                HttpURLConnection c = pcAbrir(host, clave, "GET", pedido);
                if (c.getResponseCode() != 200) throw new IOException();
                long total = c.getContentLengthLong(), va = 0, t0 = 0;
                if (total > Archivos.carpeta(this).getUsableSpace() - (50L << 20)) { c.disconnect(); pcAviso(false, "No entra en el celular: falta espacio."); return; }
                try (InputStream in = c.getInputStream(); OutputStream o = new FileOutputStream(f)) {
                    byte[] b = new byte[65536];
                    for (int n; (n = in.read(b)) > 0; ) {
                        o.write(b, 0, n);
                        va += n;
                        long t = android.os.SystemClock.elapsedRealtime();
                        if (total > (4 << 20) && t - t0 > 500) { t0 = t; pcAviso(false, "Trayendo " + nombre + ": " + va * 100 / total + " %"); }
                    }
                }
                c.disconnect();
                if (total >= 0 && va != total) throw new IOException();
            } catch (Exception e) {
                if (f != null) f.delete();
                pcAviso(false, "No se pudo traer " + nombre + " de la PC.");
                return;
            }
            final File g = f;
            final String mime = mimeDe(nombre);
            if ("cel".equals(que) && Build.VERSION.SDK_INT >= 29) {
                try (InputStream in = new java.io.FileInputStream(g)) { aDescargas(nombre, mime, in); } catch (IOException e) { exportado(false, "No se pudo guardar en el celular."); }
                g.delete();
                pcAviso(false, "");
                return;
            }
            runOnUiThread(() -> {
                pcAviso(false, "");
                Uri u = Archivos.uri(g);
                if ("ver".equals(que)) {
                    Intent i = new Intent(Intent.ACTION_VIEW);
                    i.setDataAndType(u, mime);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try { startActivity(i); } catch (Exception e) { pcAviso(false, "No hay una app en el celular para abrir " + nombre + "."); }
                    return;
                }
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.putExtra(Intent.EXTRA_SUBJECT, nombre);
                i.putExtra(Intent.EXTRA_TITLE, nombre);
                i.setClipData(ClipData.newRawUri(nombre, u));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    if ("drive".equals(que)) startActivity(i.setPackage("com.google.android.apps.docs"));
                    else startActivity(Intent.createChooser(i, "Compartir " + nombre));
                } catch (Exception e) { pcAviso(false, "drive".equals(que) ? "Falta la app de Google Drive en este celular." : "No se pudo compartir."); }
            });
        }).start();
    }

    private void pcAviso(boolean ok, String m) { js("window.__pcArch&&window.__pcArch(" + ok + "," + JSONObject.quote(m) + ")"); }

    /** Escritorio remoto de Chrome: para ver y manejar la pantalla de la PC. */
    private void verPantallaPc() {
        Intent i = getPackageManager().getLaunchIntentForPackage("com.google.chromeremotedesktop");
        if (i == null) i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.chromeremotedesktop"));
        try { startActivity(i); } catch (Exception e) { exportado(false, "No se pudo abrir el escritorio remoto."); }
    }

    private void leerZip(InputStream in, Tanda t) throws IOException {
        ZipInputStream z = new ZipInputStream(in);
        ZipEntry e;
        while ((e = z.getNextEntry()) != null) {
            if (e.isDirectory()) continue;
            String n = e.getName();
            n = n.substring(Math.max(n.lastIndexOf('/'), n.lastIndexOf('\\')) + 1);
            String l = n.toLowerCase(Locale.ROOT);
            if (n.startsWith(".") || e.getName().startsWith("__MACOSX")) continue;
            if (l.endsWith(".dxf") || l.endsWith(".dwg") || Fotos.esFoto(n) || Fotos.esMundo(n)) clasificar(n, z, t);
        }
    }

    private void clasificar(String nombre, InputStream in, Tanda t) throws IOException {
        String l = nombre.toLowerCase(Locale.ROOT);
        if (Fotos.esFoto(nombre)) {
            try { fotos.agregar(nombre, in); t.fotos++; } catch (IOException e) { t.errores.add(e.getMessage()); }
            return;
        }
        if (l.endsWith(".pdf")) {
            try (OutputStream o = new FileOutputStream(archivoPdf())) { Fotos.copiar(in, o); }
            getSharedPreferences("app", MODE_PRIVATE).edit().putString("pdf", nombre).apply();
            t.pdf = nombre;
            return;
        }
        if (l.endsWith(".tif") || l.endsWith(".tiff")) { t.errores.add("Android no lee fotos TIFF: guardala como JPG."); return; }
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        Fotos.copiar(in, o);
        if (Fotos.esMundo(nombre)) { t.mundos.add(new String[]{nombre, o.toString("ISO-8859-1")}); return; }
        if (t.plano != null) { t.errores.add("Venía más de un plano: se abrió " + t.nombre + "."); return; }
        t.plano = o.toByteArray();
        t.nombre = nombre;
    }

    /* ======================= PDF: lo dibuja Android, por zonas ======================= */
    private volatile boolean pdfPendiente = false;
    private final java.util.concurrent.ExecutorService pdfHilo = java.util.concurrent.Executors.newSingleThreadExecutor();

    private File archivoPdf() { return new File(getFilesDir(), "actual.pdf"); }
    private String nombrePdf() { return getSharedPreferences("app", MODE_PRIVATE).getString("pdf", "Documento.pdf"); }

    /** Nombre y medidas de las hojas (en puntos): {n, p:[[ancho, alto]…]} o {e: motivo}. */
    private String infoPdf() {
        JSONObject o = new JSONObject();
        try {
            o.put("n", nombrePdf());
            try (ParcelFileDescriptor d = ParcelFileDescriptor.open(archivoPdf(), ParcelFileDescriptor.MODE_READ_ONLY); PdfRenderer r = new PdfRenderer(d)) {
                JSONArray a = new JSONArray();
                for (int k = 0; k < r.getPageCount(); k++) try (PdfRenderer.Page p = r.openPage(k)) { a.put(new JSONArray().put(p.getWidth()).put(p.getHeight())); }
                o.put("p", a);
            } catch (SecurityException e) { o.put("e", "Ese PDF tiene clave y no se puede abrir acá."); }
            catch (Exception e) { o.put("e", "No se pudo abrir el PDF: puede estar dañado."); }
        } catch (org.json.JSONException ignored) { }
        return o.toString();
    }

    private void dibujarPdf(int hoja, float x, float y, float w, float h, int pw, int ph, int id) {
        pdfHilo.execute(() -> {
            String b64 = "";
            try (ParcelFileDescriptor d = ParcelFileDescriptor.open(archivoPdf(), ParcelFileDescriptor.MODE_READ_ONLY); PdfRenderer r = new PdfRenderer(d); PdfRenderer.Page p = r.openPage(hoja)) {
                Bitmap bm = Bitmap.createBitmap(Math.max(1, Math.min(4096, pw)), Math.max(1, Math.min(4096, ph)), Bitmap.Config.ARGB_8888);
                bm.eraseColor(0xFFFFFFFF);
                Matrix m = new Matrix();
                m.setTranslate(-x, -y);
                m.postScale(bm.getWidth() / w, bm.getHeight() / h);
                p.render(bm, null, m, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                bm.compress(Bitmap.CompressFormat.JPEG, 90, o);
                bm.recycle();
                b64 = Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
            } catch (Exception | OutOfMemoryError ignored) { }
            js("window.__pdfImg&&window.__pdfImg(" + id + ",'" + b64 + "')");
        });
    }

    private static byte[] leerArchivo(File f) throws IOException {
        try (InputStream in = new java.io.FileInputStream(f)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            Fotos.copiar(in, o);
            return o.toByteArray();
        }
    }

    /* ======================= escáner de hojas (servicios de Google) ======================= */
    private static final int HOJAS = 77;
    private final ArrayList<File> hojas = new ArrayList<>();

    private void escanearHojas() {
        GmsDocumentScannerOptions op = new GmsDocumentScannerOptions.Builder()
                .setGalleryImportAllowed(true)
                .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_JPEG)
                .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL)
                .build();
        GmsDocumentScanning.getClient(op).getStartScanIntent(this)
                .addOnSuccessListener(s -> {
                    try { startIntentSenderForResult(s, HOJAS, null, 0, 0, 0); } catch (Exception e) { js("window.__hojas&&window.__hojas(-1)"); }
                })
                .addOnFailureListener(e -> js("window.__hojas&&window.__hojas(-1)"));
    }

    private void recibirHojas(int res, Intent data) {
        GmsDocumentScanningResult r = res == RESULT_OK && data != null ? GmsDocumentScanningResult.fromActivityResultIntent(data) : null;
        if (r == null || r.getPages() == null) { js("window.__hojas&&window.__hojas(0)"); return; }
        ArrayList<Uri> us = new ArrayList<>();
        for (GmsDocumentScanningResult.Page p : r.getPages()) us.add(p.getImageUri());
        new Thread(() -> {
            synchronized (hojas) {
                hojas.clear();
                for (Uri u : us) {
                    File f = new File(getCacheDir(), "hoja-" + hojas.size() + ".jpg");
                    try (InputStream in = getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(f)) { Fotos.copiar(in, o); hojas.add(f); }
                    catch (Exception ignored) { }
                }
            }
            js("window.__hojas&&window.__hojas(" + hojas.size() + ")");
        }).start();
    }

    /* ======================= brújula ======================= */
    private android.hardware.SensorManager sensores;
    private boolean brujulaOn = false;
    private float campo = 0;
    private int calibracion = 3;
    private long brujulaT = 0;
    private final float[] mR = new float[9], mV = new float[9], mO = new float[3];

    private final android.hardware.SensorEventListener brujulaOye = new android.hardware.SensorEventListener() {
        @Override public void onAccuracyChanged(android.hardware.Sensor s, int a) {
            if (s.getType() == android.hardware.Sensor.TYPE_MAGNETIC_FIELD) calibracion = a;
        }
        @Override public void onSensorChanged(android.hardware.SensorEvent e) {
            float[] v = e.values;
            if (e.sensor.getType() == android.hardware.Sensor.TYPE_MAGNETIC_FIELD) {
                calibracion = e.accuracy;
                campo = (float) Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
                return;
            }
            long t = android.os.SystemClock.elapsedRealtime();
            if (t - brujulaT < 60) return;
            brujulaT = t;
            float[] q = v.length > 4 ? java.util.Arrays.copyOf(v, 4) : v;
            android.hardware.SensorManager.getRotationMatrixFromVector(mR, q);
            int X = android.hardware.SensorManager.AXIS_X, Y = android.hardware.SensorManager.AXIS_Y, Z = android.hardware.SensorManager.AXIS_Z, x = X, y = Y;
            switch (getWindowManager().getDefaultDisplay().getRotation()) {
                case android.view.Surface.ROTATION_90: x = Y; y = android.hardware.SensorManager.AXIS_MINUS_X; break;
                case android.view.Surface.ROTATION_180: x = android.hardware.SensorManager.AXIS_MINUS_X; y = android.hardware.SensorManager.AXIS_MINUS_Y; break;
                case android.view.Surface.ROTATION_270: x = android.hardware.SensorManager.AXIS_MINUS_Y; y = X; break;
                default: break;
            }
            android.hardware.SensorManager.remapCoordinateSystem(mR, x, y, mV);
            android.hardware.SensorManager.getOrientation(mV, mO);
            double az = Math.toDegrees(mO[0]), pi = Math.toDegrees(mO[1]), ro = Math.toDegrees(mO[2]);
            /* celular parado: el rumbo es hacia donde mira la cámara */
            if (mV[7] > 0.75) az = Math.toDegrees(Math.atan2(-mV[2], -mV[5]));
            double err = v.length > 4 && v[4] >= 0 ? Math.toDegrees(v[4]) : -1;
            js(String.format(Locale.US, "window.__bruj&&window.__bruj(%.1f,%.1f,%.1f,%.1f,%d,%.1f)", az, pi, ro, err, calibracion, campo));
        }
    };

    private void prenderBrujula() {
        if (sensores == null) sensores = (android.hardware.SensorManager) getSystemService(Context.SENSOR_SERVICE);
        android.hardware.Sensor g = sensores.getDefaultSensor(android.hardware.Sensor.TYPE_ROTATION_VECTOR), m = sensores.getDefaultSensor(android.hardware.Sensor.TYPE_MAGNETIC_FIELD);
        if (g == null || m == null) { js("window.__brujNo&&window.__brujNo()"); return; }
        sensores.unregisterListener(brujulaOye);
        sensores.registerListener(brujulaOye, g, android.hardware.SensorManager.SENSOR_DELAY_UI);
        sensores.registerListener(brujulaOye, m, android.hardware.SensorManager.SENSOR_DELAY_UI);
    }

    private void compartirTexto(String t) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, t);
        try { startActivity(Intent.createChooser(i, "Compartir la ubicación")); } catch (Exception e) { exportado(false, "No se pudo compartir."); }
    }

    private void notifyPage() {
        if (pageReady && pendingData != null) web.evaluateJavascript("window.__check&&window.__check()", null);
        if (pageReady && pdfPendiente) web.evaluateJavascript("window.__pdfCheck&&window.__pdfCheck()", null);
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
        if (req == GUARDAR) {
            final byte[] t = guardarDatos;
            guardarDatos = null;
            if (res != RESULT_OK || data == null || data.getData() == null || t == null) return;
            try (OutputStream o = getContentResolver().openOutputStream(data.getData())) {
                o.write(t);
                exportado(true, "Archivo guardado");
            } catch (Exception e) { exportado(false, "No se pudo guardar el archivo."); }
            return;
        }
        if (req == HOJAS) { recibirHojas(res, data); return; }
        if (req == ADJUNTAR) { if (res == RESULT_OK && data != null) copiarAdjuntos(data); return; }
        if (req == FOTO) {
            if (chooser == null) return;
            if (res == RESULT_OK && fotoCam == null && data != null && data.getClipData() != null) {
                Uri[] us = new Uri[data.getClipData().getItemCount()];
                for (int k = 0; k < us.length; k++) us[k] = data.getClipData().getItemAt(k).getUri();
                chooser.onReceiveValue(us);
                chooser = null;
                return;
            }
            Uri u = res != RESULT_OK ? null : fotoCam != null ? fotoCam : data == null ? null : data.getData();
            chooser.onReceiveValue(u == null ? null : new Uri[]{u});
            chooser = null;
            return;
        }
        if (req != PICK || chooser == null) return;
        /* Los archivos se leen acá (no en la página) para poder abrir ZIP y fotos grandes */
        chooser.onReceiveValue(null);
        chooser = null;
        if (res != RESULT_OK || data == null) return;
        ArrayList<Uri> us = new ArrayList<>();
        if (data.getClipData() != null) for (int k = 0; k < data.getClipData().getItemCount(); k++) us.add(data.getClipData().getItemAt(k).getUri());
        else if (data.getData() != null) us.add(data.getData());
        if (!us.isEmpty()) { js("msg('Leyendo…')"); recibir(us); }
    }

    @Override
    public void onBackPressed() {
        /* la página cierra lo que esté abierto o vuelve al inicio; si ya está en el inicio, sale de la app */
        web.evaluateJavascript("!!(window.__atras&&window.__atras())", r -> { if (!"true".equals(r)) finish(); });
    }

    private class Bridge {
        @JavascriptInterface public boolean hasPending() { return pendingData != null; }
        /** Lee un archivo propio de la app (solo carpeta lib/, p. ej. el lector DWG en WebAssembly) y lo devuelve en base64. */
        @JavascriptInterface public String asset(String path) {
            if (path == null || !(path.startsWith("lib/") || path.startsWith("plano/")) || path.contains("..")) return "";
            try (InputStream in = getAssets().open(path)) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }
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
                    c.setRequestProperty("User-Agent", "VisorDXF/2.0 (Android; Otero)");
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
            boolean local = url.matches("^http://(10|192\\.168|172\\.(1[6-9]|2\\d|3[01]))\\.[0-9.:/]*.*$");
            if (!(url.startsWith("geo:") || url.startsWith("https://") || url.startsWith("tel:") || local)) return;
            runOnUiThread(() -> {
                try { startActivity(new Intent(url.startsWith("tel:") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
            });
        }
        @JavascriptInterface public void rxConnect(String kind, String addr, int port) { MainActivity.this.rxConnect(kind, addr, port); }
        @JavascriptInterface public void rxClose() { MainActivity.this.rxClose(); }
        @JavascriptInterface public String btList() { return MainActivity.this.btList(); }
        @JavascriptInterface public void keepOn(final boolean on) {
            runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        }
        @JavascriptInterface public void vibrate(int ms) {
            try { Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE); if (v != null) v.vibrate(VibrationEffect.createOneShot(Math.max(20, Math.min(ms, 2000)), VibrationEffect.DEFAULT_AMPLITUDE)); } catch (Exception ignored) { }
        }
        @JavascriptInterface public void share(String n, String m, String t) { runOnUiThread(() -> compartir(n, m, utf8(t))); }
        @JavascriptInterface public void save(String n, String m, String t) { runOnUiThread(() -> guardar(n, m, utf8(t))); }
        /** Imágenes (croquis): el contenido viene en base64. */
        @JavascriptInterface public void shareB64(String n, String m, String b) { byte[] d = Base64.decode(b, Base64.DEFAULT); runOnUiThread(() -> compartir(n, m, d)); }
        @JavascriptInterface public void saveB64(String n, String m, String b) { byte[] d = Base64.decode(b, Base64.DEFAULT); runOnUiThread(() -> guardar(n, m, d)); }
        /** Abre WhatsApp Business (o el común si no está). Con número, va directo al chat de ese contacto. */
        @JavascriptInterface public void whatsapp(String numero) { runOnUiThread(() -> abrirWhatsapp(numero)); }
        /** Abre la app de Claude con un pedido escrito (sin adjuntos). */
        @JavascriptInterface public void askClaude(String t) { runOnUiThread(() -> pedirAClaude(t)); }
        @JavascriptInterface public void openFile(String n, String m, String t) { runOnUiThread(() -> abrirArchivo(n, m, t)); }
        /** Guardar: en Descargas/Agrimensura del celular, o en Google Drive (su app pregunta cuenta y carpeta). */
        @JavascriptInterface public void aCelular(String n, String m, String b) { destino("cel", n, m, Base64.decode(b, Base64.DEFAULT)); }
        @JavascriptInterface public void aDrive(String n, String m, String b) { destino("drive", n, m, Base64.decode(b, Base64.DEFAULT)); }
        /** Brújula: lecturas en window.__bruj(rumbo magnético, inclinaciones, error, calibración, campo). */
        @JavascriptInterface public void brujula(boolean on) { runOnUiThread(() -> { brujulaOn = on; if (on) prenderBrujula(); else if (sensores != null) sensores.unregisterListener(brujulaOye); }); }
        /** Declinación (grados, + al Este) e intensidad del campo (µT) del modelo magnético mundial, hoy. */
        @JavascriptInterface public String declinacion(double la, double lo, double h) {
            android.hardware.GeomagneticField g = new android.hardware.GeomagneticField((float) la, (float) lo, (float) h, System.currentTimeMillis());
            return String.format(Locale.US, "{\"d\":%.3f,\"f\":%.2f}", g.getDeclination(), g.getFieldStrength() / 1000);
        }
        @JavascriptInterface public void compartirTexto(String t) { runOnUiThread(() -> MainActivity.this.compartirTexto(t)); }
        /** Visor de PDF */
        @JavascriptInterface public boolean pdfPendiente() { boolean p = pdfPendiente; pdfPendiente = false; return p; }
        @JavascriptInterface public boolean pdfHay() { return archivoPdf().exists(); }
        @JavascriptInterface public String pdfInfo() { return infoPdf(); }
        @JavascriptInterface public void pdfDibujar(int hoja, float x, float y, float w, float h, int pw, int ph, int id) { dibujarPdf(hoja, x, y, w, h, pw, ph, id); }
        @JavascriptInterface public void pdfPoner(String n, String b) {
            try (OutputStream o = new FileOutputStream(archivoPdf())) { o.write(Base64.decode(b, Base64.DEFAULT)); } catch (IOException ignored) { }
            getSharedPreferences("app", MODE_PRIVATE).edit().putString("pdf", n).apply();
        }
        @JavascriptInterface public void pdfCompartir() {
            try { byte[] d = leerArchivo(archivoPdf()); runOnUiThread(() -> compartir(nombrePdf(), "application/pdf", d)); } catch (IOException | OutOfMemoryError e) { exportado(false, "No se pudo compartir el PDF."); }
        }
        @JavascriptInterface public String pdfB64() { try { return Base64.encodeToString(leerArchivo(archivoPdf()), Base64.NO_WRAP); } catch (IOException | OutOfMemoryError e) { return ""; } }
        @JavascriptInterface public void pdfA(String destino) {
            try { byte[] d = leerArchivo(archivoPdf()); destino(destino, nombrePdf(), "application/pdf", d); } catch (IOException | OutOfMemoryError e) { exportado(false, "No se pudo guardar el PDF."); }
        }
        /** Escáner de hojas: avisa en window.__hojas(cantidad), -1 si no está disponible. Cada hoja se pide con hoja(i), en base64. */
        @JavascriptInterface public void escanearHojas() { runOnUiThread(() -> { try { MainActivity.this.escanearHojas(); } catch (Exception e) { js("window.__hojas&&window.__hojas(-1)"); } }); }
        @JavascriptInterface public String hoja(int i) {
            synchronized (hojas) { try { return Base64.encodeToString(leerArchivo(hojas.get(i)), Base64.NO_WRAP); } catch (Exception | OutOfMemoryError e) { return ""; } }
        }
        /** PC vinculada */
        @JavascriptInterface public void pc(String host, String clave, String metodo, String pedido, String cuerpo64, String id) { pcPedir(host, clave, metodo, pedido, cuerpo64, id); }
        @JavascriptInterface public void pcTraer(String host, String clave, String pedidos) { MainActivity.this.pcTraer(host, clave, pedidos); }
        @JavascriptInterface public void pcArchivo(String host, String clave, String pedido, String nombre, String que) { MainActivity.this.pcArchivo(host, clave, pedido, nombre, que); }
        @JavascriptInterface public void pcPantalla() { runOnUiThread(MainActivity.this::verPantallaPc); }
        @JavascriptInterface public void abrirTailscale() {
            runOnUiThread(() -> {
                Intent i = getPackageManager().getLaunchIntentForPackage("com.tailscale.ipn");
                if (i == null) i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.tailscale.ipn"));
                try { startActivity(i); } catch (Exception ignored) { }
            });
        }
        /** Escritura a mano: prepararLetra baja el lector la primera vez; leerLetra responde en window.__letra(id, estado, candidatos). */
        @JavascriptInterface public void prepararLetra() { runOnUiThread(() -> letra.preparar()); }
        @JavascriptInterface public void leerLetra(String datos, String antes, int id) { runOnUiThread(() -> letra.leer(datos, antes, id)); }
        @JavascriptInterface public String ultimoNombre() { return ultimo().exists() ? getSharedPreferences("app", MODE_PRIVATE).getString("ultimo", "") : ""; }
        @JavascriptInterface public String ultimoDatos() {
            try (InputStream in = new java.io.FileInputStream(ultimo())) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                Fotos.copiar(in, o);
                return Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
            } catch (IOException e) { return ""; }
        }
        @JavascriptInterface public void pickAttachments() { runOnUiThread(MainActivity.this::elegirAdjuntos); }
        @JavascriptInterface public void sendToClaude(String t) { runOnUiThread(() -> enviarAClaude(t)); }
        @JavascriptInterface public void httpPost(String url, String headers, String body, String id) { MainActivity.this.httpPost(url, headers, body, id); }
        @JavascriptInterface public void startGps() { runOnUiThread(MainActivity.this::startGps); }
        @JavascriptInterface public void stopGps() { runOnUiThread(MainActivity.this::stopGps); }
        @JavascriptInterface public void copy(String t) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Coordenadas", t));
        }
        /** Fotos cargadas: [{id,n,w,h,max,mundo}] */
        @JavascriptInterface public String fotos() { return fotos.lista(); }
        @JavascriptInterface public String pendingName() { return pendingName; }
        @JavascriptInterface public String pendingData() {
            String d = pendingData;
            pendingData = null;
            return d;
        }
    }
}
