package se.institutpatate.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "PatateSQLiteProbe")
public class PatateSQLiteProbePlugin extends Plugin {
    @PluginMethod
    public void probe(PluginCall call) {
        try {
            JSObject result = new JSObject();
            result.put("version", SQLiteProbe.run());
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Native SQLite probe failed", "sqlite-probe-failed");
        }
    }
}
