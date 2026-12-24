package ar.visordxf;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapRegionDecoder;
import android.graphics.Rect;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.LinkedHashMap;
import java.util.Map;

/** Fotos insertadas en el plano (ortofotos). Las sirve en mosaicos de 512 px con niveles de detalle,
 *  así una ortofoto grande no hay que cargarla entera en memoria. */
class Fotos {
    static final int T = 512;
    /** Hasta este tamaño (píxeles del nivel) se preparan los mosaicos de antemano; más grande, se cortan al pedirlos. */
    private static final long MAX_PREPARAR = 120_000_000L;

    private static class Foto {
        String id, nombre, mundo;
        int w, h, max;
        BitmapRegionDecoder dec;
        Bitmap entera;   // respaldo para formatos que no se pueden leer por partes
        int escala = 1;  // reducción aplicada a "entera"
        File dir;
        volatile boolean viva = true;
    }

    private final File base;
    private final Map<String, Foto> fotos = new LinkedHashMap<>();
    private int n = 0;

    Fotos(File cache) {
        base = new File(cache, "fotos");
        borrar(base);
        base.mkdirs();
    }

    private static void borrar(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File x : l) borrar(x);
        f.delete();
    }

    static boolean esFoto(String n) { return n.toLowerCase(java.util.Locale.ROOT).matches(".*\\.(jpe?g|png|webp)$"); }
    static boolean esMundo(String n) { return n.toLowerCase(java.util.Locale.ROOT).matches(".*\\.(jgw|jpgw|jpegw|pgw|pngw|wld)$"); }

    /** Copia la foto a la app y la deja lista. Lanza IOException con un mensaje para mostrar si no se puede leer. */
    @SuppressWarnings("deprecation")
    void agregar(String nombre, InputStream in) throws IOException {
        Foto f = new Foto();
        synchronized (this) { f.id = "f" + (++n); }
        f.nombre = nombre;
        f.dir = new File(base, f.id);
        f.dir.mkdirs();
        File org = new File(f.dir, "original");
        try (OutputStream o = new FileOutputStream(org)) { copiar(in, o); }
        BitmapFactory.Options op = new BitmapFactory.Options();
        op.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(org.getPath(), op);
        if (op.outWidth <= 0 || op.outHeight <= 0) { borrar(f.dir); throw new IOException("No se pudo leer la foto " + nombre + "."); }
        f.w = op.outWidth;
        f.h = op.outHeight;
        while (Math.max(f.w, f.h) >> f.max > T) f.max++;
        try { f.dec = BitmapRegionDecoder.newInstance(org.getPath(), false); } catch (Exception e) { f.dec = null; }
        if (f.dec == null) {
            BitmapFactory.Options o2 = new BitmapFactory.Options();
            o2.inSampleSize = 1;
            while (Math.max(f.w, f.h) / o2.inSampleSize > 4096) o2.inSampleSize *= 2;
            f.entera = BitmapFactory.decodeFile(org.getPath(), o2);
            if (f.entera == null) { borrar(f.dir); throw new IOException("No se pudo leer la foto " + nombre + "."); }
            f.escala = o2.inSampleSize;
        }
        synchronized (this) {
            Foto vieja = fotos.remove(nombre);
            if (vieja != null) { vieja.viva = false; borrar(vieja.dir); }
            fotos.put(nombre, f);
        }
    }

    /** Archivo de ubicación (.jgw y similares) que acompaña a la foto del mismo nombre. */
    synchronized void mundo(String nombre, String texto) {
        String b = sinExt(nombre);
        for (Foto f : fotos.values()) if (sinExt(f.nombre).equalsIgnoreCase(b)) f.mundo = texto;
    }

    private static String sinExt(String n) { int i = n.lastIndexOf('.'); return i > 0 ? n.substring(0, i) : n; }

    synchronized String lista() {
        JSONArray a = new JSONArray();
        try {
            for (Foto f : fotos.values()) {
                JSONObject o = new JSONObject();
                o.put("id", f.id).put("n", f.nombre).put("w", f.w).put("h", f.h).put("max", f.max);
                if (f.mundo != null) o.put("mundo", f.mundo);
                a.put(o);
            }
        } catch (JSONException ignored) { }
        return a.toString();
    }

    private synchronized Foto porId(String id) {
        for (Foto f : fotos.values()) if (f.id.equals(id)) return f;
        return null;
    }

    private static File archivo(Foto f, int L, int x, int y) { return new File(f.dir, L + "_" + x + "_" + y); }

    /** Ruta "/id/nivel/columna/fila" → imagen del mosaico (o null si no existe). */
    InputStream tesela(String ruta) {
        try {
            String[] p = ruta.split("/");
            if (p.length != 5) return null;
            Foto f = porId(p[1]);
            int L = Integer.parseInt(p[2]), x = Integer.parseInt(p[3]), y = Integer.parseInt(p[4]);
            if (f == null || L < 0 || L > f.max || x < 0 || y < 0) return null;
            File t = archivo(f, L, x, y);
            if (t.exists()) return new FileInputStream(t);
            int s = T << L;
            if ((long) x * s >= f.w || (long) y * s >= f.h) return null;
            Bitmap b = region(f, new Rect(x * s, y * s, Math.min(f.w, (x + 1) * s), Math.min(f.h, (y + 1) * s)), L);
            if (b == null) return null;
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            comprimir(b, o);
            b.recycle();
            return new ByteArrayInputStream(o.toByteArray());
        } catch (Exception | OutOfMemoryError e) { return null; }
    }

    private static Bitmap region(Foto f, Rect r, int L) {
        if (f.dec != null) {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inSampleSize = 1 << L;
            return f.dec.decodeRegion(r, o);
        }
        int e = f.escala, bw = f.entera.getWidth(), bh = f.entera.getHeight();
        int x0 = Math.min(r.left / e, bw - 1), y0 = Math.min(r.top / e, bh - 1);
        int w = Math.max(1, Math.min((r.width() + e - 1) / e, bw - x0)), h = Math.max(1, Math.min((r.height() + e - 1) / e, bh - y0));
        int d = Math.max(1, (1 << L) / e);
        Bitmap c = Bitmap.createBitmap(f.entera, x0, y0, w, h);
        Bitmap q = d > 1 ? Bitmap.createScaledBitmap(c, Math.max(1, w / d), Math.max(1, h / d), true) : c;
        if (q == f.entera) return q.copy(Bitmap.Config.ARGB_8888, false);
        return q;
    }

    private static void comprimir(Bitmap b, OutputStream o) {
        if (b.hasAlpha()) b.compress(Bitmap.CompressFormat.PNG, 100, o); else b.compress(Bitmap.CompressFormat.JPEG, 90, o);
    }

    /** Corta los mosaicos por franjas y los deja en disco, del nivel más general al más detallado. */
    void preparar() {
        Foto[] l;
        synchronized (this) { l = fotos.values().toArray(new Foto[0]); }
        for (Foto f : l) {
            if (f.dec == null || new File(f.dir, "listo").exists()) continue;
            try {
                for (int L = f.max; L >= 0; L--) {
                    if (((long) f.w >> L) * (f.h >> L) > MAX_PREPARAR) break;
                    int s = T << L;
                    for (int y = 0; (long) y * s < f.h; y++) {
                        if (!f.viva) return;
                        Bitmap fr = region(f, new Rect(0, y * s, f.w, Math.min(f.h, (y + 1) * s)), L);
                        if (fr == null) return;
                        for (int x = 0; x * T < fr.getWidth(); x++) {
                            Bitmap b = Bitmap.createBitmap(fr, x * T, 0, Math.min(T, fr.getWidth() - x * T), fr.getHeight());
                            File tmp = new File(f.dir, "tmp");
                            try (OutputStream o = new FileOutputStream(tmp)) { comprimir(b, o); }
                            tmp.renameTo(archivo(f, L, x, y));
                            if (b != fr) b.recycle();
                        }
                        fr.recycle();
                    }
                }
                new File(f.dir, "listo").createNewFile();
            } catch (Exception | OutOfMemoryError ignored) { /* quedan los que se cortan al pedirlos */ }
        }
    }

    static void copiar(InputStream in, OutputStream o) throws IOException {
        byte[] buf = new byte[65536];
        int r;
        while ((r = in.read(buf)) > 0) o.write(buf, 0, r);
    }
}
