package mx.sonalitas.panel;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Panel de SonAlitas: abre el panel web dentro de la app.
 *  Los enlaces de WhatsApp, teléfono y mapas se abren en su app. */
public class MainActivity extends Activity {
  private static final String PANEL = "https://togomorales28-max.github.io/claude-workspace/sonalitas/panel.html";
  private WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#f1eeea"));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setUserAgentString(s.getUserAgentString() + " SonAlitasPanel/1.0");
    web.setWebViewClient(new Cliente(this));
    setContentView(web);
    if (b != null) web.restoreState(b); else web.loadUrl(PANEL);
  }
  @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
