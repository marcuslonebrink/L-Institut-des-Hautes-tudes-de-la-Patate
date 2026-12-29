package se.institutpatate.app;

import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Narrow, local navigation bridge. No study data or screen text is sent. */
@CapacitorPlugin(name = "PatateNavigation")
public final class PatateNavigationPlugin extends Plugin {
    private OnBackPressedCallback callback;

    @Override public void load() {
        getActivity().runOnUiThread(() -> {
            callback = new OnBackPressedCallback(true) {
                @Override public void handleOnBackPressed() {
                    // Before the study UI is mounted (or if boot failed), normal
                    // Android task backgrounding is safe. Never reload WebView.
                    if (hasListeners("backButton")) {
                        notifyListeners("backButton", new JSObject());
                    } else {
                        getActivity().moveTaskToBack(true);
                    }
                }
            };
            getActivity().getOnBackPressedDispatcher().addCallback(getActivity(), callback);
        });
    }

    @PluginMethod public void background(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            getActivity().moveTaskToBack(true);
            call.resolve();
        });
    }

    @Override protected void handleOnDestroy() {
        getActivity().runOnUiThread(() -> {
            if (callback != null) callback.remove();
        });
        super.handleOnDestroy();
    }
}
