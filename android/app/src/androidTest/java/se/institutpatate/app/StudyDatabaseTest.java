package se.institutpatate.app;

import static org.junit.Assert.*;
import android.database.sqlite.SQLiteDatabase;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class StudyDatabaseTest {
    private File file;
    private StudyDatabase.Scope scope;

    @Before public void setup() throws Exception {
        File dir = InstrumentationRegistry.getInstrumentation().getTargetContext().getCacheDir();
        file = new File(dir, "patate-synthetic-" + UUID.randomUUID() + ".db");
        scope = new StudyDatabase.Scope("pack.synthetic-instrumentation", "0.1.0");
    }

    @After public void cleanup() {
        // This path is unique to the synthetic test and never the user DB.
        if (file != null) SQLiteDatabase.deleteDatabase(file);
    }

    private JSONObject event(long seq, String eventId, String presentationId) throws Exception {
        return new JSONObject().put("sequence", seq).put("eventId", eventId)
                .put("presentationId", presentationId)
                .put("packId", scope.packId).put("contentVersion", scope.contentVersion);
    }
    private JSONObject firstEvent() throws Exception { return event(1, "synthetic-1", "p.synthetic.1.0"); }

    @Test public void appendAndReopenPreservesExactRow() throws Exception {
        JSONObject row = firstEvent();
        try (StudyDatabase db = StudyDatabase.open(file, scope, true)) {
            JSONObject head = db.readHead();
            assertEquals(0, head.getLong("count"));
            assertTrue(head.isNull("lastEventId"));
            assertEquals("committed", db.append(head, row).getString("kind"));
        }
        try (StudyDatabase db = StudyDatabase.open(file, scope, true)) {
            assertEquals(1, db.readHead().getLong("count"));
            assertEquals("synthetic-1", db.readHead().getString("lastEventId"));
            assertEquals(row.toString(), db.read().getJSONArray("events").getJSONObject(0).toString());
        }
    }

    @Test public void staleHeadConflictsAcrossSeparateConnections() throws Exception {
        try (StudyDatabase a = StudyDatabase.open(file, scope, true);
             StudyDatabase b = StudyDatabase.open(file, scope, false)) {
            JSONObject old = a.readHead();
            assertEquals("committed", b.append(old, firstEvent()).getString("kind"));
            JSONObject conflict = a.append(old, event(1, "other-event", "p.other.1.0"));
            assertEquals("conflict", conflict.getString("kind"));
            assertEquals(1, conflict.getJSONObject("head").getLong("count"));
            assertEquals(1, a.read().getJSONArray("events").length());
        }
    }

    @Test public void simultaneousWritersCommitExactlyOneRow() throws Exception {
        try (StudyDatabase a = StudyDatabase.open(file, scope, true);
             StudyDatabase b = StudyDatabase.open(file, scope, false)) {
            JSONObject head = a.readHead();
            CountDownLatch start = new CountDownLatch(1);
            ExecutorService threads = Executors.newFixedThreadPool(2);
            try {
                Future<String> left = threads.submit(() -> {
                    start.await();
                    return a.append(new JSONObject(head.toString()), firstEvent()).getString("kind");
                });
                Future<String> right = threads.submit(() -> {
                    start.await();
                    return b.append(new JSONObject(head.toString()), event(1, "other-event", "p.other.1.0")).getString("kind");
                });
                start.countDown();
                String x = left.get(20, TimeUnit.SECONDS);
                String y = right.get(20, TimeUnit.SECONDS);
                assertTrue((x.equals("committed") && y.equals("conflict")) ||
                           (x.equals("conflict") && y.equals("committed")));
                assertEquals(1, a.read().getJSONArray("events").length());
            } finally { threads.shutdownNow(); }
        }
    }

    @Test public void duplicateEventAndPresentationAbortWithoutChangingLog() throws Exception {
        try (StudyDatabase db = StudyDatabase.open(file, scope, true)) {
            db.append(db.readHead(), firstEvent());
            JSONObject head = db.readHead();
            assertThrows(Exception.class, () -> db.append(head, event(2, "synthetic-1", "p.synthetic.2.1")));
            assertThrows(Exception.class, () -> db.append(head, event(2, "synthetic-2", "p.synthetic.1.0")));
            assertEquals(1, db.readHead().getLong("count"));
            assertEquals("committed", db.append(head, event(2, "synthetic-2", "p.synthetic.2.1")).getString("kind"));
            assertEquals(2, db.read().getJSONArray("events").length());
        }
    }

    @Test public void incompatibleScopeIsRefusedWithoutLosingHistory() throws Exception {
        try (StudyDatabase db = StudyDatabase.open(file, scope, true)) {
            db.append(db.readHead(), firstEvent());
        }
        StudyDatabase.Scope changed = new StudyDatabase.Scope(scope.packId, "0.2.0");
        StudyDatabase.StoreException err = assertThrows(StudyDatabase.StoreException.class,
                () -> StudyDatabase.open(file, changed, true));
        assertEquals("storage-scope-mismatch", err.code);
        try (StudyDatabase db = StudyDatabase.open(file, scope, false)) {
            assertEquals(1, db.readHead().getLong("count"));
        }
    }

    @Test public void absentFileIsNotRecreatedByReadOrAppend() throws Exception {
        assertFalse(file.exists());
        assertThrows(StudyDatabase.StoreException.class, () -> StudyDatabase.open(file, scope, false));
        assertFalse(file.exists());
    }

    @Test public void preexistingEmptySchemaIsNotSilentlyInitialized() throws Exception {
        try (SQLiteDatabase ignored = SQLiteDatabase.openOrCreateDatabase(file, null)) { /* empty */ }
        assertTrue(file.exists());
        assertThrows(Exception.class, () -> StudyDatabase.open(file, scope, true));
        try (SQLiteDatabase raw = SQLiteDatabase.openDatabase(file.getPath(), null, SQLiteDatabase.OPEN_READONLY);
             android.database.Cursor rows = raw.rawQuery("SELECT name FROM sqlite_master WHERE name='study_event'", null)) {
            assertFalse(rows.moveToFirst());
        }
    }

    @Test public void corruptedFileIsPreservedNotDeletedByAndroidHandler() throws Exception {
        byte[] bytes = "synthetic-not-an-sqlite-database".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        try (FileOutputStream stream = new FileOutputStream(file)) { stream.write(bytes); }
        assertThrows(Exception.class, () -> StudyDatabase.open(file, scope, true));
        assertTrue(file.exists());
        byte[] read = new byte[bytes.length];
        try (java.io.FileInputStream stream = new java.io.FileInputStream(file)) {
            new java.io.DataInputStream(stream).readFully(read);
        }
        assertArrayEquals(bytes, read);
    }

    @Test public void rowIdentityAndGapAreDetectedDuringRead() throws Exception {
        try (StudyDatabase db = StudyDatabase.open(file, scope, true)) {
            db.append(db.readHead(), firstEvent());
            db.append(db.readHead(), event(2, "synthetic-2", "p.synthetic.2.1"));
        }
        try (SQLiteDatabase raw = SQLiteDatabase.openDatabase(file.getPath(), null, SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("UPDATE study_event SET body='{}' WHERE sequence=1");
        }
        try (StudyDatabase db = StudyDatabase.open(file, scope, false)) {
            assertThrows(Exception.class, db::read);
        }
        try (SQLiteDatabase raw = SQLiteDatabase.openDatabase(file.getPath(), null, SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("DELETE FROM study_event WHERE sequence=1");
        }
        try (StudyDatabase db = StudyDatabase.open(file, scope, false)) {
            assertThrows(Exception.class, db::read);
        }
    }

    private JSONObject target() throws Exception {
        return new JSONObject().put("packId","pack.gastronomy-core").put("contentVersion","0.3.0");
    }
    @Test public void fixedExpansionPreservesRowsAndRejectsOldAppend() throws Exception {
        scope = new StudyDatabase.Scope("pack.gastronomy-core","0.1.1");
        JSONObject first = firstEvent();
        try (StudyDatabase db = StudyDatabase.open(file,scope,true)) {
            db.append(db.readHead(),first);
            JSONObject snapshot=StudyDatabase.inspectExpansion(file);
            JSONObject result=StudyDatabase.activateExpansion(file,snapshot.getJSONObject("head"),target(),snapshot.getString("fingerprint"));
            assertEquals("0.3.0",result.getString("contentVersion"));
            assertThrows(StudyDatabase.StoreException.class,db::readHead);
        }
        try (StudyDatabase db=StudyDatabase.open(file,new StudyDatabase.Scope(scope.packId,"0.3.0"),false)) {
            assertEquals(first.toString(),db.read().getJSONArray("events").getJSONObject(0).toString());
            assertThrows(StudyDatabase.StoreException.class,()->db.append(db.readHead(),event(2,"synthetic-2","p.synthetic.2.1")));
            scope=new StudyDatabase.Scope(scope.packId,"0.3.0");
            assertEquals("committed",db.append(db.readHead(),event(2,"synthetic-2","p.synthetic.2.1")).getString("kind"));
        }
    }

    @Test public void expansionRejectsStaleSnapshotWithUnchangedHead() throws Exception {
        scope=new StudyDatabase.Scope("pack.gastronomy-core","0.1.1");
        try (StudyDatabase db=StudyDatabase.open(file,scope,true)) { db.append(db.readHead(),firstEvent()); }
        JSONObject snapshot=StudyDatabase.inspectExpansion(file);
        try (SQLiteDatabase db=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READWRITE)) {
            db.execSQL("UPDATE study_event SET body=body||' ' WHERE sequence=1");
        }
        StudyDatabase.StoreException error=assertThrows(StudyDatabase.StoreException.class,
            ()->StudyDatabase.activateExpansion(file,snapshot.getJSONObject("head"),target(),snapshot.getString("fingerprint")));
        assertEquals("storage-conflict",error.code);
        assertEquals("0.1.1",StudyDatabase.inspectExpansion(file).getJSONObject("head").getString("contentVersion"));
    }

    @Test public void mixedPriorScopesAndRollbackRemainExact() throws Exception {
        scope=new StudyDatabase.Scope("pack.gastronomy-core","0.1.1");
        JSONObject first=firstEvent();
        try (StudyDatabase db=StudyDatabase.open(file,scope,true)) { db.append(db.readHead(),first); }
        // Synthetic fixture emulates the already verified 5B metadata transition.
        try (SQLiteDatabase raw=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("UPDATE study_scope SET content_version='0.2.0'");
        }
        scope=new StudyDatabase.Scope(scope.packId,"0.2.0");
        JSONObject second=event(2,"synthetic-2","p.synthetic.2.1");
        try (StudyDatabase db=StudyDatabase.open(file,scope,false)) {
            db.append(db.readHead(),second);
        }
        JSONObject snapshot=StudyDatabase.inspectExpansion(file);
        assertEquals("0.2.0",snapshot.getJSONObject("head").getString("contentVersion"));
        try (SQLiteDatabase raw=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("CREATE TRIGGER stop_migration BEFORE UPDATE ON study_scope BEGIN SELECT RAISE(ABORT,'synthetic'); END;");
        }
        assertThrows(Exception.class,()->StudyDatabase.activateExpansion(file,snapshot.getJSONObject("head"),target(),snapshot.getString("fingerprint")));
        assertEquals(snapshot.toString(),StudyDatabase.inspectExpansion(file).toString());
        try (SQLiteDatabase raw=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("DROP TRIGGER stop_migration");
        }
        JSONObject wrongTarget=target().put("contentVersion","0.4.0");
        assertThrows(StudyDatabase.StoreException.class,()->StudyDatabase.activateExpansion(file,snapshot.getJSONObject("head"),wrongTarget,snapshot.getString("fingerprint")));
        assertEquals(snapshot.toString(),StudyDatabase.inspectExpansion(file).toString());
        JSONObject result=StudyDatabase.activateExpansion(file,snapshot.getJSONObject("head"),target(),snapshot.getString("fingerprint"));
        assertEquals("0.3.0",result.getString("contentVersion"));
        try (StudyDatabase db=StudyDatabase.open(file,new StudyDatabase.Scope(scope.packId,"0.3.0"),false)) {
            assertEquals(snapshot.getJSONArray("events").toString(),db.read().getJSONArray("events").toString());
            assertEquals(first.toString(),db.read().getJSONArray("events").getJSONObject(0).toString());
            assertEquals(second.toString(),db.read().getJSONArray("events").getJSONObject(1).toString());
            assertThrows(StudyDatabase.StoreException.class,()->db.append(db.readHead(),event(3,"bad-old","p.synthetic.3.2")));
            scope=new StudyDatabase.Scope(scope.packId,"0.3.0");
            assertEquals("committed",db.append(db.readHead(),event(3,"synthetic-3","p.synthetic.3.2")).getString("kind"));
        }
    }

    @Test public void unsupportedSourceIsNeverActivated() throws Exception {
        scope=new StudyDatabase.Scope("pack.gastronomy-core","0.1.0");
        try (StudyDatabase db=StudyDatabase.open(file,scope,true)) {
            db.append(db.readHead(),firstEvent());
            JSONObject head=db.readHead();
            assertThrows(StudyDatabase.StoreException.class,()->StudyDatabase.inspectExpansion(file));
            assertThrows(StudyDatabase.StoreException.class,()->StudyDatabase.activateExpansion(file,head,target(),"0000000000000000000000000000000000000000000000000000000000000000"));
            assertEquals(1,db.readHead().getLong("count"));
        }
    }

    @Test public void reviewedRevisionCasPreservesRawRows() throws Exception {
        scope=new StudyDatabase.Scope("pack.gastronomy-core","0.3.0");
        JSONObject first=firstEvent();
        try (StudyDatabase db=StudyDatabase.open(file,scope,true)) { db.append(db.readHead(),first); }
        JSONObject snapshot=StudyDatabase.inspectRevision(file);
        JSONObject target=target().put("contentVersion","0.9.9");
        String pin="0d39f2d730cd869daf3bbdae1d9baa3ed9b95dd1c2f6facee3983fb2c31d526f";
        assertThrows(StudyDatabase.StoreException.class,()->StudyDatabase.activateRevision(file,snapshot.getJSONObject("head"),target,snapshot.getString("fingerprint"),"bad"));
        try (SQLiteDatabase raw=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("UPDATE study_event SET body=body||' ' WHERE sequence=1");
        }
        assertEquals("storage-conflict",assertThrows(StudyDatabase.StoreException.class,()->StudyDatabase.activateRevision(file,snapshot.getJSONObject("head"),target,snapshot.getString("fingerprint"),pin)).code);
        JSONObject fresh=StudyDatabase.inspectRevision(file);
        try (SQLiteDatabase raw=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("CREATE TRIGGER stop_revision BEFORE UPDATE ON study_scope BEGIN SELECT RAISE(ABORT,'synthetic'); END;");
        }
        assertThrows(Exception.class,()->StudyDatabase.activateRevision(file,fresh.getJSONObject("head"),target,fresh.getString("fingerprint"),pin));
        assertEquals(fresh.toString(),StudyDatabase.inspectRevision(file).toString());
        try (SQLiteDatabase raw=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READWRITE)) {
            raw.execSQL("DROP TRIGGER stop_revision");
        }
        assertEquals("0.9.9",StudyDatabase.activateRevision(file,fresh.getJSONObject("head"),target,fresh.getString("fingerprint"),pin).getString("contentVersion"));
        try (StudyDatabase db=StudyDatabase.open(file,new StudyDatabase.Scope(scope.packId,"0.9.9"),false)) {
            assertEquals(fresh.getJSONArray("events").toString(),db.read().getJSONArray("events").toString());
        }
        try (SQLiteDatabase raw=SQLiteDatabase.openDatabase(file.getPath(),null,SQLiteDatabase.OPEN_READONLY);
             android.database.Cursor row=raw.rawQuery("SELECT body FROM study_event WHERE sequence=1",null)) {
            assertTrue(row.moveToFirst());
            assertEquals(first.toString()+" ",row.getString(0));
        }
    }
}
