package se.institutpatate.app;

import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteException;
import java.io.File;
import java.util.Objects;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Append-only local store. No arbitrary SQL, caller-provided path, delete,
 * arbitrary migration, import or reset bridge method. The sole migration is
 * fixed additive and separately pinned revision transitions, with a snapshot CAS. The TS reducer verifies the
 * complete study event before append and during replay.
 *
 * Uses ordinary SQLite tables with explicit constraints, not STRICT (older
 * Android SQLite releases do not support STRICT). Every append is a single
 * native transaction and success is returned only after endTransaction().
 */
final class StudyDatabase implements AutoCloseable {
    private static final long MAX_SAFE_INTEGER = 9007199254740991L;
    private static final int SCHEMA_VERSION = 1;
    private static Scope oldScope() throws StoreException { return new Scope("pack.gastronomy-core","0.1.1"); }
    private static Scope middleScope() throws StoreException { return new Scope("pack.gastronomy-core","0.2.0"); }
    private static Scope newScope() throws StoreException { return new Scope("pack.gastronomy-core","0.3.0"); }
    private static Scope revisionScope() throws StoreException { return new Scope("pack.gastronomy-core","0.9.9"); }
    private static final String REVISION_MANIFEST_SHA256 = "0d39f2d730cd869daf3bbdae1d9baa3ed9b95dd1c2f6facee3983fb2c31d526f";
    private static boolean revisionSource(Scope scope) throws StoreException {
        return priorScope(scope) || scope.matches(newScope());
    }
    private static boolean priorScope(Scope scope) throws StoreException {
        return scope.matches(oldScope()) || scope.matches(middleScope());
    }
    private static boolean historicalAllowed(Scope active, Scope event) throws StoreException {
        return active.matches(event) ||
            (active.matches(middleScope()) && event.matches(oldScope())) ||
            (active.matches(newScope()) && priorScope(event)) ||
            (active.matches(revisionScope()) && revisionSource(event));
    }
    private final SQLiteDatabase db;
    private final Scope scope;

    static final class StoreException extends Exception {
        final String code;
        StoreException(String code, String message) { super(message); this.code = code; }
    }

    static final class Scope {
        final String packId;
        final String contentVersion;

        Scope(String packId, String contentVersion) throws StoreException {
            if (packId == null || packId.length() > 96 ||
                    !packId.matches("pack\\.[a-z0-9]+(?:-[a-z0-9]+)*") ||
                    contentVersion == null ||
                    !contentVersion.matches("(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})")) {
                throw new StoreException("invalid-storage", "Ogiltig lagringsidentitet.");
            }
            this.packId = packId;
            this.contentVersion = contentVersion;
        }

        static Scope from(JSONObject object) throws StoreException {
            return new Scope(string(object, "packId"), string(object, "contentVersion"));
        }

        boolean matches(Scope other) {
            return packId.equals(other.packId) && contentVersion.equals(other.contentVersion);
        }
    }

    private static final class Head {
        final Scope scope;
        final long count;
        final String lastEventId;

        Head(Scope scope, long count, String lastEventId) throws StoreException {
            if (count < 0 || count > MAX_SAFE_INTEGER ||
                    (count == 0 ? lastEventId != null : !validId(lastEventId))) {
                throw new StoreException("invalid-storage", "Ogiltigt logghuvud.");
            }
            this.scope = scope;
            this.count = count;
            this.lastEventId = lastEventId;
        }

        static Head from(JSONObject object) throws StoreException {
            if (object == null || !object.has("lastEventId"))
                throw new StoreException("invalid-storage", "Logghuvud saknas.");
            Object value = object.opt("lastEventId");
            if (value != JSONObject.NULL && !(value instanceof String))
                throw new StoreException("invalid-storage", "Ogiltigt event-ID i logghuvud.");
            return new Head(Scope.from(object), integer(object, "count"), value == JSONObject.NULL ? null : (String) value);
        }

        boolean matches(Head other) {
            return scope.matches(other.scope) && count == other.count && Objects.equals(lastEventId, other.lastEventId);
        }

        JSONObject json() throws JSONException {
            return new JSONObject().put("packId", scope.packId).put("contentVersion", scope.contentVersion)
                    .put("count", count).put("lastEventId", lastEventId == null ? JSONObject.NULL : lastEventId);
        }
    }

    private StudyDatabase(SQLiteDatabase db, Scope scope) { this.db = db; this.scope = scope; }

    private static boolean validId(String value) {
        return value != null && value.matches("[A-Za-z0-9_-]{1,80}");
    }

