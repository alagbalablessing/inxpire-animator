package com.inspireddzn.inxpire;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.util.Base64;
import android.util.SparseArray;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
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
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** InXpire Animator for Android: the same app as the website, with every file inside, so it needs no internet. */
public class MainActivity extends Activity {
  // the address Google keeps for files that live inside an app, so the page counts as a safe one
  private static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/app/index.html";
  private static final int PICK = 41, ASK = 42;
  private FrameLayout root;
  private WebView web;
  private ValueCallback<Uri[]> picking;
  private int crashes = 0;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    root = new FrameLayout(this); root.setBackgroundColor(Color.rgb(11, 12, 10));
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() { // keep clear of the clock, the buttons and the keyboard
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets w) {
        v.setPadding(w.getSystemWindowInsetLeft(), w.getSystemWindowInsetTop(), w.getSystemWindowInsetRight(), w.getSystemWindowInsetBottom());
        return w.consumeSystemWindowInsets();
      }
    });
    setContentView(root); listenForBack(); open();
    if (Build.VERSION.SDK_INT <= 28 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] { Manifest.permission.WRITE_EXTERNAL_STORAGE }, ASK);
  }

  private void open() {
    web = new WebView(this); web.setBackgroundColor(Color.rgb(11, 12, 10)); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setSupportZoom(false); s.setTextZoom(100); s.setUseWideViewPort(true); s.setLoadWithOverviewMode(false);
    web.addJavascriptInterface(new Saver(), "InXpirePhone");
    web.setWebViewClient(new Files()); web.setWebChromeClient(new Picker());
    root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    web.loadUrl(START);
  }

  /** Hands the page its own files from inside the app. Anything else opens in the browser. */
  private class Files extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
      Uri u = q.getUrl(); if (!HOST.equals(u.getHost())) return null;
      String p = u.getPath() == null ? "" : u.getPath(); Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-cache");
      if (!p.startsWith("/app/") || p.contains("..")) return missing(h);
      p = p.substring(5); if (p.length() == 0) p = "index.html";
      try { InputStream in = getAssets().open("www/" + p); String t = type(p); boolean text = t.startsWith("text/") || t.contains("json"); return new WebResourceResponse(t, text ? "utf-8" : null, 200, "OK", h, in); }
      catch (IOException e) { return missing(h); }
    }
    private WebResourceResponse missing(Map<String, String> h) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }

    @SuppressWarnings("deprecation")
    @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
      if (url.startsWith("https://" + HOST + "/")) return false;
      if (url.startsWith("https://")) try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (ActivityNotFoundException e) { /* no browser */ }
      return true;
    }

    /** Android closed the page to save memory: open it again instead of closing the app. The app then starts in its lighter mode. */
    public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (web != null) { root.removeView(web); web.destroy(); web = null; }
      if (picking != null) { picking = null; }
      if (++crashes < 6) root.postDelayed(new Runnable() { @Override public void run() { if (web == null && !isFinishing()) open(); } }, 250); else finish();
      return true;
    }
  }

  private static String type(String p) {
    String e = p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    if (e.equals("html")) return "text/html"; if (e.equals("js")) return "text/javascript"; if (e.equals("css")) return "text/css"; if (e.equals("json")) return "application/json";
    if (e.equals("webp")) return "image/webp"; if (e.equals("png")) return "image/png"; if (e.equals("jpg") || e.equals("jpeg")) return "image/jpeg"; if (e.equals("svg")) return "image/svg+xml";
    if (e.equals("woff2")) return "font/woff2"; if (e.equals("txt")) return "text/plain"; if (e.equals("mp4")) return "video/mp4"; return "application/octet-stream";
  }

  /** Choosing flyers and designs. */
  private class Picker extends WebChromeClient {
    @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams how) {
      if (picking != null) picking.onReceiveValue(null); picking = done; boolean pics = false;
      String[] want = how.getAcceptTypes(); if (want != null && want.length > 0) { pics = true; for (String t : want) for (String q : t.split(",")) if (!q.trim().startsWith("image/")) pics = false; }
      Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(pics ? "image/*" : "*/*"); // designs have no type of their own on phones, so every file is offered
      i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, how.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
      try { startActivityForResult(Intent.createChooser(i, "Choose a file"), PICK); return true; } catch (ActivityNotFoundException e) { picking = null; return false; }
    }
  }
  @Override protected void onActivityResult(int code, int ok, Intent d) {
    super.onActivityResult(code, ok, d); if (code != PICK || picking == null) return; Uri[] out = null;
    if (ok == RESULT_OK && d != null) { ClipData c = d.getClipData(); if (c != null && c.getItemCount() > 0) { out = new Uri[c.getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = c.getItemAt(i).getUri(); } else if (d.getData() != null) out = new Uri[] { d.getData() }; }
    picking.onReceiveValue(out); picking = null;
  }

  /** Saving: videos go to Movies, pictures to Pictures, the rest to Downloads, each in its own InXpire folder. */
  public class Saver {
    private class Job { OutputStream out; Uri uri; File file; String where; }
    private final SparseArray<Job> jobs = new SparseArray<Job>(); private int next = 1;

    @JavascriptInterface public synchronized int open(String name, String mime) {
      name = name == null ? "InXpire" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", " ").trim(); if (name.length() == 0) name = "InXpire"; if (name.length() > 120) name = name.substring(name.length() - 120);
      boolean film = mime != null && mime.startsWith("video/"), pic = mime != null && mime.startsWith("image/"); String dir = film ? Environment.DIRECTORY_MOVIES : pic ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS; Job j = new Job(); j.where = (film ? "Movies" : pic ? "Pictures" : "Downloads") + ", InXpire";
      try {
        if (Build.VERSION.SDK_INT >= 29) {
          ContentValues v = new ContentValues(); v.put("_display_name", name); v.put("mime_type", film || pic ? mime : "application/octet-stream"); v.put("relative_path", dir + "/InXpire"); v.put("is_pending", 1);
          j.uri = getContentResolver().insert(Uri.parse("content://media/external_primary/" + (film ? "video/media" : pic ? "images/media" : "downloads")), v); if (j.uri == null) return -1; j.out = getContentResolver().openOutputStream(j.uri);
        } else {
          File d = new File(Environment.getExternalStoragePublicDirectory(dir), "InXpire"); if (!d.isDirectory() && !d.mkdirs()) return -1; int dot = name.lastIndexOf('.'); String a = dot > 0 ? name.substring(0, dot) : name, b = dot > 0 ? name.substring(dot) : ""; j.file = new File(d, name); for (int n = 2; j.file.exists() && n < 500; n++) j.file = new File(d, a + " " + n + b); j.out = new FileOutputStream(j.file);
        }
        if (j.out == null) return -1; jobs.put(next, j); return next++;
      } catch (Exception e) { return -1; }
    }
    @JavascriptInterface public synchronized boolean write(int id, String data) { Job j = jobs.get(id); if (j == null) return false; try { j.out.write(Base64.decode(data, Base64.DEFAULT)); return true; } catch (Exception e) { return false; } }
    @JavascriptInterface public synchronized String close(int id) {
      Job j = jobs.get(id); if (j == null) return ""; jobs.remove(id);
      try { j.out.flush(); j.out.close(); if (j.uri != null) { ContentValues v = new ContentValues(); v.put("is_pending", 0); getContentResolver().update(j.uri, v, null, null); } else MediaScannerConnection.scanFile(MainActivity.this, new String[] { j.file.getAbsolutePath() }, null, null); return j.where; } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public synchronized void drop(int id) { Job j = jobs.get(id); if (j == null) return; jobs.remove(id); try { j.out.close(); } catch (Exception e) { /* already closed */ } try { ContentResolver r = getContentResolver(); if (j.uri != null) r.delete(j.uri, null, null); else if (j.file != null) j.file.delete(); } catch (Exception e) { /* nothing left behind */ } }
    /** The screen stays on while a video is being made. */
    @JavascriptInterface public void awake(final boolean on) { runOnUiThread(new Runnable() { @Override public void run() { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); } }); }
  }

  /** Back closes what is on top in the page. Only from the start screen does it leave the app. */
  private void back() {
    if (web == null) { finish(); return; }
    web.evaluateJavascript("(window.inxpireBack?window.inxpireBack():false)", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } });
  }
  @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }
  private void listenForBack() { // Android 13 and later send Back another way, which this app reaches by name
    if (Build.VERSION.SDK_INT < 33) return;
    try {
      Class<?> cb = Class.forName("android.window.OnBackInvokedCallback"); Object d = Activity.class.getMethod("getOnBackInvokedDispatcher").invoke(this);
      Object me = Proxy.newProxyInstance(cb.getClassLoader(), new Class<?>[] { cb }, new InvocationHandler() { @Override public Object invoke(Object p, Method m, Object[] a) { String n = m.getName(); if (n.equals("onBackInvoked")) back(); else if (n.equals("hashCode")) return System.identityHashCode(p); else if (n.equals("equals")) return p == a[0]; else if (n.equals("toString")) return "InXpireBack"; return null; } });
      Class.forName("android.window.OnBackInvokedDispatcher").getMethod("registerOnBackInvokedCallback", int.class, cb).invoke(d, 0, me);
    } catch (Exception e) { /* the older way still works */ }
  }

  @Override protected void onDestroy() { if (web != null) { root.removeView(web); web.destroy(); web = null; } super.onDestroy(); }
}
