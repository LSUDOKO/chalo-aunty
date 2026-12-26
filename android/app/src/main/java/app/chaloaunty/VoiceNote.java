package app.chaloaunty;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.nio.file.Files;

/** Lends one file, Aunty's latest voice note, to the app the walker picks in the share sheet. */
public class VoiceNote extends ContentProvider {
    private static File file(Context c) { return new File(c.getCacheDir(), "aunty.mp3"); }

    static Intent share(Context c, String text, byte[] mp3) throws IOException {
        Files.write(file(c).toPath(), mp3);
        Uri uri = Uri.parse("content://" + c.getPackageName() + ".note/aunty.mp3");
        Intent send = new Intent(Intent.ACTION_SEND).setType("audio/mpeg").putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(android.content.ClipData.newRawUri(null, uri));
        return Intent.createChooser(send, null);
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri uri) { return "audio/mpeg"; }
    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
        MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
        c.addRow(new Object[] { "aunty.mp3", file(getContext()).length() });
        return c;
    }
    @Override public Uri insert(Uri uri, ContentValues v) { return null; }
    @Override public int update(Uri uri, ContentValues v, String where, String[] args) { return 0; }
    @Override public int delete(Uri uri, String where, String[] args) { return 0; }
}
