package com.lifeos.companion
import android.content.Context
import org.json.JSONObject
import java.time.Instant
// Daily cumulative snapshots replace the same source/day; they are never added on retries.
class StepQueue(context:Context) {
 private val prefs=context.getSharedPreferences("step-queue",Context.MODE_PRIVATE)
 fun enqueue(source:String,date:String,steps:Int) = synchronized(lock) {
  prefs.edit().putString("$source|$date",JSONObject().put("source",source).put("date",date).put("steps",steps).put("recorded_at",Instant.now().toString()).toString()).commit();Unit
 }
 fun pending(): List<StepSnapshot> = synchronized(lock) { prefs.all.values.mapNotNull { value -> try { val j=JSONObject(value as String);StepSnapshot(j.getString("source"),j.getString("date"),j.getInt("steps"),j.getString("recorded_at")) }catch(e:Exception){null} }.sortedBy { it.date }.take(100) }
 fun acknowledge(records:List<StepSnapshot>) = synchronized(lock) {
  val edit=prefs.edit()
  records.forEach { r -> val key="${r.source}|${r.date}";val value=prefs.getString(key,null);if(value!=null&&JSONObject(value).getString("recorded_at")==r.recorded_at)edit.remove(key) }
  edit.commit();Unit
 }
 fun clear() { prefs.edit().clear().commit() }
 companion object { private val lock=Any() }
}
