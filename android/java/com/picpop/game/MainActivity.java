package com.picpop.game;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;

/** Full-screen WebView around the web game. The game itself lives in ../src, not here. */
public class MainActivity extends Activity {
    // Back acts like Escape in the game; returns true when there is nothing left to go back to.
    private static final String BACK_JS =
        "(function () {"
        + "const shown = (id) => !document.getElementById(id).classList.contains('hidden');"
        + "if (shown('screen-menu') && !shown('overlay')) return true;"
        + "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));"
        + "return false;"
        + "})()";

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // localStorage holds the player's progress
        web.setBackgroundColor(0xFFC79BFF);
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideSystemBars();
    }

    @SuppressWarnings("deprecation") // the replacement needs API 30; this works from API 26 up
    private void hideSystemBars() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript(BACK_JS, (atMenu) -> {
            if (!"false".equals(atMenu)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
