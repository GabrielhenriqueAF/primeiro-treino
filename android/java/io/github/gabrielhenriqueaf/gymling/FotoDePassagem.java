package io.github.gabrielhenriqueaf.gymling;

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

/**
 * Empresta ao app de câmera um único arquivo, dentro da pasta do Gymling, para ele gravar a foto.
 * Assim a foto não passa pela galeria. O app a lê, guarda a versão reduzida e apaga esta.
 */
public final class FotoDePassagem extends ContentProvider {
    static final Uri ENDERECO = Uri.parse("content://io.github.gabrielhenriqueaf.gymling.foto/foto.jpg");

    private static File arquivo(Context c) {
        return new File(c.getCacheDir(), "foto-de-passagem.jpg");
    }

    /** Começa do zero e devolve o endereço para entregar à câmera. */
    static Uri nova(Context c) {
        apagar(c);
        return ENDERECO;
    }

    static boolean temFoto(Context c) {
        return arquivo(c).length() > 0;
    }

    static void apagar(Context c) {
        arquivo(c).delete();
        c.revokeUriPermission(ENDERECO, Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }

    @Override
    public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        if (!ENDERECO.equals(u)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(arquivo(getContext()), ParcelFileDescriptor.parseMode(modo));
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public String getType(Uri u) {
        return "image/jpeg";
    }

    /** Nome e tamanho: alguns navegadores e câmeras perguntam antes de abrir. */
    @Override
    public Cursor query(Uri u, String[] colunas, String onde, String[] valores, String ordem) {
        MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        c.addRow(new Object[] {"foto.jpg", arquivo(getContext()).length()});
        return c;
    }

    @Override
    public Uri insert(Uri u, ContentValues v) {
        return null;
    }

    @Override
    public int delete(Uri u, String onde, String[] valores) {
        return 0;
    }

    @Override
    public int update(Uri u, ContentValues v, String onde, String[] valores) {
        return 0;
    }
}
