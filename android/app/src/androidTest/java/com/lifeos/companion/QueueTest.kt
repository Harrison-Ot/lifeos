package com.lifeos.companion
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Test
import org.junit.Assert.*
import org.junit.runner.RunWith
@RunWith(AndroidJUnit4::class)
class QueueTest {
 @Test fun retriesAndNewSnapshotsPreserveLatestTotal(){val q=StepQueue(InstrumentationRegistry.getInstrumentation().targetContext);q.clear();q.enqueue("step-sensor","2026-12-01",100);val old=q.pending();q.enqueue("step-sensor","2026-12-01",120);q.acknowledge(old);assertEquals(120,q.pending().single().steps);q.acknowledge(q.pending());assertTrue(q.pending().isEmpty())}
 @Test fun credentialsAreRoundTrippedThroughKeystore(){val s=SecureStore(InstrumentationRegistry.getInstrumentation().targetContext);s.save("https://example.test","test-only-token");assertEquals("test-only-token",s.token());s.clear();assertNull(s.token())}
}
