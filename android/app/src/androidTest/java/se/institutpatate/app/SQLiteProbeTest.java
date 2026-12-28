package se.institutpatate.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class SQLiteProbeTest {
    @Test
    public void correctAppId() {
        assertEquals("se.institutpatate.app",
            InstrumentationRegistry.getInstrumentation().getTargetContext().getPackageName());
    }

    @Test
    public void sqliteCommitAndRollback() {
        assertTrue(SQLiteProbe.run().matches("[0-9]+\\.[0-9]+\\.[0-9]+.*"));
    }
}
