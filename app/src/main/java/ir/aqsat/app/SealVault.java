package ir.aqsat.app;

import android.content.Context;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.Inflater;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * گاوصندوق دارایی‌های وب.
 *
 * تمام فایل‌های HTML/CSS/JS برنامه در زمان ساخت با AES-256-GCM رمز می‌شوند
 * و فقط در حافظه رمزگشایی می‌شوند؛ چیزی روی دیسک به‌صورت متن ساده نمی‌ماند.
 * کلید بین چند قطعه تقسیم شده و در زمان اجرا بازسازی می‌شود.
 */
public final class SealVault {

    private static final String BLOB = "seal.bin";
    private static final byte[] MAGIC = new byte[]{'M', 'Y', 'C', 'S', '1'};

    /* کلید ۳۲ بایتی، سه‌تکه و وارونه (مقدارها با mask دوباره ساخته می‌شوند) */
    private static final int[] K1 = {0x4B, 0x62, 0x37, 0x5A, 0x21, 0x3D, 0x70, 0x18};
    private static final int[] K2 = {0x6F, 0x25, 0x59, 0x2C, 0x48, 0x13, 0x66, 0x3A};
    private static final int[] K3 = {0x1D, 0x74, 0x2A, 0x51, 0x39, 0x0C, 0x57, 0x45};
    private static final int[] K4 = {0x33, 0x1B, 0x60, 0x47, 0x2E, 0x55, 0x19, 0x4A};
    private static final int MASK = 0x5A;

    private final Map<String, byte[]> files = new HashMap<String, byte[]>();

    private SealVault() { }

    private static byte[] key() {
        int[][] parts = {K1, K2, K3, K4};
        byte[] out = new byte[32];
        int p = 0;
        for (int[] part : parts) {
            for (int v : part) {
                out[p++] = (byte) (v ^ MASK);
            }
        }
        return out;
    }

    public static SealVault open(Context ctx) {
        SealVault v = new SealVault();
        try {
            InputStream in = ctx.getAssets().open(BLOB);
            DataInputStream din = new DataInputStream(in);
            byte[] magic = new byte[MAGIC.length];
            din.readFully(magic);
            for (int i = 0; i < MAGIC.length; i++) {
                if (magic[i] != MAGIC[i]) { din.close(); return v; }
            }
            byte[] nonce = new byte[12];
            din.readFully(nonce);
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[16384];
            int n;
            while ((n = din.read(chunk)) > 0) buf.write(chunk, 0, n);
            din.close();

            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key(), "AES"), new GCMParameterSpec(128, nonce));
            byte[] plain = c.doFinal(buf.toByteArray());

            DataInputStream p = new DataInputStream(new ByteArrayInputStream(plain));
            while (p.available() > 0) {
                String name = p.readUTF();
                int len = p.readInt();
                byte[] comp = new byte[len];
                p.readFully(comp);

                Inflater inf = new Inflater(true);
                inf.setInput(comp);
                ByteArrayOutputStream out = new ByteArrayOutputStream(len * 3 + 64);
                byte[] ob = new byte[16384];
                while (!inf.finished()) {
                    int k = inf.inflate(ob);
                    if (k <= 0) break;
                    out.write(ob, 0, k);
                }
                inf.end();

                v.files.put(name, out.toByteArray());
            }
        } catch (Throwable t) {
            /* اگر گاوصندوق باز نشد، برنامه از دارایی‌های ساده استفاده می‌کند */
        }
        return v;
    }

    public boolean has(String path) {
        return files.containsKey(path);
    }

    public byte[] get(String path) {
        return files.get(path);
    }

    public int count() {
        return files.size();
    }

    public static String mimeOf(String path) {
        String p = path.toLowerCase();
        if (p.endsWith(".html") || p.endsWith(".htm")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }
}
