package io.github.gabrielhenriqueaf.gymling;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * A única tela do APK: um navegador embutido (WebView) que mostra o app guardado dentro do próprio APK.
 * Nada vem da internet. O outro lado da conversa com o app está em app/android.js.
 */
public final class Principal extends Activity {
    // Endereço de mentira, reservado pelo Google para arquivos de dentro do APK. Não mude: os treinos ficam guardados nele.
    private static final String CASA = "appassets.androidplatform.net";
    /** Os únicos endereços da internet que o app usa: os do grupo de amigos (app/nuvem.js). */
    private static final List<String> NUVEM = Arrays.asList("identitytoolkit.googleapis.com", "securetoken.googleapis.com", "firestore.googleapis.com");
    private static final String INICIO = "https://" + CASA + "/index.html";
    private static final int SALVAR = 1;
    private static final int ESCOLHER = 2;
    private static final int FOTOGRAFAR = 3;

    private static final Map<String, String> TIPOS = new HashMap<>();
    static {
        TIPOS.put("html", "text/html");
        TIPOS.put("js", "text/javascript");
        TIPOS.put("css", "text/css");
        TIPOS.put("webmanifest", "application/manifest+json");
        TIPOS.put("webp", "image/webp");
        TIPOS.put("png", "image/png");
        TIPOS.put("svg", "image/svg+xml");
        TIPOS.put("txt", "text/plain");
    }

    private WebView tela;
    private ValueCallback<Uri[]> aoEscolher;
    private volatile boolean salvando;

