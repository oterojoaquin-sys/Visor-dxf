package ar.visordxf;

import com.google.mlkit.common.MlKitException;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.vision.digitalink.DigitalInkRecognition;
import com.google.mlkit.vision.digitalink.DigitalInkRecognitionModel;
import com.google.mlkit.vision.digitalink.DigitalInkRecognitionModelIdentifier;
import com.google.mlkit.vision.digitalink.DigitalInkRecognizer;
import com.google.mlkit.vision.digitalink.DigitalInkRecognizerOptions;
import com.google.mlkit.vision.digitalink.Ink;
import com.google.mlkit.vision.digitalink.RecognitionCandidate;
import com.google.mlkit.vision.digitalink.RecognitionContext;
import com.google.mlkit.vision.digitalink.WritingArea;

import org.json.JSONArray;
import org.json.JSONObject;

/** Lector de escritura a mano (imprenta y cursiva) para los textos del anotador.
 *  Google ML Kit, dentro del celular: el modelo en español se baja una sola vez y después anda sin internet. */
class Letra {
    interface Aviso { void js(String codigo); }

    private final Aviso aviso;
    private DigitalInkRecognitionModel modelo;
    private DigitalInkRecognizer lector;
    private boolean listo = false, bajando = false;

    Letra(Aviso a) { aviso = a; }

    private void avisar(int id, String estado, String lista) {
        aviso.js("window.__letra&&window.__letra(" + id + "," + JSONObject.quote(estado) + "," + lista + ")");
    }

    private DigitalInkRecognitionModel modelo() throws MlKitException {
        if (modelo != null) return modelo;
        for (String t : new String[]{"es-AR", "es-MX", "es-ES", "es"}) {
            DigitalInkRecognitionModelIdentifier m = DigitalInkRecognitionModelIdentifier.fromLanguageTag(t);
            if (m != null) { modelo = DigitalInkRecognitionModel.builder(m).build(); break; }
        }
        return modelo;
    }

    /** Deja el lector preparado; si falta el modelo, lo baja. */
    void preparar() {
        if (listo || bajando) return;
        try {
            final DigitalInkRecognitionModel m = modelo();
            if (m == null) { avisar(0, "error", JSONObject.quote("No está el lector de letra en español.")); return; }
            bajando = true;
            final RemoteModelManager g = RemoteModelManager.getInstance();
            g.isModelDownloaded(m).addOnSuccessListener(ya -> {
                if (ya) { quedarListo(m); return; }
                avisar(0, "bajando", "null");
                g.download(m, new DownloadConditions.Builder().build())
                        .addOnSuccessListener(v -> quedarListo(m))
                        .addOnFailureListener(e -> { bajando = false; avisar(0, "error", JSONObject.quote("No se pudo bajar el lector de letra: hace falta internet la primera vez.")); });
            }).addOnFailureListener(e -> { bajando = false; avisar(0, "error", JSONObject.quote("No se pudo iniciar el lector de letra.")); });
        } catch (Exception e) {
            bajando = false;
            avisar(0, "error", JSONObject.quote("No se pudo iniciar el lector de letra."));
        }
    }

    private void quedarListo(DigitalInkRecognitionModel m) {
        lector = DigitalInkRecognition.getClient(DigitalInkRecognizerOptions.builder(m).build());
        bajando = false;
        listo = true;
        avisar(0, "lista", "null");
    }

    /** datos: {w,h,t:[[[x,y,ms]…]…]}; antes: lo que ya está escrito, para que entienda mejor. */
    void leer(String datos, String antes, final int id) {
        if (!listo) { preparar(); return; }
        try {
            JSONObject o = new JSONObject(datos);
            JSONArray ts = o.getJSONArray("t");
            Ink.Builder tinta = Ink.builder();
            for (int i = 0; i < ts.length(); i++) {
                Ink.Stroke.Builder s = Ink.Stroke.builder();
                JSONArray t = ts.getJSONArray(i);
                for (int k = 0; k < t.length(); k++) {
                    JSONArray p = t.getJSONArray(k);
                    s.addPoint(Ink.Point.create((float) p.getDouble(0), (float) p.getDouble(1), p.getLong(2)));
                }
                tinta.addStroke(s.build());
            }
            RecognitionContext c = RecognitionContext.builder()
                    .setPreContext(antes == null ? "" : antes)
                    .setWritingArea(new WritingArea((float) o.getDouble("w"), (float) o.getDouble("h")))
                    .build();
            lector.recognize(tinta.build(), c).addOnSuccessListener(r -> {
                JSONArray a = new JSONArray();
                for (RecognitionCandidate x : r.getCandidates()) a.put(x.getText());
                avisar(id, "ok", a.toString());
            }).addOnFailureListener(e -> avisar(id, "error", JSONObject.quote("No se pudo leer la letra.")));
        } catch (Exception e) {
            avisar(id, "error", JSONObject.quote("No se pudo leer la letra."));
        }
    }
}
