# App de Android del panel (Burger Steak)

La app contiene solo el panel del restaurante (`VITE_APP_MODE=panel`, `.env.panel`) empaquetado con Capacitor 7. Se conecta directo a Supabase; la tienda de los clientes sigue en la web.

## Cómo se compila

1. Cada cambio en `foodflow/**` dispara `.github/workflows/foodflow-android.yml`.
2. El workflow genera el artefacto **panel-burger-steak-apk**, con dos archivos:
   - `app-debug.apk`: firmado con una llave de depuración distinta en cada compilación.
   - `app-release-unsigned.apk`: sin firmar.
3. El número de versión es el número de la compilación en GitHub (`GITHUB_RUN_NUMBER`), así cada APK nuevo se instala encima del anterior.

## Firma (importante)

Las actualizaciones solo se instalan encima de la app existente si están firmadas con **la misma llave**:

- Llave: `panel-burger-steak.p12` (PKCS12, alias `panel`). Se entregó al dueño junto con su contraseña. **No se sube al repositorio**, porque es público.
- Para firmar un APK nuevo se usa `apksig`, la biblioteca oficial de Google, publicada en `dl.google.com/android/maven2`:

```java
// Sign.java (ver historial de la sesión): ApkSigner con v1 + v2 + v3
KS_PASS=… java -cp apksig.jar:. Sign app-release-unsigned.apk PanelBurgerSteak.apk panel-burger-steak.p12 panel
```

Alternativa automática: guardar la llave como secretos del repositorio (Settings → Secrets → Actions: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`) y agregar el paso de firma al workflow.

## Instalar en el celular o tableta

1. Copia `PanelBurgerSteak.apk` al dispositivo (WhatsApp, Drive o cable) y ábrelo.
2. Android pide permitir "Instalar apps desconocidas" para esa app (Drive, Archivos, WhatsApp). Acéptalo solo para este archivo.
3. Abre **Panel Burger Steak** y entra con tu correo.

## Configuración en el panel

En **Ajustes → Información → Dirección de tu tienda en internet** escribe la dirección donde piden tus clientes (ej. `https://burgersteak.netlify.app`). La app la usa para el QR, "Compartir" y los avisos de WhatsApp.
