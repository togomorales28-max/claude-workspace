package mx.sonalitas.panel;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Deja el panel dentro de la app; WhatsApp, teléfono y mapas se abren en su propia app. */
public class Cliente extends WebViewClient {
  private final Activity act;
  public Cliente(Activity a) { act = a; }
  @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
    Uri u = r.getUrl();
    String host = u.getHost() == null ? "" : u.getHost();
    if (("https".equals(u.getScheme()) || "http".equals(u.getScheme())) && host.endsWith("github.io")) return false;
    try { act.startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
    return true;
  }
}
