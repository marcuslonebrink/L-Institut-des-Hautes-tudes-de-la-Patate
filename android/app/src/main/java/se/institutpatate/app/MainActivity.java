package se.institutpatate.app;

import android.content.res.Configuration;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PatateSQLiteProbePlugin.class);
        registerPlugin(PatateStudyStorePlugin.class);
        registerPlugin(PatateNavigationPlugin.class);
        super.onCreate(savedInstanceState);
        applySystemTextSize(getResources().getConfiguration());
    }

    @Override
    public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        applySystemTextSize(configuration);
    }

    private void applySystemTextSize(Configuration configuration) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        // The WebView's text zoom follows the system font scale. In-place
        // changes must not recreate or restart the current study screen.
        getBridge().getWebView().getSettings().setTextZoom(
            Math.max(1, Math.round(configuration.fontScale * 100f)));
    }
}