    @Override
    protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        tela = new WebView(this);
        tela.setBackgroundColor(getColor(R.color.fundo));
        WebSettings s = tela.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // é aqui que os treinos ficam guardados
        s.setAllowFileAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " GymlingAndroid/1");
        tela.addJavascriptInterface(new Ponte(), "GymlingAndroid");
        tela.setWebViewClient(new Paginas());
        tela.setWebChromeClient(new Arquivos());
        setContentView(tela);
        if (guardado == null) FotoDePassagem.apagar(this); // sobra de uma vez em que o app fechou no meio
        if (guardado == null || tela.restoreState(guardado) == null) tela.loadUrl(INICIO);
    }

    @Override
    protected void onSaveInstanceState(Bundle saida) {
        super.onSaveInstanceState(saida);
        tela.saveState(saida);
    }

    @Override
    protected void onDestroy() {
        ((android.view.ViewGroup) tela.getParent()).removeView(tela);
        tela.destroy();
        super.onDestroy();
    }

    /** Primeiro fecha a janela aberta no app; sem janela, volta de tela; na primeira tela, sai. */
    @Override
    @SuppressWarnings("deprecation") // o jeito novo só existe do Android 13 em diante
    public void onBackPressed() {
        tela.evaluateJavascript("!!window.gymlingVoltar && window.gymlingVoltar()", fechou -> {
            if ("true".equals(fechou)) return;
            if (tela.canGoBack()) tela.goBack();
            else finish();
        });
    }

    private void avisar(String texto) {
        Toast.makeText(this, texto, Toast.LENGTH_LONG).show();
    }

    private void abrirFora(Uri endereco) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, endereco));
        } catch (ActivityNotFoundException e) {
            avisar("Não achei um app para abrir este link.");
        }
    }

    // --- salvar e escolher arquivos ---

    /** O texto espera num arquivo temporário: o Android pode fechar o app enquanto a pessoa escolhe a pasta. */
    private File espera() {
        return new File(getCacheDir(), "copia-esperando");
    }

    private void contarSeSalvou(boolean deuCerto) {
        tela.evaluateJavascript("window.gymlingSalvou && window.gymlingSalvou(" + deuCerto + ")", null);
    }

    private boolean gravar(Uri destino) {
        try (InputStream de = new FileInputStream(espera()); OutputStream para = getContentResolver().openOutputStream(destino, "wt")) {
            if (para == null) return false;
            copiar(de, para);
            return true;
        } catch (IOException | RuntimeException e) { // cada app de arquivos falha de um jeito
            return false;
        }
    }

    private static void copiar(InputStream de, OutputStream para) throws IOException {
        byte[] parte = new byte[8192];
        for (int n; (n = de.read(parte)) > 0; ) para.write(parte, 0, n);
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent dados) {
        super.onActivityResult(pedido, resultado, dados);
        Uri arquivo = resultado == RESULT_OK && dados != null ? dados.getData() : null;
        if (pedido == SALVAR) {
            boolean deuCerto = arquivo != null && gravar(arquivo);
            if (arquivo != null) avisar(deuCerto ? "Arquivo salvo." : "Não deu para salvar. Tente em outra pasta.");
            espera().delete();
            salvando = false;
            contarSeSalvou(deuCerto);
        } else if (pedido == ESCOLHER) {
            responderEscolha(arquivo, "O celular reiniciou o app enquanto você escolhia. Escolha o arquivo de novo.");
        } else if (pedido == FOTOGRAFAR) {
            boolean tirou = resultado == RESULT_OK && FotoDePassagem.temFoto(this);
            if (!tirou || aoEscolher == null) FotoDePassagem.apagar(this);
            responderEscolha(tirou ? FotoDePassagem.ENDERECO : null, "O celular reiniciou o app enquanto você tirava a foto. Tire de novo.");
        }
    }

    /** Entrega ao app o arquivo escolhido. Se o Android reiniciou o app no meio, ninguém mais espera por ele: a pessoa é avisada. */
    private void responderEscolha(Uri arquivo, String seReiniciou) {
        if (aoEscolher != null) aoEscolher.onReceiveValue(arquivo == null ? null : new Uri[] {arquivo});
        else if (arquivo != null) avisar(seReiniciou);
        aoEscolher = null;
    }

    /** O que o app pode pedir ao celular. Só as páginas de dentro do APK têm acesso, porque nenhuma outra abre aqui. */
    private final class Ponte {
        @JavascriptInterface
        public void salvar(String nome, String tipo, String texto) {
            if (salvando) return; // toque duplo: a tela de salvar já está abrindo
            salvando = true;
            boolean guardou;
            try (OutputStream para = new FileOutputStream(espera())) {
                para.write(texto.getBytes(StandardCharsets.UTF_8));
                guardou = true;
            } catch (IOException e) {
                guardou = false;
            }
            boolean pronto = guardou;
            runOnUiThread(() -> {
                try {
                    if (!pronto) throw new ActivityNotFoundException();
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(tipo).putExtra(Intent.EXTRA_TITLE, nome), SALVAR);
                } catch (ActivityNotFoundException e) {
                    salvando = false;
                    avisar("Este celular não deixou salvar o arquivo.");
                    contarSeSalvou(false);
                }
            });
        }

        @JavascriptInterface
        public void fotoGuardada() {
            FotoDePassagem.apagar(Principal.this);
        }

        @JavascriptInterface
        public void telaAcesa(boolean sim) {
            runOnUiThread(() -> {
                if (sim) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @SuppressWarnings("deprecation")
        @JavascriptInterface
        public void cor(String cor, boolean escuro) {
            int fundo;
            try {
                fundo = Color.parseColor(cor);
            } catch (IllegalArgumentException e) {
                return;
            }
            runOnUiThread(() -> {
                getWindow().setStatusBarColor(fundo);
                tela.setBackgroundColor(fundo);
                int claras = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) { // antes disso os botões do celular são sempre brancos
                    getWindow().setNavigationBarColor(fundo);
                    claras |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
                getWindow().getDecorView().setSystemUiVisibility(escuro ? 0 : claras);
            });
        }

        @JavascriptInterface
        public void calendario(String inicio, String fim, String regra) {
            Intent evento = new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, Long.parseLong(inicio))
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, Long.parseLong(fim))
                .putExtra(CalendarContract.Events.TITLE, "Treino")
                .putExtra(CalendarContract.Events.DESCRIPTION, "Lembrete criado pelo Gymling.")
                .putExtra(CalendarContract.Events.RRULE, regra);
            runOnUiThread(() -> {
                try {
                    startActivity(evento);
                } catch (ActivityNotFoundException e) {
                    avisar("Não achei um calendário neste celular.");
                }
            });
        }
    }

    /** Entrega os arquivos de dentro do APK, deixa o grupo falar com o servidor dele e barra qualquer outro endereço. */
    private final class Paginas extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest pedido) {
            Uri u = pedido.getUrl();
            if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return null;
            if ("https".equals(u.getScheme()) && NUVEM.contains(u.getHost())) return null; // null: o navegador busca na internet
            String caminho = u.getPath() == null ? "" : u.getPath().substring(Math.min(1, u.getPath().length()));
            String tipo = TIPOS.get(caminho.substring(caminho.lastIndexOf('.') + 1));
            if (CASA.equals(u.getHost()) && tipo != null) {
                try {
                    return resposta(200, "OK", tipo, getAssets().open(caminho));
                } catch (IOException e) {
                    // não existe: cai no 404
                }
            }
            return resposta(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0]));
        }

        private WebResourceResponse resposta(int codigo, String motivo, String tipo, InputStream corpo) {
            return new WebResourceResponse(tipo, tipo.startsWith("image/") && !tipo.contains("svg") ? null : "utf-8", codigo, motivo,
                Collections.singletonMap("Cache-Control", "no-cache"), corpo);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest pedido) {
            if (CASA.equals(pedido.getUrl().getHost())) return false;
            abrirFora(pedido.getUrl());
            return true;
        }

        /** Com pouca memória o Android pode encerrar o navegador embutido. Abre de novo em vez de fechar o app. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    private final class Arquivos extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> resposta, FileChooserParams p) {
            if (aoEscolher != null) aoEscolher.onReceiveValue(null);
            aoEscolher = resposta;
            String[] tipos = p.getAcceptTypes();
            boolean imagem = tipos != null && tipos.length > 0 && tipos[0].startsWith("image/");
            boolean camera = imagem && p.isCaptureEnabled();
            try {
                if (camera) startActivityForResult(pedidoDeFoto(), FOTOGRAFAR);
                else if (imagem) startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), ESCOLHER);
                // Todos os tipos: muitos celulares não reconhecem .json. O app confere o arquivo antes de usar.
                else startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), ESCOLHER);
                return true;
            } catch (ActivityNotFoundException | SecurityException e) {
                aoEscolher = null;
                avisar(camera ? "Não consegui abrir a câmera. Tire a foto fora do app e escolha da galeria." : "Este celular não deixou escolher o arquivo.");
                return false;
            }
        }

        private Intent pedidoDeFoto() {
            Uri destino = FotoDePassagem.nova(Principal.this);
            Intent foto = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, destino)
                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            foto.setClipData(ClipData.newRawUri(null, destino)); // é por aqui que o empréstimo do arquivo chega ao app de câmera
            return foto;
        }
    }
}
