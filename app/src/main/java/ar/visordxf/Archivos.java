package ar.visordxf;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/** Entrega a otras apps (Google Earth, WhatsApp, Drive, Claude) los archivos que exporta Visor DXF. Solo lectura. */
public class Archivos extends ContentProvider {
    static final String AUTORIDAD = "ar.visordxf.archivos";

    static File carpeta(android.content.Context c) {
        File d = new File(c.getCacheDir(), "export");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static Uri uri(File f) {
        return Uri.parse("content://" + AUTORIDAD + "/" + Uri.encode(f.getName()));
    }

    private File archivo(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment();
        if (n == null) throw new FileNotFoundException();
        try {
            File d = carpeta(getContext()).getCanonicalFile();
            File f = new File(d, n).getCanonicalFile();
            if (!d.equals(f.getParentFile()) || !f.exists()) throw new FileNotFoundException(n);
            return f;
        } catch (IOException e) {
            throw new FileNotFoundException(n);
        }
    }

    @Override public boolean onCreate() { return true; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File f = archivo(uri);
        /* solo la foto del croquis se puede escribir: la guarda ahí la app de la cámara */
        if (f.getName().equals("foto-croquis.jpg")) return ParcelFileDescriptor.open(f, ParcelFileDescriptor.parseMode(mode));
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public String getType(Uri uri) {
        String n = uri.getLastPathSegment();
        return n == null ? "application/octet-stream" : MainActivity.mimeDe(n);
    }

    @Override
    public Cursor query(Uri uri, String[] proj, String sel, String[] args, String order) {
        MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        try {
            File f = archivo(uri);
            c.addRow(new Object[]{f.getName(), f.length()});
        } catch (FileNotFoundException ignored) { }
        return c;
    }

    @Override public Uri insert(Uri uri, ContentValues v) { return null; }
    @Override public int delete(Uri uri, String s, String[] a) { return 0; }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { return 0; }
}
