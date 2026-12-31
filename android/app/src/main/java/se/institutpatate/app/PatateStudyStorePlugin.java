package se.institutpatate.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import org.json.JSONObject;

/** Narrow native bridge: each call has a fixed private database path. */
@CapacitorPlugin(name = "PatateStudyStore")
public class PatateStudyStorePlugin extends Plugin {
    private static final String DATABASE_NAME = "patate-study-v1.db";
    private interface Operation {
        JSONObject run(StudyDatabase store) throws Exception;
    }

    private void execute(PluginCall call, boolean initialize, Operation operation) {
        try {
            StudyDatabase.Scope scope = StudyDatabase.Scope.from(call.getObject("scope"));
            File database = getContext().getDatabasePath(DATABASE_NAME);
            JSONObject result;
            try (StudyDatabase store = StudyDatabase.open(database, scope, initialize)) {
                result = operation.run(store);
            }
            // No promise resolution while a transaction is still open.
            call.resolve(JSObject.fromJSONObject(result));
        } catch (StudyDatabase.StoreException error) {
            call.reject(error.getMessage(), error.code);
        } catch (Exception error) {
            // Do not expose SQL, raw event bodies or private file paths.
            call.reject("Lokal studiehistorik kunde inte hanteras.", "storage-error");
        }
    }

    @PluginMethod public void open(PluginCall call) {
        execute(call, true, StudyDatabase::readHead);
    }

    @PluginMethod public void readHead(PluginCall call) {
        execute(call, false, StudyDatabase::readHead);
    }

    @PluginMethod public void read(PluginCall call) {
        execute(call, false, StudyDatabase::read);
    }

    @PluginMethod public void append(PluginCall call) {
        execute(call, false, store -> store.append(call.getObject("expected"), call.getObject("event")));
    }
    private interface ExpansionOperation { JSONObject run(File file) throws Exception; }
    private void expand(PluginCall call, ExpansionOperation operation) {
        try {
            call.resolve(JSObject.fromJSONObject(operation.run(getContext().getDatabasePath(DATABASE_NAME))));
        } catch (StudyDatabase.StoreException error) {
            call.reject(error.getMessage(), error.code);
        } catch (Exception error) {
            call.reject("Lokal studiehistorik kunde inte hanteras.", "storage-error");
        }
    }
    @PluginMethod public void inspectRevision(PluginCall call) {
        expand(call, StudyDatabase::inspectRevision);
    }
    @PluginMethod public void activateRevision(PluginCall call) {
        expand(call, file -> StudyDatabase.activateRevision(file,call.getObject("expected"),call.getObject("target"),call.getString("fingerprint"),call.getString("manifestSha256")));
    }
    @PluginMethod public void inspectExpansion(PluginCall call) {
        expand(call, StudyDatabase::inspectExpansion);
    }
    @PluginMethod public void activateExpansion(PluginCall call) {
        expand(call, file -> StudyDatabase.activateExpansion(file,call.getObject("expected"),call.getObject("target"),call.getString("fingerprint")));
    }
}