    private static String string(JSONObject object, String key) throws StoreException {
        Object value = object == null ? null : object.opt(key);
        if (!(value instanceof String))
            throw new StoreException("invalid-storage", "Ogiltigt textfält i lagringsanrop.");
        return (String) value;
    }

    private static long integer(JSONObject object, String key) throws StoreException {
        Object value = object == null ? null : object.opt(key);
        // JSONObject's getLong() accepts numeric strings/truncates doubles.
        if (!(value instanceof Number))
            throw new StoreException("invalid-storage", "Ogiltigt heltalsfält i lagringsanrop.");
        double number = ((Number) value).doubleValue();
        if (!Double.isFinite(number) || number < 0 || number > MAX_SAFE_INTEGER || number != Math.floor(number))
            throw new StoreException("invalid-storage", "Ogiltigt heltalsfält i lagringsanrop.");
        return (long) number;
    }

    static StudyDatabase open(File file, Scope scope, boolean initialize) throws Exception {
        // Only the explicit open command may initialize a brand-new database.
        // Reopening an existing, incomplete or corrupt file never creates
        // missing tables or metadata and never deletes the file.
        boolean existed = file.exists();
        if (!existed && !initialize)
            throw new StoreException("invalid-storage", "Studiehistoriken saknas.");
        File directory = file.getParentFile();
        if (directory == null || (!directory.isDirectory() && !directory.mkdirs() && !directory.isDirectory()))
            throw new StoreException("storage-error", "Lagringsmappen kunde inte öppnas.");

        int flags = SQLiteDatabase.OPEN_READWRITE | (initialize && !existed ? SQLiteDatabase.CREATE_IF_NECESSARY : 0);
        // Android's default corruption handler may delete a damaged file.
        // Deliberately refuse that recovery mechanism; preserve user history.
        SQLiteDatabase database = SQLiteDatabase.openDatabase(file.getPath(), null, flags,
                corrupted -> { throw new SQLiteException("Studiehistoriken är skadad; filen bevaras."); });
        StudyDatabase store = new StudyDatabase(database, scope);
        try {
            database.execSQL("PRAGMA synchronous=FULL;");
            if (initialize) store.initialize(!existed);
            return store;
        } catch (Exception error) {
            database.close();
            throw error;
        }
    }

    private void requireDurableWrite() throws StoreException {
        try (Cursor cursor = db.rawQuery("PRAGMA synchronous", null)) {
            if (!cursor.moveToFirst() || cursor.getInt(0) < 2)
                throw new StoreException("storage-error", "Beständig transaktionsinställning kunde inte säkerställas.");
        }
    }

