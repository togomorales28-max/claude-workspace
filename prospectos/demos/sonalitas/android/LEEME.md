# APK del Panel SonAlitas

App Android sencilla (WebView) que abre el panel publicado en
https://sonalitas.github.io/admin/
Los enlaces de WhatsApp, teléfono y mapas se abren en su propia app, y la pantalla se queda encendida.

Se compila sin Gradle con el SDK de Android (platform 34, build-tools 34.0.0):
aapt2 compile/link → javac → d8 → zip → zipalign → apksigner.
