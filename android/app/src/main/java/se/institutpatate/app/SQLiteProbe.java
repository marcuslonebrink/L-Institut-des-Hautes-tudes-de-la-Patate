package se.institutpatate.app;

import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;

final class SQLiteProbe {
    private SQLiteProbe() {}

    static String run() {
        // No real study data, no file. Verify platform SQLite transaction behavior
        // in an in-memory temporary database without touching user storage.
        try (SQLiteDatabase db = SQLiteDatabase.create(null)) {
            db.execSQL("CREATE TABLE probe (id INTEGER PRIMARY KEY)");
            db.beginTransaction();
            try {
                db.execSQL("INSERT INTO probe VALUES (1)");
                db.setTransactionSuccessful();
            } finally {
                db.endTransaction();
            }
            db.beginTransaction();
            try {
                db.execSQL("INSERT INTO probe VALUES (2)");
            } finally {
                db.endTransaction(); // intentionally roll back
            }
            try (Cursor rows = db.rawQuery("SELECT id FROM probe ORDER BY id", null)) {
                if (!rows.moveToFirst() || rows.getInt(0) != 1 || rows.moveToNext()) {
                    throw new IllegalStateException("SQLite transaction probe failed");
                }
            }
            try (Cursor version = db.rawQuery("SELECT sqlite_version()", null)) {
                if (!version.moveToFirst()) throw new IllegalStateException("Missing SQLite version");
                return version.getString(0);
            }
        }
    }
}