    private void initialize(boolean mayCreate) throws Exception {
        db.beginTransaction();
        try {
            requireDurableWrite();
            long userTables;
            try (Cursor cursor = db.rawQuery("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name <> 'android_metadata'", null)) {
                if (!cursor.moveToFirst()) throw new StoreException("invalid-storage", "Databasschema saknas.");
                userTables = cursor.getLong(0);
            }
            if (userTables == 0 && mayCreate) {
                db.execSQL("CREATE TABLE study_scope (singleton INTEGER PRIMARY KEY CHECK(singleton=1), "
                        + "schema_version INTEGER NOT NULL CHECK(typeof(schema_version)='integer'), "
                        + "pack_id TEXT NOT NULL CHECK(typeof(pack_id)='text'), "
                        + "content_version TEXT NOT NULL CHECK(typeof(content_version)='text'))");
                db.execSQL("CREATE TABLE study_event (sequence INTEGER PRIMARY KEY CHECK(sequence>0 AND sequence<=9007199254740991), "
                        + "event_id TEXT NOT NULL UNIQUE CHECK(typeof(event_id)='text'), "
                        + "presentation_id TEXT NOT NULL UNIQUE CHECK(typeof(presentation_id)='text'), "
                        + "body TEXT NOT NULL CHECK(typeof(body)='text'))");
                db.execSQL("INSERT INTO study_scope VALUES(1,?,?,?)",
                        new Object[]{SCHEMA_VERSION, scope.packId, scope.contentVersion});
            } else if (userTables != 2) {
                throw new StoreException("invalid-storage", "Studieloggens tabeller saknas eller har ändrats.");
            }
            headInsideTransaction();
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }

    private Head headInsideTransaction() throws Exception {
        try (Cursor cursor = db.rawQuery("SELECT singleton,schema_version,pack_id,content_version FROM study_scope", null)) {
            if (!cursor.moveToFirst() || cursor.getType(0) != Cursor.FIELD_TYPE_INTEGER ||
                    cursor.getLong(0) != 1 || cursor.getType(1) != Cursor.FIELD_TYPE_INTEGER ||
                    cursor.getType(2) != Cursor.FIELD_TYPE_STRING || cursor.getType(3) != Cursor.FIELD_TYPE_STRING)
                throw new StoreException("invalid-storage", "Loggens metadata kan inte läsas.");
            if (cursor.getLong(1) != SCHEMA_VERSION)
                throw new StoreException("unsupported-storage", "Okänd lagringsversion.");
            Scope active = new Scope(cursor.getString(2), cursor.getString(3));
            if (cursor.moveToNext()) throw new StoreException("invalid-storage", "Duplicerad loggidentitet.");
            if (!active.matches(scope))
                throw new StoreException("storage-scope-mismatch", "Befintlig logg kräver uttrycklig migrering.");
        }
        try (Cursor cursor = db.rawQuery("SELECT sequence,event_id FROM study_event ORDER BY sequence DESC LIMIT 1", null)) {
            if (!cursor.moveToFirst()) return new Head(scope, 0, null);
            if (cursor.getType(0) != Cursor.FIELD_TYPE_INTEGER || cursor.getType(1) != Cursor.FIELD_TYPE_STRING)
                throw new StoreException("invalid-storage", "Ogiltig loggrad.");
            return new Head(scope, cursor.getLong(0), cursor.getString(1));
        }
    }

    JSONObject readHead() throws Exception {
        JSONObject result;
        db.beginTransactionNonExclusive();
        try {
            result = headInsideTransaction().json();
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
        return result;
    }

    private void checkIdentity(JSONObject event, long sequence, String eventId, String presentationId, boolean historical) throws StoreException {
        if (sequence < 1 || integer(event, "sequence") != sequence || !validId(eventId) ||
                !eventId.equals(string(event, "eventId")) || presentationId == null ||
                presentationId.length() > 128 ||
                !presentationId.matches("p\\.[A-Za-z0-9_-]{1,80}\\.[1-9][0-9]*\\.(0|[1-9][0-9]*)") ||
                !presentationId.equals(string(event, "presentationId")) ||
                !(historical ? historicalAllowed(scope,Scope.from(event)) : scope.matches(Scope.from(event)))) {
            throw new StoreException("invalid-storage", "Loggens radidentitet stämmer inte.");
        }
    }

    private JSONObject snapshotInsideTransaction() throws Exception {
        Head head = headInsideTransaction();
        JSONArray events = new JSONArray();
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        long count = 0;
        try (Cursor rows = db.rawQuery("SELECT sequence,event_id,presentation_id,body FROM study_event ORDER BY sequence", null)) {
            while (rows.moveToNext()) {
                if (rows.getType(0) != Cursor.FIELD_TYPE_INTEGER ||
                    rows.getType(1) != Cursor.FIELD_TYPE_STRING ||
                    rows.getType(2) != Cursor.FIELD_TYPE_STRING ||
                    rows.getType(3) != Cursor.FIELD_TYPE_STRING || rows.getLong(0) != ++count)
                    throw new StoreException("invalid-storage", "Bruten eller ogiltig loggsekvens.");
                String body = rows.getString(3);
                JSONObject event = new JSONObject(body);
                checkIdentity(event, count, rows.getString(1), rows.getString(2), true);
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                digest.update(ByteBuffer.allocate(4).putInt(bytes.length).array());
                digest.update(bytes);
                events.put(event);
            }
        }
        if (count != head.count)
            throw new StoreException("invalid-storage", "Loggens innehåll matchar inte logghuvudet.");
        StringBuilder fingerprint = new StringBuilder();
        for (byte value : digest.digest()) fingerprint.append(String.format(java.util.Locale.ROOT, "%02x", value & 0xff));
        return new JSONObject().put("head", head.json()).put("events", events).put("fingerprint",fingerprint.toString());
    }

    private JSONObject snapshot() throws Exception {
        db.beginTransactionNonExclusive();
        try {
            JSONObject result = snapshotInsideTransaction();
            db.setTransactionSuccessful();
            return result;
        } finally { db.endTransaction(); }
    }

    JSONObject read() throws Exception {
        JSONObject result = snapshot();
        result.remove("fingerprint");
        return result;
    }

    static JSONObject inspectExpansion(File file) throws Exception {
        // Inspect only these two exact historical scopes. A malformed or
        // corrupt ledger is not retried as another version.
        try (StudyDatabase store = open(file,middleScope(),false)) { return store.snapshot(); }
        catch (StoreException error) { if (!"storage-scope-mismatch".equals(error.code)) throw error; }
        try (StudyDatabase store = open(file,oldScope(),false)) { return store.snapshot(); }
    }

    static JSONObject inspectRevision(File file) throws Exception {
        // Only these actual historical releases are valid sources.
        try (StudyDatabase store = open(file,newScope(),false)) { return store.snapshot(); }
        catch (StoreException error) { if (!"storage-scope-mismatch".equals(error.code)) throw error; }
        return inspectExpansion(file);
    }

    static JSONObject activateExpansion(File file, JSONObject expectedJson, JSONObject targetJson, String fingerprint) throws Exception {
        Head expected = Head.from(expectedJson);
        if (!priorScope(expected.scope) || !newScope().matches(Scope.from(targetJson)))
            throw new StoreException("invalid-storage","Ogiltig uppgraderingsbegäran.");
        return activateSnapshot(file,expected,newScope(),fingerprint);
    }
    static JSONObject activateRevision(File file, JSONObject expectedJson, JSONObject targetJson, String fingerprint, String manifestSha256) throws Exception {
        Head expected = Head.from(expectedJson);
        Scope target = Scope.from(targetJson);
        if (!revisionSource(expected.scope) || !revisionScope().matches(target) || !REVISION_MANIFEST_SHA256.equals(manifestSha256))
            throw new StoreException("invalid-storage","Ogiltig revisionsuppgraderingsbegäran.");
        return activateSnapshot(file,expected,target,fingerprint);
    }
    private static JSONObject activateSnapshot(File file, Head expected, Scope target, String fingerprint) throws Exception {
        if (fingerprint == null || !fingerprint.matches("[a-f0-9]{64}"))
            throw new StoreException("invalid-storage","Ogiltigt fingeravtryck.");
        try (StudyDatabase store = open(file,expected.scope,false)) {
            store.db.beginTransaction();
            try {
                store.requireDurableWrite();
                JSONObject current = store.snapshotInsideTransaction();
                if (!expected.matches(Head.from(current.getJSONObject("head"))) || !fingerprint.equals(current.getString("fingerprint")))
                    throw new StoreException("storage-conflict","Historiken ändrades under uppgraderingen.");
                ContentValues values = new ContentValues();
                values.put("content_version",target.contentVersion);
                if (store.db.update("study_scope",values,"singleton=1 AND schema_version=1 AND pack_id=? AND content_version=?",
                    new String[]{expected.scope.packId,expected.scope.contentVersion}) != 1)
                    throw new StoreException("storage-conflict","Historiken ändrades under uppgraderingen.");
                JSONObject result = new Head(target,expected.count,expected.lastEventId).json();
                store.db.setTransactionSuccessful();
                return result;
            } finally { store.db.endTransaction(); }
        }
    }

    JSONObject append(JSONObject expectedJson, JSONObject event) throws Exception {
        Head expected = Head.from(expectedJson);
        if (!expected.scope.matches(scope))
            throw new StoreException("storage-scope-mismatch", "Fel innehållsversion.");
        JSONObject result;
        db.beginTransaction();
        try {
            requireDurableWrite();
            Head current = headInsideTransaction();
            if (!current.matches(expected)) {
                result = new JSONObject().put("kind", "conflict").put("head", current.json());
            } else {
                if (current.count >= MAX_SAFE_INTEGER)
                    throw new StoreException("invalid-storage", "Loggens sekvens är full.");
                long next = current.count + 1;
                String eventId = string(event, "eventId");
                String presentationId = string(event, "presentationId");
                checkIdentity(event, next, eventId, presentationId, false);
                String body = event.toString();
                if (body.length() > 65536)
                    throw new StoreException("invalid-storage", "Logghändelsen är för stor.");
                ContentValues values = new ContentValues();
                values.put("sequence", next);
                values.put("event_id", eventId);
                values.put("presentation_id", presentationId);
                values.put("body", body);
                // No REPLACE or IGNORE: both uniqueness constraints must
                // abort the transaction rather than modify history.
                db.insertOrThrow("study_event", null, values);
                result = new JSONObject().put("kind", "committed").put("head", new Head(scope, next, eventId).json());
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction(); // If commit fails, no result is returned.
        }
        return result;
    }

    @Override public void close() {
        db.close();
    }
}
