package com.lifeos.companion
import org.junit.Assert.assertEquals
import org.junit.Test
class StepCounterTest {
 @Test fun initialCounterIsNotImported(){assertEquals(0L,StepCounter.delta(null,10000))}
 @Test fun rebootDoesNotProduceNegativeOrHistoricalSteps(){assertEquals(0L,StepCounter.delta(10000,20))}
 @Test fun repeatedSensorEventsDoNotDuplicateSteps(){assertEquals(0L,StepCounter.delta(42,42));assertEquals(8L,StepCounter.delta(42,50))}
}
